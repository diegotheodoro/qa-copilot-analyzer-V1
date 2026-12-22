import { Router, Request, Response } from 'express';
import db from '../database/connection';

const router = Router();

/**
 * GET /api/traceability
 * Retorna a matriz completa de rastreabilidade (requisitos x casos de teste) e índice de cobertura
 */
router.get('/', (req: Request, res: Response) => {
  try {
    const documentId = req.query.documentId ? parseInt(req.query.documentId as string) : undefined;

    let whereClause = '1=1';
    const params: any[] = [];

    if (documentId) {
      whereClause += ' AND (r.document_id = ? OR tc.document_id = ?)';
      params.push(documentId, documentId);
    }

    // Matriz de mapeamento com detalhes de ambos os lados
    const matrixQuery = `
      SELECT 
        t.id as mapping_id,
        t.acceptance_criteria,
        t.status as mapping_status,
        t.created_at as mapped_at,
        r.id as requirement_id,
        r.code as requirement_code,
        r.description as requirement_description,
        r.type as requirement_type,
        r.priority as requirement_priority,
        r.document_id as requirement_document_id,
        tc.id as test_case_id,
        tc.tc_code,
        tc.scenario as test_case_scenario,
        tc.test_type,
        tc.priority as test_case_priority,
        tc.status as test_case_status,
        d.name as document_name
      FROM traceability t
      JOIN requirements r ON r.id = t.requirement_id
      JOIN test_cases tc ON tc.id = t.test_case_id
      LEFT JOIN documents d ON d.id = r.document_id
      WHERE ${whereClause}
      ORDER BY r.code ASC, tc.tc_code ASC
    `;

    const mappings = db.prepare(matrixQuery).all(...params);

    // Cálculo da cobertura de requisitos
    let reqWhere = '1=1';
    const reqWhereParams: any[] = [];
    if (documentId) {
      reqWhere += ' AND document_id = ?';
      reqWhereParams.push(documentId);
    }

    const totalReqsRow = db.prepare(`SELECT COUNT(*) as count FROM requirements WHERE ${reqWhere}`).get(...reqWhereParams) as { count: number };
    const totalRequirements = totalReqsRow.count;

    const coveredReqsQuery = documentId
      ? `SELECT COUNT(DISTINCT requirement_id) as count FROM traceability t JOIN requirements r ON r.id = t.requirement_id WHERE r.document_id = ?`
      : `SELECT COUNT(DISTINCT requirement_id) as count FROM traceability`;

    const coveredReqsRow = db.prepare(coveredReqsQuery).get(...(documentId ? [documentId] : [])) as { count: number };
    const coveredRequirements = coveredReqsRow.count;

    const coveragePct = totalRequirements > 0
      ? Number(((coveredRequirements / totalRequirements) * 100).toFixed(1))
      : 0;

    return res.status(200).json({
      success: true,
      data: {
        coverage: {
          totalRequirements,
          coveredRequirements,
          uncoveredRequirements: Math.max(0, totalRequirements - coveredRequirements),
          coveragePercentage: coveragePct,
        },
        mappings,
      },
    });
  } catch (error: any) {
    console.error('Erro ao consultar matriz de rastreabilidade:', error);
    return res.status(500).json({
      success: false,
      message: 'Falha ao buscar matriz de rastreabilidade.',
      error: error?.message,
    });
  }
});

/**
 * POST /api/traceability
 * Cria um vínculo manual entre um requisito e um caso de teste
 */
