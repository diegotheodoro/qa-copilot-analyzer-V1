import { Router, Request, Response } from 'express';
import db from '../database/connection';
import { generateEvidencePdf } from '../services/exportService';

const router = Router();

/**
 * GET /api/evidence
 * Retorna lista de evidências de produtividade com totais consolidados e paginação
 */
router.get('/', (req: Request, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
    const offset = (page - 1) * limit;
    const documentId = req.query.documentId ? parseInt(req.query.documentId as string) : undefined;

    let whereClause = '1=1';
    const params: any[] = [];

    if (documentId) {
      whereClause += ' AND e.document_id = ?';
      params.push(documentId);
    }

    const countRow = db.prepare(`SELECT COUNT(*) as count FROM evidence e WHERE ${whereClause}`).get(...params) as { count: number };
    const total = countRow.count;

    // Totais acumulados
    const totalsRow = db.prepare(`
      SELECT 
        SUM(manual_time_min) as total_manual_min,
        SUM(ai_time_min) as total_ai_min,
        AVG(productivity_gain_pct) as avg_gain
      FROM evidence e
      WHERE ${whereClause}
    `).get(...params) as { total_manual_min: number | null; total_ai_min: number | null; avg_gain: number | null };

    const totalManualHours = Number(((totalsRow.total_manual_min || 0) / 60).toFixed(1));
    const totalAiHours = Number(((totalsRow.total_ai_min || 0) / 60).toFixed(2));
    const totalHoursSaved = Number(Math.max(0, totalManualHours - totalAiHours).toFixed(1));
    const overallGainPct = totalsRow.avg_gain != null ? Number(totalsRow.avg_gain.toFixed(1)) : 99.0;

    const evidenceList = db.prepare(`
      SELECT 
        e.*,
        d.name as document_real_name
      FROM evidence e
      LEFT JOIN documents d ON d.id = e.document_id
      WHERE ${whereClause}
      ORDER BY e.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, limit, offset);

    return res.status(200).json({
      success: true,
      data: evidenceList,
      summary: {
        totalEvidences: total,
        totalManualHours,
        totalAiHours,
        totalHoursSaved,
        overallGainPct,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error: any) {
    console.error('Erro ao listar evidências:', error);
    return res.status(500).json({
      success: false,
      message: 'Falha ao buscar registros de evidências.',
      error: error?.message,
    });
  }
});

/**
 * POST /api/evidence
 * Registra manualmente uma nova evidência de análise/ganho
 */
router.post('/', (req: Request, res: Response) => {
  try {
    const analysis_id = req.body.analysis_id ?? req.body.analysisId ?? null;
    let document_id = req.body.document_id ?? req.body.documentId;
    const document_name = req.body.document_name ?? req.body.documentName;
    const prompt_used = req.body.prompt_used ?? req.body.promptUsed;
    const result_summary = req.body.result_summary ?? req.body.resultSummary;
    const manual_time_min = req.body.manual_time_min ?? req.body.manualTimeMinutes;
    const ai_time_min = req.body.ai_time_min ?? req.body.aiTimeMinutes;

    if (!document_id) {
      const firstDoc = db.prepare('SELECT id FROM documents ORDER BY id ASC LIMIT 1').get() as { id: number } | undefined;
      document_id = firstDoc?.id;
    }

    if (!document_id || manual_time_min == null || ai_time_min == null) {
      return res.status(400).json({
        success: false,
        message: 'Campos obrigatórios: document_id, manual_time_min, ai_time_min.',
      });
    }

    const docName = document_name || 'Documento de Teste QA';
    const manualMin = parseFloat(manual_time_min);
    const aiMin = parseFloat(ai_time_min);
    const gainPct = manualMin > 0 ? Number((((manualMin - aiMin) / manualMin) * 100).toFixed(1)) : 0;

    const insertStmt = db.prepare(`
      INSERT INTO evidence (
        analysis_id, document_id, analysis_date, document_name, prompt_used,
        result_summary, manual_time_min, ai_time_min, productivity_gain_pct
      ) VALUES (?, ?, CURRENT_TIMESTAMP, ?, ?, ?, ?, ?, ?)
    `);

    const result = insertStmt.run(
      analysis_id || null,
      document_id,
      docName,
      prompt_used || 'Registro manual de evidência de teste',
      result_summary || 'Análise de produtividade e cobertura manual',
      manualMin,
      aiMin,
      gainPct
    );

    const created = db.prepare('SELECT * FROM evidence WHERE id = ?').get(result.lastInsertRowid);

    return res.status(201).json({
      success: true,
      message: 'Evidência registrada com sucesso!',
      data: created,
    });
  } catch (error: any) {
    console.error('Erro ao registrar evidência:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao salvar evidência.',
      error: error?.message,
    });
  }
});

/**
 * GET /api/evidence/export-pdf
 * Exporta todas as evidências registradas em formato PDF estilizado
 */
router.get('/export-pdf', async (_req: Request, res: Response) => {
  try {
    const evidenceList = db.prepare(`
      SELECT * FROM evidence ORDER BY created_at DESC
    `).all();

    const pdfBuffer = await generateEvidencePdf(evidenceList);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="evidencias_produtividade_qa.pdf"');
    return res.send(pdfBuffer);
  } catch (error: any) {
    console.error('Erro ao exportar PDF de evidências:', error);
    return res.status(500).json({
      success: false,
      message: 'Falha ao gerar arquivo PDF de evidências.',
      error: error?.message,
    });
  }
});

export default router;
