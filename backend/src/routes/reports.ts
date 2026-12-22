import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import db from '../database/connection';
import {
  generatePdfReport,
  generateExcelReport,
  generateWordReport,
  ReportData,
} from '../services/exportService';

const router = Router();

// Garante existência da pasta de relatórios gerados
const reportsDir = path.resolve(__dirname, '../../uploads/reports');
if (!fs.existsSync(reportsDir)) {
  fs.mkdirSync(reportsDir, { recursive: true });
}

/**
 * POST /api/reports/generate
 * Gera relatório nos formatos PDF, Excel ou Word com seções customizadas
 */
router.post('/generate', async (req: Request, res: Response) => {
  try {
    const {
      title,
      format: reportFormat = 'pdf',
      sections: rawSections = ['summary', 'requirements', 'test_cases', 'risks', 'traceability'],
      documentId: rawDocumentId,
      userId = 1,
    } = req.body;

    const sectionAliasMap: Record<string, string> = {
      'resumo executivo': 'summary',
      'summary': 'summary',
      'requisitos': 'requirements',
      'requirements': 'requirements',
      'casos de teste': 'test_cases',
      'test_cases': 'test_cases',
      'riscos': 'risks',
      'risks': 'risks',
      'matriz de rastreabilidade': 'traceability',
      'traceability': 'traceability',
      'evidências de automação': 'evidence',
      'evidencias de automacao': 'evidence',
      'evidence': 'evidence',
      'all': 'all',
    };

    const sections = (Array.isArray(rawSections) ? rawSections : []).map(
      (s: string) => sectionAliasMap[String(s).toLowerCase()] || String(s).toLowerCase()
    );

    const parsedDocId = rawDocumentId && rawDocumentId !== 'all' ? Number(rawDocumentId) : undefined;
    const documentId = parsedDocId && !isNaN(parsedDocId) ? parsedDocId : undefined;

    const reportTitle = title || `Relatório Técnico de QA - ${new Date().toLocaleDateString('pt-BR')}`;
    const cleanFormat = (reportFormat as string).toLowerCase();

    if (!['pdf', 'excel', 'word'].includes(cleanFormat)) {
      return res.status(400).json({
        success: false,
        message: 'Formato inválido. Os formatos suportados são: "pdf", "excel" ou "word".',
      });
    }

    // Coleta dados para o relatório
    let documentName = 'Consolidado Geral de Documentos';
    let summaryText = 'Relatório analítico consolidado gerado pela plataforma QA Copilot Analyzer.';

    if (documentId) {
      const doc = db.prepare('SELECT name, content FROM documents WHERE id = ?').get(documentId) as any;
      if (doc) {
        documentName = doc.name;
      }
      const lastAnalysis = db.prepare(`
        SELECT result FROM analyses WHERE document_id = ? ORDER BY created_at DESC LIMIT 1
      `).get(documentId) as any;

      if (lastAnalysis && lastAnalysis.result) {
        try {
          const parsed = JSON.parse(lastAnalysis.result);
          if (parsed.summary) summaryText = parsed.summary;
        } catch {
          // Mantém o resumo padrão
        }
      }
    }

    // Requisitos
    let requirements: any[] = [];
    if (sections.includes('requirements') || sections.includes('all')) {
      const reqQuery = documentId
        ? 'SELECT code, description, type, priority, status FROM requirements WHERE document_id = ? ORDER BY code ASC'
        : 'SELECT code, description, type, priority, status FROM requirements ORDER BY id DESC LIMIT 50';
      requirements = db.prepare(reqQuery).all(...(documentId ? [documentId] : []));
    }

    // Casos de Teste
    let testCases: any[] = [];
    if (sections.includes('test_cases') || sections.includes('all')) {
      const tcQuery = documentId
        ? 'SELECT tc_code, scenario, preconditions, steps, expected_result, priority, test_type, status FROM test_cases WHERE document_id = ? ORDER BY tc_code ASC'
        : 'SELECT tc_code, scenario, preconditions, steps, expected_result, priority, test_type, status FROM test_cases ORDER BY id DESC LIMIT 50';
      const tcRows = db.prepare(tcQuery).all(...(documentId ? [documentId] : [])) as any[];
      testCases = tcRows.map((tc) => {
        let steps = tc.steps;
        try {
          steps = JSON.parse(tc.steps);
        } catch {
          // ignora
        }
        return { ...tc, steps };
      });
    }

    // Rastreabilidade
    let traceability: any[] = [];
    if (sections.includes('traceability') || sections.includes('all')) {
      const traceQuery = documentId
        ? `SELECT r.code as requirement_code, tc.tc_code, t.acceptance_criteria, t.status
           FROM traceability t
           JOIN requirements r ON r.id = t.requirement_id
           JOIN test_cases tc ON tc.id = t.test_case_id
           WHERE r.document_id = ?`
        : `SELECT r.code as requirement_code, tc.tc_code, t.acceptance_criteria, t.status
           FROM traceability t
           JOIN requirements r ON r.id = t.requirement_id
           JOIN test_cases tc ON tc.id = t.test_case_id
           LIMIT 50`;
      traceability = db.prepare(traceQuery).all(...(documentId ? [documentId] : []));
    }

    // Riscos (extraídos das análises)
    let risks: any[] = [];
    if (sections.includes('risks') || sections.includes('all')) {
      const analysisQuery = documentId
        ? 'SELECT result FROM analyses WHERE document_id = ? ORDER BY created_at DESC LIMIT 3'
        : 'SELECT result FROM analyses ORDER BY created_at DESC LIMIT 5';
      const analysesRows = db.prepare(analysisQuery).all(...(documentId ? [documentId] : [])) as any[];
      for (const aRow of analysesRows) {
        try {
          const parsed = JSON.parse(aRow.result);
          if (parsed.risks && Array.isArray(parsed.risks)) {
            risks.push(...parsed.risks);
          }
        } catch {
          // ignora
        }
      }
    }

    let roiStats: ReportData['roiStats'] | undefined;
    if (sections.includes('evidence') || sections.includes('all')) {
      const evRow = db.prepare(`
        SELECT SUM(manual_time_min) as manual_min, SUM(ai_time_min) as ai_min, AVG(productivity_gain_pct) as avg_gain
        FROM evidence
      `).get() as { manual_min: number | null; ai_min: number | null; avg_gain: number | null };
      const roiCfg = db.prepare('SELECT hourly_rate FROM roi_config ORDER BY id DESC LIMIT 1').get() as { hourly_rate: number } | undefined;
      const rate = roiCfg?.hourly_rate || 95;
      const hoursSaved = Number(Math.max(0, ((evRow?.manual_min || 0) - (evRow?.ai_min || 0)) / 60).toFixed(1));
      roiStats = {
        totalHoursSaved: hoursSaved,
        financialSavings: Number((hoursSaved * rate).toFixed(2)),
        avgGainPct: Number((evRow?.avg_gain || 98.5).toFixed(1)),
      };
    }

    const reportData: ReportData = {
      title: reportTitle,
      documentName,
      author: 'QA Copilot Engine',
      summary: sections.includes('summary') || sections.includes('all') ? summaryText : undefined,
      requirements,
      testCases,
      traceability,
      risks: risks.slice(0, 10),
      roiStats,
    };

    let fileBuffer: Buffer;
    let fileExt = 'pdf';

    if (cleanFormat === 'excel') {
      fileBuffer = await generateExcelReport(reportData);
      fileExt = 'xlsx';
    } else if (cleanFormat === 'word') {
      fileBuffer = await generateWordReport(reportData);
      fileExt = 'docx';
    } else {
      fileBuffer = await generatePdfReport(reportData);
      fileExt = 'pdf';
    }

    const fileName = `relatorio_${uuidv4().slice(0, 8)}.${fileExt}`;
    const fullFilePath = path.join(reportsDir, fileName);
    fs.writeFileSync(fullFilePath, fileBuffer);

    const relativePath = `uploads/reports/${fileName}`;

    const insertStmt = db.prepare(`
      INSERT INTO reports (title, type, content_config, generated_by, file_path)
      VALUES (?, ?, ?, ?, ?)
    `);

    const insertResult = insertStmt.run(
      reportTitle,
      cleanFormat,
      JSON.stringify({ sections, documentId }),
      userId,
      relativePath
    );

    const reportId = Number(insertResult.lastInsertRowid);
    const createdReport = db.prepare('SELECT * FROM reports WHERE id = ?').get(reportId);

    return res.status(201).json({
      success: true,
      message: 'Relatório gerado com sucesso!',
      data: {
        ...createdReport,
        downloadUrl: `/api/reports/${reportId}/download`,
      },
    });
  } catch (error: any) {
    console.error('Erro na geração de relatório:', error);
    return res.status(500).json({
      success: false,
      message: 'Falha durante a geração do relatório.',
      error: error?.message,
    });
  }
});