router.post('/', (req: Request, res: Response) => {
  try {
    let requirement_id = req.body.requirement_id;
    let test_case_id = req.body.test_case_id;
    const acceptance_criteria = req.body.acceptance_criteria ?? req.body.acceptanceCriteria;
    const status = req.body.status;
    const requirementCode = req.body.requirementCode;
    const requirementDescription = req.body.requirementDescription;
    const testCaseCode = req.body.testCaseCode;

    if (!requirement_id && requirementCode) {
      const reqRow = db.prepare('SELECT id FROM requirements WHERE code = ? LIMIT 1').get(requirementCode) as { id: number } | undefined;
      if (reqRow) {
        requirement_id = reqRow.id;
      } else {
        const firstDoc = db.prepare('SELECT id FROM documents ORDER BY id ASC LIMIT 1').get() as { id: number } | undefined;
        if (firstDoc) {
          const insertedReq = db.prepare(
            `INSERT INTO requirements (document_id, code, description, type, priority, status) VALUES (?, ?, ?, 'Funcional', 'Média', 'identified')`
          ).run(firstDoc.id, requirementCode, requirementDescription || `Requisito ${requirementCode}`);
          requirement_id = insertedReq.lastInsertRowid;
        }
      }
    }

    if (!test_case_id && testCaseCode) {
      const tcRow = db.prepare('SELECT id FROM test_cases WHERE tc_code = ? LIMIT 1').get(testCaseCode) as { id: number } | undefined;
      if (tcRow) {
        test_case_id = tcRow.id;
      } else {
        const firstDoc = db.prepare('SELECT id FROM documents ORDER BY id ASC LIMIT 1').get() as { id: number } | undefined;
        if (firstDoc) {
          const insertedTc = db.prepare(
            `INSERT INTO test_cases (requirement_id, document_id, tc_code, scenario, preconditions, steps, expected_result, priority, test_type, status) VALUES (?, ?, ?, ?, '', '[]', 'Validado conforme critério de aceitação', 'Média', 'Funcional', 'draft')`
          ).run(requirement_id || null, firstDoc.id, testCaseCode, `Cenário para ${testCaseCode}`);
          test_case_id = insertedTc.lastInsertRowid;
        }
      }
    }

    if (!requirement_id || !test_case_id) {
      return res.status(400).json({
        success: false,
        message: 'Os campos requirement_id e test_case_id (ou seus códigos) são obrigatórios.',
      });
    }

    // Verifica se ambos existem
    const reqExists = db.prepare('SELECT id FROM requirements WHERE id = ?').get(requirement_id);
    const tcExists = db.prepare('SELECT id FROM test_cases WHERE id = ?').get(test_case_id);

    if (!reqExists || !tcExists) {
      return res.status(404).json({
        success: false,
        message: 'Requisito ou Caso de Teste especificado não existe.',
      });
    }

    const insertStmt = db.prepare(`
      INSERT OR REPLACE INTO traceability (requirement_id, test_case_id, acceptance_criteria, status)
      VALUES (?, ?, ?, ?)
    `);

    const result = insertStmt.run(
      requirement_id,
      test_case_id,
      acceptance_criteria || 'Mapeamento direto de cobertura',
      status || 'mapped'
    );

    const mapping = db.prepare('SELECT * FROM traceability WHERE id = ?').get(result.lastInsertRowid);

    return res.status(201).json({
      success: true,
      message: 'Mapeamento de rastreabilidade cadastrado com sucesso!',
      data: mapping,
    });
  } catch (error: any) {
    console.error('Erro ao vincular rastreabilidade:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao salvar mapeamento.',
      error: error?.message,
    });
  }
});

/**
 * PUT /api/traceability/:id
 * Atualiza o status ou critérios de um item da matriz
 */
router.put('/:id', (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const existing = db.prepare('SELECT * FROM traceability WHERE id = ?').get(id) as any;

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: `Mapeamento #${id} não encontrado.`,
      });
    }

    const status = req.body.status ?? existing.status;
    const acceptance_criteria = req.body.acceptance_criteria ?? req.body.acceptanceCriteria ?? existing.acceptance_criteria;

    db.prepare(`
      UPDATE traceability
      SET status = ?, acceptance_criteria = ?
      WHERE id = ?
    `).run(status, acceptance_criteria, id);

    const updated = db.prepare('SELECT * FROM traceability WHERE id = ?').get(id);

    return res.status(200).json({
      success: true,
      message: 'Mapeamento de rastreabilidade atualizado.',
      data: updated,
    });
  } catch (error: any) {
    console.error('Erro ao atualizar rastreabilidade:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro ao atualizar item da matriz.',
      error: error?.message,
    });
  }
});

/**
 * DELETE /api/traceability/:id
 * Remove um vínculo entre requisito e teste
 */
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const existing = db.prepare('SELECT * FROM traceability WHERE id = ?').get(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: `Mapeamento #${id} não encontrado.`,
      });
    }

    db.prepare('DELETE FROM traceability WHERE id = ?').run(id);

    return res.status(200).json({
      success: true,
      message: `Vínculo de rastreabilidade #${id} desfeito com sucesso.`,
    });
  } catch (error: any) {
    console.error('Erro ao remover rastreabilidade:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro ao remover vínculo.',
      error: error?.message,
    });
  }
});

export default router;
