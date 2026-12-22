import { Router, Request, Response } from 'express';
import db from '../database/connection';
import { createAIProvider } from '../services/aiProvider';

const router = Router();

/**
 * GET /api/testcases
 * Lista casos de teste com filtros por prioridade, tipo, status e documento
 */
router.get('/', (req: Request, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
    const offset = (page - 1) * limit;

    const documentId = req.query.documentId ? parseInt(req.query.documentId as string) : undefined;
    const requirementId = req.query.requirementId ? parseInt(req.query.requirementId as string) : undefined;
    const priority = req.query.priority as string;
    const testType = req.query.type as string;
    const status = req.query.status as string;
    const search = req.query.search as string;

    let whereClause = '1=1';
    const params: any[] = [];

    if (documentId) {
      whereClause += ' AND tc.document_id = ?';
      params.push(documentId);
    }
    if (requirementId) {
      whereClause += ' AND tc.requirement_id = ?';
      params.push(requirementId);
    }
    if (priority) {
      whereClause += ' AND tc.priority = ?';
      params.push(priority);
    }
    if (testType) {
      whereClause += ' AND tc.test_type = ?';
      params.push(testType);
    }
    if (status) {
      whereClause += ' AND tc.status = ?';
      params.push(status);
    }
    if (search) {
      whereClause += ' AND (tc.tc_code LIKE ? OR tc.scenario LIKE ? OR tc.expected_result LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const countRow = db.prepare(`SELECT COUNT(*) as count FROM test_cases tc WHERE ${whereClause}`).get(...params) as { count: number };
    const total = countRow.count;

    const listQuery = `
      SELECT 
        tc.*,
        r.code as requirement_code,
        r.description as requirement_description,
        d.name as document_name
      FROM test_cases tc
      LEFT JOIN requirements r ON r.id = tc.requirement_id
      LEFT JOIN documents d ON d.id = tc.document_id
      WHERE ${whereClause}
      ORDER BY tc.id DESC
      LIMIT ? OFFSET ?
    `;

    const rows = db.prepare(listQuery).all(...params, limit, offset) as any[];

    // Normaliza passos de JSON se aplicável
    const testCases = rows.map((tc) => {
      let parsedSteps = tc.steps;
      try {
        parsedSteps = JSON.parse(tc.steps);
      } catch {
        // Mantém como texto puro se não for JSON válido
      }
      return {
        ...tc,
        steps: parsedSteps,
      };
    });

    return res.status(200).json({
      success: true,
      data: testCases,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error: any) {
    console.error('Erro ao listar casos de teste:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao consultar casos de teste.',
      error: error?.message,
    });
  }
});

/**
 * POST /api/testcases/generate/:documentId
 * Gera casos de teste a partir dos requisitos do documento utilizando IA
 */
router.post('/generate/:documentId', async (req: Request, res: Response) => {
  try {
    const documentId = parseInt(req.params.documentId);
    const providerType = req.body.provider || process.env.AI_PROVIDER || 'mock';

    const document = db.prepare('SELECT * FROM documents WHERE id = ?').get(documentId) as any;
    if (!document) {
      return res.status(404).json({
        success: false,
        message: `Documento #${documentId} não encontrado.`,
      });
    }

    // Busca requisitos existentes do documento
    let requirements = db.prepare('SELECT id, code, description, type FROM requirements WHERE document_id = ?').all(documentId) as Array<{
      id: number;
      code: string;
      description: string;
      type: string;
    }>;

    const aiProvider = createAIProvider(providerType);

    // Se o documento ainda não tiver requisitos, extrai-os primeiro
    if (requirements.length === 0) {
      const initialAnalysis = await aiProvider.analyzeDocument(document.content, 'requirements');
      if (initialAnalysis.requirements && initialAnalysis.requirements.length > 0) {
        const insertReq = db.prepare(`
          INSERT INTO requirements (document_id, code, description, type, priority, status)
          VALUES (?, ?, ?, ?, ?, 'identified')
        `);
        for (const reqItem of initialAnalysis.requirements) {
          const insertRes = insertReq.run(documentId, reqItem.code, reqItem.description, reqItem.type, reqItem.priority);
          requirements.push({
            id: Number(insertRes.lastInsertRowid),
            code: reqItem.code,
            description: reqItem.description,
            type: reqItem.type,
          });
        }
      }
    }

    // Se ainda assim não houver requisitos, gera com base no conteúdo
    if (requirements.length === 0) {
      requirements = [
        { id: 1, code: 'RF-001', description: 'Validação funcional principal do documento', type: 'Funcional' },
      ];
    }

    // Executa a geração de testes com a IA
    const generated = await aiProvider.generateTestCases(
      requirements.map((r) => ({ code: r.code, description: r.description, type: r.type }))
    );

    const insertTcStmt = db.prepare(`
      INSERT INTO test_cases (
        requirement_id, document_id, tc_code, scenario, preconditions, steps, expected_result, priority, test_type, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')
    `);

    const insertTraceStmt = db.prepare(`
      INSERT OR IGNORE INTO traceability (requirement_id, test_case_id, acceptance_criteria, status)
      VALUES (?, ?, ?, 'mapped')
    `);

    const createdTestCases: any[] = [];

    for (let i = 0; i < generated.testCases.length; i++) {
      const tc = generated.testCases[i];
      // Tenta associar ao requisito correspondente pelo código ou faz round-robin
      const matchedReq = requirements.find((r) => tc.tc_code.includes(r.code)) || requirements[i % requirements.length];
      const reqId = matchedReq ? matchedReq.id : null;

      const stepsJson = Array.isArray(tc.steps) ? JSON.stringify(tc.steps) : JSON.stringify([tc.steps]);

      const insertResult = insertTcStmt.run(
        reqId,
        documentId,
        tc.tc_code,
        tc.scenario,
        tc.preconditions || 'Ambiente estável configurado',
        stepsJson,
        tc.expected_result,
        tc.priority || 'Alta',
        tc.test_type || 'Funcional'
      );

      const tcId = Number(insertResult.lastInsertRowid);

      // Mapeia automaticamente na matriz de rastreabilidade
      if (reqId) {
        insertTraceStmt.run(reqId, tcId, `Critério derivado para o cenário: ${tc.scenario}`);
      }

      createdTestCases.push({
        id: tcId,
        requirement_id: reqId,
        document_id: documentId,
        tc_code: tc.tc_code,
        scenario: tc.scenario,
        preconditions: tc.preconditions,
        steps: tc.steps,
        expected_result: tc.expected_result,
        priority: tc.priority,
        test_type: tc.test_type,
        status: 'draft',
      });
    }

    return res.status(201).json({
      success: true,
      message: `${createdTestCases.length} casos de teste gerados com sucesso e vinculados à matriz de rastreabilidade!`,
      data: createdTestCases,
    });
  } catch (error: any) {
    console.error('Erro ao gerar casos de teste:', error);
    return res.status(500).json({
      success: false,
      message: 'Falha durante a geração de casos de teste com IA.',
      error: error?.message,
    });
  }
});

/**
 * POST /api/testcases
 * Cria manualmente um novo caso de teste
 */
router.post('/', (req: Request, res: Response) => {
  try {
    const requirement_id = req.body.requirement_id ?? req.body.requirementId ?? null;
    let document_id = req.body.document_id ?? req.body.documentId;
    const tc_code = req.body.tc_code;
    const scenario = req.body.scenario;
    const preconditions = req.body.preconditions;
    const steps = req.body.steps;
    const expected_result = req.body.expected_result ?? req.body.expectedResult;
    const priority = req.body.priority;
    const test_type = req.body.test_type ?? req.body.type;
    const status = req.body.status;

    if (!document_id) {
      const firstDoc = db.prepare('SELECT id FROM documents ORDER BY id ASC LIMIT 1').get() as { id: number } | undefined;
      document_id = firstDoc?.id;
    }

    if (!document_id || !tc_code || !scenario || !expected_result) {
      return res.status(400).json({
        success: false,
        message: 'Campos obrigatórios ausentes: document_id, tc_code, scenario, expected_result.',
      });
    }

    const stepsJson = Array.isArray(steps) ? JSON.stringify(steps) : typeof steps === 'string' ? steps : '[]';

    const insertStmt = db.prepare(`
      INSERT INTO test_cases (
        requirement_id, document_id, tc_code, scenario, preconditions, steps, expected_result, priority, test_type, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = insertStmt.run(
      requirement_id || null,
      document_id,
      tc_code,
      scenario,
      preconditions || '',
      stepsJson,
      expected_result,
      priority || 'Média',
      test_type || 'Funcional',
      status || 'draft'
    );

    const tcId = Number(result.lastInsertRowid);

    // Se houver requisito informado, vincula na rastreabilidade
    if (requirement_id) {
      db.prepare(`
        INSERT OR IGNORE INTO traceability (requirement_id, test_case_id, acceptance_criteria, status)
        VALUES (?, ?, ?, 'mapped')
      `).run(requirement_id, tcId, `Cenário: ${scenario}`);
    }

    const createdTc = db.prepare('SELECT * FROM test_cases WHERE id = ?').get(tcId);

    return res.status(201).json({
      success: true,
      message: 'Caso de teste criado com sucesso.',
      data: createdTc,
    });
  } catch (error: any) {
    console.error('Erro ao criar caso de teste:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao salvar caso de teste.',
      error: error?.message,
    });
  }
});

/**
 * PUT /api/testcases/:id
 * Atualiza os dados de um caso de teste existente
 */
router.put('/:id', (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const existing = db.prepare('SELECT * FROM test_cases WHERE id = ?').get(id) as any;

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: `Caso de teste #${id} não encontrado.`,
      });
    }

    const scenario = req.body.scenario ?? existing.scenario;
    const preconditions = req.body.preconditions ?? existing.preconditions;
    const steps = req.body.steps ?? existing.steps;
    const expected_result = req.body.expected_result ?? req.body.expectedResult ?? existing.expected_result;
    const priority = req.body.priority ?? existing.priority;
    const test_type = req.body.test_type ?? req.body.type ?? existing.test_type;
    const status = req.body.status ?? existing.status;
    const requirement_id = req.body.requirement_id ?? existing.requirement_id;

    const stepsJson = Array.isArray(steps) ? JSON.stringify(steps) : typeof steps === 'string' ? steps : existing.steps;

    db.prepare(`
      UPDATE test_cases
      SET scenario = ?, preconditions = ?, steps = ?, expected_result = ?, priority = ?, test_type = ?, status = ?, requirement_id = ?
      WHERE id = ?
    `).run(scenario, preconditions, stepsJson, expected_result, priority, test_type, status, requirement_id, id);

    const updated = db.prepare('SELECT * FROM test_cases WHERE id = ?').get(id);

    return res.status(200).json({
      success: true,
      message: 'Caso de teste atualizado com sucesso.',
      data: updated,
    });
  } catch (error: any) {
    console.error('Erro ao atualizar caso de teste:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro ao atualizar caso de teste.',
      error: error?.message,
    });
  }
});

/**
 * DELETE /api/testcases/:id
 * Remove um caso de teste e sua respectiva amarração na matriz de rastreabilidade
 */
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const existing = db.prepare('SELECT * FROM test_cases WHERE id = ?').get(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: `Caso de teste #${id} não encontrado.`,
      });
    }

    db.prepare('DELETE FROM traceability WHERE test_case_id = ?').run(id);
    db.prepare('DELETE FROM test_cases WHERE id = ?').run(id);

    return res.status(200).json({
      success: true,
      message: `Caso de teste #${id} excluído com sucesso.`,
    });
  } catch (error: any) {
    console.error('Erro ao excluir caso de teste:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro ao excluir caso de teste.',
      error: error?.message,
    });
  }
});

export default router;
