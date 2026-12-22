import dotenv from 'dotenv';
// Carrega as variáveis de ambiente antes de qualquer outro módulo
dotenv.config();

import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import fs from 'fs';
import multer from 'multer';

// Inicializa a conexão com o banco de dados e executa o esquema
import './database/connection';

// Importação das rotas
import dashboardRoutes from './routes/dashboard';
import documentsRoutes from './routes/documents';
import analysisRoutes from './routes/analysis';
import testcasesRoutes from './routes/testcases';
import comparisonRoutes from './routes/comparison';
import traceabilityRoutes from './routes/traceability';
import evidenceRoutes from './routes/evidence';
import reportsRoutes from './routes/reports';
import roiRoutes from './routes/roi';

const app = express();
const PORT = process.env.PORT || 3001;

// Garante que os diretórios necessários existam na inicialização
const requiredDirs = [
  path.resolve(__dirname, '../data'),
  path.resolve(__dirname, '../uploads'),
  path.resolve(__dirname, '../uploads/reports'),
];

for (const dir of requiredDirs) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// Middlewares de Segurança e Logging
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

app.use(morgan('dev'));

// Middlewares de parsing de requisições
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Servidor de arquivos estáticos para uploads
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

// Rota de Healthcheck do Servidor
app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'online',
    timestamp: new Date().toISOString(),
    service: 'QA Copilot Analyzer Backend',
    provider: process.env.AI_PROVIDER || 'mock',
    version: '1.0.0',
  });
});

// Montagem das rotas da API
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/documents', documentsRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/testcases', testcasesRoutes);
app.use('/api/comparison', comparisonRoutes);
app.use('/api/traceability', traceabilityRoutes);
app.use('/api/evidence', evidenceRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/roi', roiRoutes);

// Tratamento de rotas não encontradas (404)
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `A rota [${req.method}] ${req.originalUrl} não foi encontrada no servidor.`,
  });
});

// Middleware Global de Tratamento de Erros
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Erro global capturado:', err);

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'O arquivo enviado excede o limite máximo permitido de 10MB.',
      });
    }
    return res.status(400).json({
      success: false,
      message: `Erro no upload do arquivo: ${err.message}`,
    });
  }

  return res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Ocorreu um erro interno inesperado no servidor.',
    error: process.env.NODE_ENV === 'development' ? err : undefined,
  });
});

// Inicialização do servidor HTTP
const server = app.listen(PORT, () => {
  const activeProvider = (process.env.AI_PROVIDER || 'mock').toUpperCase();
  console.log('================================================================');
  console.log('🚀 QA COPILOT ANALYZER - SERVIÇO BACKEND INICIADO COM SUCESSO');
  console.log(`📡 Porta: http://localhost:${PORT}`);
  console.log(`🤖 Provedor de IA Ativo: [${activeProvider}]`);
  console.log(`📁 Diretório de Dados: ${path.resolve(__dirname, '../data')}`);
  console.log(`📂 Diretório de Uploads: ${path.resolve(__dirname, '../uploads')}`);
  console.log('================================================================');
});

export default app;
export { server };
