# 🛡️🤖 QA Copilot Analyzer

> **Plataforma Enterprise de Automação de Análise Documental, Geração de Artefatos de Teste e Evidências de Produtividade com IA para Qualidade de Software (QA).**

[![Node.js](https://img.shields.io/badge/Node.js-22.5%2B%20%2F%2024.x-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18.x-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Material UI](https://img.shields.io/badge/Material%20UI-5.x-007FFF?style=for-the-badge&logo=mui&logoColor=white)](https://mui.com/)
[![SQLite](https://img.shields.io/badge/SQLite-node%3Asqlite-07405E?style=for-the-badge&logo=sqlite&logoColor=white)](https://www.sqlite.org/)

---

## 📖 Descrição

O **QA Copilot Analyzer** é uma aplicação web full-stack projetada para demonstrar, de forma prática e executiva, a automação do processo de análise documental utilizando **Microsoft Copilot / Azure OpenAI / OpenAI** em áreas de **Qualidade de Software (QA)**.

A plataforma processa documentos de requisitos, especificações funcionais, histórias de usuário e casos de uso (`.pdf`, `.docx`, `.txt`), gera automaticamente artefatos de teste estruturados, mapeia a matriz de rastreabilidade, compara versões de documentos com análise de impacto, registra evidências auditáveis de ganho de produtividade (**Meta Copilot**) e calcula o **ROI da IA**.

---

## ✨ Funcionalidades Principais

1. 📊 **Dashboard Executivo**: KPIs de documentos analisados, requisitos identificados, casos de teste gerados, horas economizadas, gráficos de desempenho (Recharts) e histórico recente.
2. 📤 **Upload de Documentos**: Área drag-and-drop para arquivos `.pdf`, `.docx` e `.txt` com extração automática de texto e histórico persistido em SQLite.
3. 🔍 **Módulo de Análise Documental**: Geração de resumo executivo, requisitos funcionais, requisitos não funcionais, regras de negócio, critérios de aceitação (BDD), matriz de riscos e detecção de ambiguidades/lacunas.
4. 🧪 **Geração Automática de Casos de Teste**: Tabela interativa e editável com ID, cenário, pré-condições, passos, resultado esperado, prioridade, tipo de teste e status.
5. ⚖️ **Comparação de Versões**: Seleção de dois documentos para exibição de inclusões, alterações (antes/depois), remoções e impacto em testes existentes.
6. 🔗 **Matriz de Rastreabilidade (RTM)**: Relacionamento entre Requisito, Critério de Aceitação, Caso de Teste e Status, com indicador de cobertura.
7. 🧠 **Meta Copilot (Evidências de Produtividade)**: Registro de data da análise, documento analisado, prompt utilizado, resultado obtido, tempo manual estimado, tempo com IA e percentual de ganho — com exportação em PDF.
8. 💰 **ROI da IA (Diferencial)**: Simulador financeiro calculando horas economizadas, redução de esforço, percentual de automação e valor financeiro economizado (R$).
9. 📑 **Relatórios Exportáveis**: Geração e download de relatórios em **PDF**, **Excel (`.xlsx`)** e **Word (`.docx`)** com seleção granular de seções.
10. 🗄️ **Base de Dados Relacional (SQLite)**: Persistência local pronta para uso com dados iniciais de demonstração (*seed data*).
11. 🎭 **Mock AI Engine**: Motor determinístico de respostas simuladas realistas em Português para demonstração offline sem custo de tokens.
12. 🌐 **Arquitetura Pronta para IA Real (Provider Pattern)**: Suporte nativo para alternar via `.env` entre **Mock**, **OpenAI API** e **Azure OpenAI Service**.

---

## 🏗️ Arquitetura do Sistema

```mermaid
flowchart TD
    subgraph Frontend["Frontend (React + TypeScript + Material UI + Vite)"]
        Pages["9 Páginas: Dashboard, Documentos, Análise, Casos de Teste, Comparação, Rastreabilidade, Meta Copilot, ROI, Relatórios"]
        APIClient["API Client (Axios + Adapters)"]
        Pages --> APIClient
    end

    subgraph Backend["Backend (Node.js + Express + TypeScript)"]
        Router["REST API (/api/*)"]
        Parser["Document Parser (pdf-parse, mammoth, txt)"]
        Exporter["Export Service (pdfkit, exceljs, docx)"]
        Upload["Upload Middleware (Multer)"]
        Router --> Parser
        Router --> Exporter
        Router --> Upload
    end

    subgraph AIProviderLayer["AI Provider Layer (Provider Pattern)"]
        Factory{"createAIProvider()"}
        MockProvider["MockAIProvider (Offline)"]
        OpenAIProvider["OpenAIProvider (OpenAI SDK)"]
        AzureProvider["AzureOpenAIProvider (Azure OpenAI)"]
        Router --> Factory
        Factory -->|AI_PROVIDER=mock| MockProvider
        Factory -->|AI_PROVIDER=openai| OpenAIProvider
        Factory -->|AI_PROVIDER=azure| AzureProvider
    end

    subgraph DatabaseLayer["Persistência Local"]
        DB[(SQLite via node:sqlite - backend/data/qa-copilot.db)]
        Router --> DB
    end

    APIClient -->|HTTP / JSON / Blob| Router
```

---

## 🛠️ Tecnologias Utilizadas

### Frontend
| Tecnologia | Finalidade |
| :--- | :--- |
| **React 18 + TypeScript** | Interface declarativa com tipagem estática |
| **Material UI (MUI v5) + MUI X DataGrid** | Design system corporativo, responsivo e tabelas avançadas |
| **Recharts** | Gráficos de barras, pizza/rosca e linha |
| **React Dropzone** | Upload drag-and-drop de documentos |
| **Axios + Notistack + React Router** | Consumo da API, notificações e roteamento |
| **Vite 5** | Bundler e servidor de desenvolvimento com proxy `/api` |

### Backend
| Tecnologia | Finalidade |
| :--- | :--- |
| **Node.js (v22.5+ / v24) + Express** | Servidor REST API modular |
| **TypeScript** | Segurança de tipos no backend |
| **SQLite (`node:sqlite`)** | Banco de dados relacional embarcado sem necessidade de compilação C++ nativa |
| **Multer + `pdf-parse` + `mammoth`** | Upload e extração de texto de PDF, DOCX e TXT |
| **`pdfkit` + `exceljs` + `docx`** | Geração e download de relatórios em PDF, Excel e Word |
| **`openai` SDK** | Integração pronta para OpenAI e Azure OpenAI |

---

## 📋 Pré-requisitos

- **Node.js**: versão **22.5.0 ou superior** (testado em **v24.19.0**, que inclui o módulo nativo `node:sqlite`)
- **npm**: versão 9.0.0 ou superior

---

## 🚀 Instalação e Execução Local

### 1. Acessar o diretório do projeto
```bash
cd "qa-copilot-analyzer"
```

### 2. Configurar variáveis de ambiente
O diretório `backend/.env` já vem pré-configurado com `AI_PROVIDER=mock`. Caso queira customizar a raiz ou o backend, utilize `.env.example` como referência:
```bash
copy backend\.env.example backend\.env
```

### 3. Instalar dependências
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 4. Executar em desenvolvimento (2 terminais)
- **Terminal 1 — Backend (http://localhost:3001)**:
  ```bash
  cd backend
  npm run dev
  ```
- **Terminal 2 — Frontend (http://localhost:5173)**:
  ```bash
  cd frontend
  npm run dev
  ```

### 5. Build de Produção
```bash
cd backend && npm run build
cd ../frontend && npm run build
```

---

## ⚙️ Configuração dos Provedores de IA (`backend/.env`)

Altere `AI_PROVIDER` em `backend/.env` para alternar entre demonstração simulada e IA real:

### Modo Simulado (Padrão)
```env
PORT=3001
AI_PROVIDER=mock
```

### Modo OpenAI
```env
PORT=3001
AI_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
```

### Modo Azure OpenAI (Microsoft)
```env
PORT=3001
AI_PROVIDER=azure
AZURE_OPENAI_ENDPOINT=https://seu-recurso.openai.azure.com
AZURE_OPENAI_API_KEY=sua-chave
AZURE_OPENAI_DEPLOYMENT=gpt-4o-mini
AZURE_OPENAI_API_VERSION=2024-10-01-preview
```

---

## 📂 Estrutura de Diretórios

```
qa-copilot-analyzer/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── backend/
│   ├── .env
│   ├── .env.example
│   ├── package.json
│   ├── tsconfig.json
│   ├── data/                         # Banco SQLite gerado automaticamente (qa-copilot.db)
│   ├── uploads/                      # Documentos enviados e relatórios gerados
│   └── src/
│       ├── index.ts                  # Entry point Express
│       ├── database/
│       │   ├── connection.ts         # Adaptador síncrono sobre node:sqlite + init do schema
│       │   └── schema.sql            # DDL das 9 tabelas + seed data em PT-BR
│       ├── middleware/
│       │   └── upload.ts             # Upload Multer (PDF/DOCX/TXT até 10MB)
│       ├── routes/
│       │   ├── analysis.ts
│       │   ├── comparison.ts
│       │   ├── dashboard.ts
│       │   ├── documents.ts
│       │   ├── evidence.ts
│       │   ├── reports.ts
│       │   ├── roi.ts
│       │   ├── testcases.ts
│       │   └── traceability.ts
│       └── services/
│           ├── aiProvider.ts         # Interface AIProvider + Factory
│           ├── mockAI.ts             # Provedor Mock realista em PT-BR
│           ├── openaiProvider.ts     # Provedor OpenAI
│           ├── azureProvider.ts      # Provedor Azure OpenAI
│           ├── documentParser.ts     # Extração de PDF, DOCX e TXT
│           └── exportService.ts      # Exportação PDF, Excel e Word
└── frontend/
    ├── index.html
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts                # Proxy /api -> http://localhost:3001
    └── src/
        ├── App.tsx
        ├── main.tsx
        ├── theme.ts                  # Tema Material UI corporativo
        ├── types/index.ts
        ├── api/client.ts             # Cliente Axios + normalização de contratos
        ├── components/Layout/
        │   ├── Header.tsx
        │   ├── MainLayout.tsx
        │   └── Sidebar.tsx
        └── pages/
            ├── DashboardPage.tsx
            ├── DocumentsPage.tsx
            ├── AnalysisPage.tsx
            ├── TestCasesPage.tsx
            ├── ComparisonPage.tsx
            ├── TraceabilityPage.tsx
            ├── EvidencePage.tsx
            ├── ROIPage.tsx
            └── ReportsPage.tsx
```

---

## 📡 Endpoints da API REST (`/api`)

| Método | Endpoint | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Healthcheck e provedor de IA ativo |
| `GET` | `/api/dashboard/stats` | KPIs, séries mensais, distribuição por tipo de teste e histórico |
| `GET` | `/api/documents` | Lista documentos com paginação e contadores |
| `POST` | `/api/documents/upload` | Upload de PDF, DOCX ou TXT com parsing automático |
| `GET` / `DELETE` | `/api/documents/:id` | Detalhes ou exclusão de documento |
| `POST` | `/api/analysis/:documentId` | Executa análise com IA e grava evidência no Meta Copilot |
| `GET` | `/api/analysis/:documentId/results` | Lista histórico de análises de um documento |
| `GET` / `POST` | `/api/testcases` | Lista ou cria casos de teste |
| `POST` | `/api/testcases/generate/:documentId` | Gera casos de teste via IA e cria vínculos na rastreabilidade |
| `PUT` / `DELETE` | `/api/testcases/:id` | Atualiza ou exclui caso de teste |
| `POST` | `/api/comparison` | Compara dois documentos e aponta impacto nos testes |
| `GET` / `POST` | `/api/traceability` | Lista matriz de rastreabilidade + cobertura ou cria vínculo |
| `PUT` / `DELETE` | `/api/traceability/:id` | Atualiza status ou remove vínculo |
| `GET` / `POST` | `/api/evidence` | Lista evidências Meta Copilot ou registra manualmente |
| `GET` | `/api/evidence/export-pdf` | Exporta relatório PDF com todas as evidências |
| `POST` | `/api/reports/generate` | Gera relatório em `pdf`, `excel` ou `word` |
| `GET` | `/api/reports` | Lista relatórios gerados |
| `GET` / `DELETE` | `/api/reports/:id/download` \| `/:id` | Download ou remoção de relatório |
| `GET` | `/api/roi/calculate` | Calcula horas economizadas, economia financeira e projeções |
| `PUT` | `/api/roi/config` | Atualiza taxa/hora do analista e volume mensal |

---

## 🗄️ Tabelas do Banco de Dados (`backend/src/database/schema.sql`)

- **`users`**: Usuários/analistas do sistema
- **`documents`**: Documentos enviados, conteúdo extraído, versão e status
- **`analyses`**: Histórico de análises de IA com resultado JSON, prompt e tempos
- **`requirements`**: Requisitos funcionais e não funcionais extraídos
- **`test_cases`**: Casos de teste gerados ou editados manualmente
- **`traceability`**: Matriz relacionando requisito, critério de aceitação, caso de teste e status
- **`evidence`**: Registros de produtividade da tela **Meta Copilot**
- **`reports`**: Metadados e caminhos dos relatórios exportados (PDF/Excel/Word)
- **`roi_config`**: Parâmetros configuráveis para cálculo de ROI
