import { Router, Request, Response } from 'express';
import db from '../database/connection';
import { createAIProvider } from '../services/aiProvider';

const router = Router();

/**
 * POST /api/comparison
 * Compara dois documentos de requisitos e avalia o impacto direto na suíte de testes
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { documentId1, documentId2, documentAId, documentBId, provider } = req.body;
    const id1 = Number(documentId1 || documentAId);
    const id2 = Number(documentId2 || documentBId);

    if (!id1 || !id2 || isNaN(id1) || isNaN(id2)) {
      return res.status(400).json({
        success: false,
        message: 'Os identificadores dos dois documentos são obrigatórios.',
      });
    }

    if (id1 === id2) {
      return res.status(400).json({
        success: false,
        message: 'Por favor, selecione dois documentos diferentes para comparação.',
      });
    }

    const doc1 = db.prepare('SELECT id, name, version, content FROM documents WHERE id = ?').get(id1) as any;
    const doc2 = db.prepare('SELECT id, name, version, content FROM documents WHERE id = ?').get(id2) as any;

    if (!doc1 || !doc2) {
      return res.status(404).json({
        success: false,
        message: 'Um ou ambos os documentos informados não foram encontrados.',
      });
    }

    const aiProvider = createAIProvider(provider || process.env.AI_PROVIDER || 'mock');

    const startTime = Date.now();
    const comparisonResult = await aiProvider.compareDocuments(doc1.content, doc2.content);
    const durationMs = Date.now() - startTime;

    return res.status(200).json({
      success: true,
      message: 'Comparação de versões e análise de impacto concluídas com sucesso!',
      data: {
        document1: {
          id: doc1.id,
          name: doc1.name,
          version: doc1.version,
        },
        document2: {
          id: doc2.id,
          name: doc2.name,
          version: doc2.version,
        },
        durationMs,
        result: comparisonResult,
      },
    });
  } catch (error: any) {
    console.error('Erro na comparação de documentos:', error);
    return res.status(500).json({
      success: false,
      message: 'Falha durante a comparação de versões via IA.',
      error: error?.message,
    });
  }
});

export default router;
