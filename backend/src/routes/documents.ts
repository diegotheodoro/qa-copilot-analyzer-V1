import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import db from '../database/connection';
import { upload } from '../middleware/upload';
import { parseDocument } from '../services/documentParser';

const router = Router();

/**
 * GET /api/documents
 * Lista documentos com suporte a paginação e busca por nome ou status
 */
router.get('/', (req: Request, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 10));
    const offset = (page - 1) * limit;
    const search = (req.query.search as string || '').trim();
    const status = (req.query.status as string || '').trim();

    let whereClause = '1=1';
    const params: any[] = [];

    if (search) {
      whereClause += ' AND (d.name LIKE ? OR d.content LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    if (status) {
      whereClause += ' AND d.status = ?';
      params.push(status);
    }

    // Total de registros para paginação
    const countQuery = `SELECT COUNT(*) as count FROM documents d WHERE ${whereClause}`;
    const totalRow = db.prepare(countQuery).get(...params) as { count: number };
    const total = totalRow.count;

    // Documentos enriquecidos com contagem de requisitos e análises
    const listQuery = `
      SELECT 
        d.id,
        d.name,
        d.type,
        d.file_path,
        d.version,
        d.status,
        d.created_at,
        d.uploaded_by,
        u.name as uploader_name,
        (SELECT COUNT(*) FROM analyses a WHERE a.document_id = d.id) as analyses_count,
        (SELECT COUNT(*) FROM requirements r WHERE r.document_id = d.id) as requirements_count,
        (SELECT COUNT(*) FROM test_cases tc WHERE tc.document_id = d.id) as test_cases_count
      FROM documents d
      LEFT JOIN users u ON u.id = d.uploaded_by
      WHERE ${whereClause}
      ORDER BY d.created_at DESC
      LIMIT ? OFFSET ?
    `;

    const documents = db.prepare(listQuery).all(...params, limit, offset);

    return res.status(200).json({
      success: true,
      data: documents,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error: any) {
    console.error('Erro ao listar documentos:', error);
    return res.status(500).json({
      success: false,
      message: 'Não foi possível carregar a lista de documentos.',
      error: error?.message,
    });
  }
});

/**
 * POST /api/documents/upload
 * Realiza upload de arquivo (PDF, DOCX, TXT) ou recebe texto digitado diretamente
 */
router.post('/upload', upload.single('file'), async (req: Request, res: Response) => {
  try {
    const file = req.file;
    const bodyContent = req.body.content;
    const bodyName = req.body.name;
    const uploadedBy = req.body.uploaded_by ? parseInt(req.body.uploaded_by) : 1;

    let docName = '';
    let docType = 'txt';
    let docContent = '';
    let storedFilePath = '';

    if (file) {
      docName = bodyName || file.originalname;
      storedFilePath = path.relative(path.resolve(__dirname, '../../'), file.path).replace(/\\/g, '/');
      const parsed = await parseDocument(file.path, file.originalname, file.mimetype);
      docContent = parsed.text;
      docType = parsed.type;
    } else if (bodyContent && bodyContent.trim().length > 0) {
      docName = bodyName || `Documento Manual - ${new Date().toISOString().slice(0, 10)}`;
      docContent = bodyContent.trim();
      docType = req.body.type || 'txt';
    } else {
      return res.status(400).json({
        success: false,
        message: 'Nenhum arquivo enviado e nenhum conteúdo de texto fornecido.',
      });
    }

    const insertStmt = db.prepare(`
      INSERT INTO documents (name, type, content, file_path, uploaded_by, version, status)
      VALUES (?, ?, ?, ?, ?, 1, 'parsed')
    `);

    const result = insertStmt.run(docName, docType, docContent, storedFilePath, uploadedBy);
    const createdId = result.lastInsertRowid;

    const createdDoc = db.prepare('SELECT * FROM documents WHERE id = ?').get(createdId);

    return res.status(201).json({
      success: true,
      message: 'Documento importado e analisado com sucesso!',
      data: createdDoc,
    });
  } catch (error: any) {
    console.error('Erro no upload de documento:', error);
    return res.status(500).json({
      success: false,
      message: error?.message || 'Erro durante o upload e processamento do documento.',
    });
  }
});

/**
 * GET /api/documents/:id
 * Retorna detalhes completos de um documento, incluindo análises e requisitos
 */
router.get('/:id', (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const document = db.prepare(`
      SELECT d.*, u.name as uploader_name
      FROM documents d
      LEFT JOIN users u ON u.id = d.uploaded_by
      WHERE d.id = ?
    `).get(id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: `Documento com ID ${id} não foi encontrado.`,
      });
    }

    const analyses = db.prepare(`
      SELECT id, type, provider, ai_time_ms, manual_time_estimate_ms, created_at
      FROM analyses
      WHERE document_id = ?
      ORDER BY created_at DESC
    `).all(id);

    const requirements = db.prepare(`
      SELECT *
      FROM requirements
      WHERE document_id = ?
      ORDER BY code ASC
    `).all(id);

    const testCases = db.prepare(`
      SELECT tc.*, r.code as requirement_code
      FROM test_cases tc
      LEFT JOIN requirements r ON r.id = tc.requirement_id
      WHERE tc.document_id = ?
      ORDER BY tc.tc_code ASC
    `).all(id);

    return res.status(200).json({
      success: true,
      data: {
        ...document,
        analyses,
        requirements,
        testCases,
      },
    });
  } catch (error: any) {
    console.error('Erro ao buscar detalhes do documento:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao consultar documento.',
      error: error?.message,
    });
  }
});

/**
 * DELETE /api/documents/:id
 * Remove o documento, registros vinculados e o arquivo físico se existente
 */
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const document = db.prepare('SELECT * FROM documents WHERE id = ?').get(id) as any;

    if (!document) {
      return res.status(404).json({
        success: false,
        message: `Documento #${id} não encontrado.`,
      });
    }

    // Se houver arquivo físico gravado, tenta remover
    if (document.file_path) {
      const fullPath = path.resolve(__dirname, '../../', document.file_path);
      if (fs.existsSync(fullPath)) {
        try {
          fs.unlinkSync(fullPath);
        } catch (unlinkErr) {
          console.warn(`Não foi possível remover o arquivo físico ${fullPath}:`, unlinkErr);
        }
      }
    }

    db.prepare('DELETE FROM documents WHERE id = ?').run(id);

    return res.status(200).json({
      success: true,
      message: `Documento "${document.name}" excluído com sucesso.`,
    });
  } catch (error: any) {
    console.error('Erro ao excluir documento:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro ao excluir documento.',
      error: error?.message,
    });
  }
});

export default router;
