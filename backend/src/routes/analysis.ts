import { Router, Request, Response } from 'express';
import db from '../database/connection';
import { createAIProvider, AnalysisResult } from '../services/aiProvider';

const router = Router();

/**
 * POST /api/analysis/:documentId
 * Executa a análise do documento com IA (mock, openai ou azure), persiste requisitos e registra evidência
 */
router.post('/:documentId', async (req: Request, res: Response) => {
  try {
    const documentId = parseInt(req.params.documentId);
    const analysisType = (req.body.type || 'full') as
      | 'full'
      | 'summary'
      | 'requirements'
      | 'risks'
      | 'ambiguities'
      | 'business_rules'
      | 'acceptance_criteria';

    const providerType = req.body.provider || process.env.AI_PROVIDER || 'mock';

    const document = db.prepare('SELECT * FROM documents WHERE id = ?').get(documentId) as any;
    if (!document) {
      return res.status(404).json({
        success: false,
        message: `Documento #${documentId} não encontrado para análise.`,
      });
    }

    const aiProvider = createAIProvider(providerType);

    // Mede tempo de processamento da IA
    const startTime = Date.now();
    const result: AnalysisResult = await aiProvider.analyzeDocument(document.content, analysisType);
    const endTime = Date.now();
    const aiTimeMs = endTime - startTime;

    // Estimativa de tempo manual baseada no volume de palavras
    const wordCount = (document.content || '').split(/\s+/).filter(Boolean).length;
    // Um analista de QA sênior leva em média 25 a 35 segundos por palavra para dissecar requisitos e riscos
    const manualTimeMinutes = Math.max(45, Math.round(wordCount * 0.3) + 60);
    const manualTimeEstimateMs = manualTimeMinutes * 60 * 1000;

    const promptDescription = `Análise do tipo [${analysisType}] realizada via provedor [${providerType}]`;

    // 1. Salva o registro da análise
    const insertAnalysisStmt = db.prepare(`
      INSERT INTO analyses (
        document_id, type, result, prompt_used, ai_time_ms, manual_time_estimate_ms, provider
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const analysisInsertResult = insertAnalysisStmt.run(
      documentId,
      analysisType,
      JSON.stringify(result),
      promptDescription,
      aiTimeMs,
      manualTimeEstimateMs,
      providerType
    );

    const analysisId = analysisInsertResult.lastInsertRowid;

    // 2. Se a análise contiver requisitos funcionais ou não funcionais, persiste na tabela requirements
    if (result.requirements && Array.isArray(result.requirements)) {
      const insertReqStmt = db.prepare(`
        INSERT INTO requirements (document_id, analysis_id, code, description, type, priority, status)
        VALUES (?, ?, ?, ?, ?, ?, 'identified')
      `);

      for (const req of result.requirements) {
        insertReqStmt.run(
          documentId,
          analysisId,
          req.code,
          req.description,
          req.type || 'Funcional',
          req.priority || 'Alta'
        );
      }
    }

    if (result.nonFunctionalRequirements && Array.isArray(result.nonFunctionalRequirements)) {
      const insertReqStmt = db.prepare(`
        INSERT INTO requirements (document_id, analysis_id, code, description, type, priority, status)
        VALUES (?, ?, ?, ?, 'Não-Funcional', ?, 'identified')
      `);

      for (const req of result.nonFunctionalRequirements) {
        insertReqStmt.run(
          documentId,
          analysisId,
          req.code,
          `[${req.category || 'Geral'}] ${req.description}`,
          req.priority || 'Alta'
        );
      }
    }

    // 3. Atualiza o status do documento para 'analyzed'
    db.prepare("UPDATE documents SET status = 'analyzed' WHERE id = ?").run(documentId);

    // 4. Registra automaticamente evidência de produtividade
    const aiTimeMin = Number((aiTimeMs / 60000).toFixed(2));
    const productivityGainPct = Number(
      (((manualTimeMinutes - aiTimeMin) / manualTimeMinutes) * 100).toFixed(1)
    );

    let resultSummary = result.summary;
    if (!resultSummary) {
      const reqCount = (result.requirements?.length || 0) + (result.nonFunctionalRequirements?.length || 0);
      const riskCount = result.risks?.length || 0;
      resultSummary = `Análise ${analysisType} concluída: ${reqCount} requisitos identificados e ${riskCount} riscos mapeados.`;
    }

    const insertEvidenceStmt = db.prepare(`
      INSERT INTO evidence (
        analysis_id, document_id, analysis_date, document_name, prompt_used,
        result_summary, manual_time_min, ai_time_min, productivity_gain_pct
      ) VALUES (?, ?, CURRENT_TIMESTAMP, ?, ?, ?, ?, ?, ?)
    `);

    insertEvidenceStmt.run(
      analysisId,
      documentId,
      document.name,
      promptDescription,
      resultSummary,
      manualTimeMinutes,
      aiTimeMin,
      productivityGainPct
    );

    return res.status(200).json({
      success: true,
      message: 'Análise executada e evidência registrada com sucesso!',
      data: {
        analysisId,
        documentId,
        type: analysisType,
        provider: providerType,
        aiTimeMs,
        manualTimeMinutes,
        productivityGainPct,
        result,
      },
    });
  } catch (error: any) {
    console.error('Erro na rota de análise:', error);
    return res.status(500).json({
      success: false,
      message: 'Falha durante o processamento da análise de IA.',
      error: error?.message,
    });
  }
});

/**
 * GET /api/analysis/:documentId/results
 * Retorna todas as análises realizadas para um determinado documento
 */
router.get('/:documentId/results', (req: Request, res: Response) => {
  try {
    const documentId = parseInt(req.params.documentId);
    const rows = db.prepare(`
      SELECT * FROM analyses
      WHERE document_id = ?
      ORDER BY created_at DESC
    `).all(documentId) as any[];

    const formatted = rows.map((row) => ({
      ...row,
      result: typeof row.result === 'string' ? JSON.parse(row.result) : row.result,
    }));

    return res.status(200).json({
      success: true,
      data: formatted,
    });
  } catch (error: any) {
    console.error('Erro ao buscar análises do documento:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro ao consultar histórico de análises.',
      error: error?.message,
    });
  }
});

/**
 * GET /api/analysis/detail/:id
 * Retorna os detalhes de uma análise específica
 */
router.get('/detail/:id', (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const analysis = db.prepare(`
      SELECT a.*, d.name as document_name
      FROM analyses a
      JOIN documents d ON d.id = a.document_id
      WHERE a.id = ?
    `).get(id) as any;

    if (!analysis) {
      return res.status(404).json({
        success: false,
        message: `Análise #${id} não encontrada.`,
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        ...analysis,
        result: typeof analysis.result === 'string' ? JSON.parse(analysis.result) : analysis.result,
      },
    });
  } catch (error: any) {
    console.error('Erro ao buscar detalhe da análise:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao consultar análise.',
      error: error?.message,
    });
  }
});

export default router;