/**
 * GET /api/reports
 * Lista os relatórios gerados anteriormente
 */
router.get('/', (_req: Request, res: Response) => {
  try {
    const reports = db.prepare(`
      SELECT 
        r.*,
        u.name as generator_name
      FROM reports r
      LEFT JOIN users u ON u.id = r.generated_by
      ORDER BY r.created_at DESC
    `).all() as any[];

    const formatted = reports.map((rep) => ({
      ...rep,
      downloadUrl: `/api/reports/${rep.id}/download`,
    }));

    return res.status(200).json({
      success: true,
      data: formatted,
    });
  } catch (error: any) {
    console.error('Erro ao listar relatórios:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao consultar relatórios.',
      error: error?.message,
    });
  }
});

/**
 * GET /api/reports/:id/download
 * Realiza o download do arquivo do relatório gerado
 */
router.get('/:id/download', (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const report = db.prepare('SELECT * FROM reports WHERE id = ?').get(id) as any;

    if (!report) {
      return res.status(404).json({
        success: false,
        message: `Relatório #${id} não encontrado.`,
      });
    }

    const fullPath = path.resolve(__dirname, '../../', report.file_path);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({
        success: false,
        message: 'O arquivo correspondente a este relatório não foi encontrado no servidor.',
      });
    }

    const ext = path.extname(fullPath).toLowerCase();
    let contentType = 'application/octet-stream';
    if (ext === '.pdf') contentType = 'application/pdf';
    else if (ext === '.xlsx') contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    else if (ext === '.docx') contentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    const safeFilename = `${report.title.replace(/[^a-zA-Z0-9_-]/g, '_')}${ext}`;

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);

    const fileStream = fs.createReadStream(fullPath);
    return fileStream.pipe(res);
  } catch (error: any) {
    console.error('Erro no download do relatório:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro ao processar download do relatório.',
      error: error?.message,
    });
  }
});

/**
 * DELETE /api/reports/:id
 * Remove o relatório do banco de dados e apaga o arquivo físico
 */
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const report = db.prepare('SELECT * FROM reports WHERE id = ?').get(id) as any;

    if (!report) {
      return res.status(404).json({
        success: false,
        message: `Relatório #${id} não encontrado.`,
      });
    }

    if (report.file_path) {
      const fullPath = path.resolve(__dirname, '../../', report.file_path);
      if (fs.existsSync(fullPath)) {
        try {
          fs.unlinkSync(fullPath);
        } catch (err) {
          console.warn('Erro ao remover arquivo físico do relatório:', err);
        }
      }
    }

    db.prepare('DELETE FROM reports WHERE id = ?').run(id);

    return res.status(200).json({
      success: true,
      message: 'Relatório excluído com sucesso.',
    });
  } catch (error: any) {
    console.error('Erro ao excluir relatório:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao excluir relatório.',
      error: error?.message,
    });
  }
});

export default router;
