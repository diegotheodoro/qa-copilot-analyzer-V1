-- ============================================================
-- QA COPILOT ANALYZER - ESQUEMA DO BANCO DE DADOS (SQLite)
-- ============================================================

-- Tabela de Usuários
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT DEFAULT 'analyst',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de Documentos
CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    content TEXT NOT NULL,
    file_path TEXT,
    uploaded_by INTEGER,
    version INTEGER DEFAULT 1,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (uploaded_by) REFERENCES users (id) ON DELETE SET NULL
);

-- Tabela de Análises de IA
CREATE TABLE IF NOT EXISTS analyses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    document_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    result TEXT NOT NULL,
    prompt_used TEXT,
    ai_time_ms INTEGER NOT NULL DEFAULT 0,
    manual_time_estimate_ms INTEGER NOT NULL DEFAULT 0,
    provider TEXT DEFAULT 'mock',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (document_id) REFERENCES documents (id) ON DELETE CASCADE
);

-- Tabela de Requisitos Extraídos
CREATE TABLE IF NOT EXISTS requirements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    document_id INTEGER NOT NULL,
    analysis_id INTEGER,
    code TEXT NOT NULL,
    description TEXT NOT NULL,
    type TEXT NOT NULL,
    priority TEXT NOT NULL,
    status TEXT DEFAULT 'identified',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (document_id) REFERENCES documents (id) ON DELETE CASCADE,
    FOREIGN KEY (analysis_id) REFERENCES analyses (id) ON DELETE SET NULL
);

-- Tabela de Casos de Teste Gerados
CREATE TABLE IF NOT EXISTS test_cases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    requirement_id INTEGER,
    document_id INTEGER NOT NULL,
    tc_code TEXT NOT NULL,
    scenario TEXT NOT NULL,
    preconditions TEXT,
    steps TEXT NOT NULL,
    expected_result TEXT NOT NULL,
    priority TEXT NOT NULL,
    test_type TEXT NOT NULL,
    status TEXT DEFAULT 'draft',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (requirement_id) REFERENCES requirements (id) ON DELETE SET NULL,
    FOREIGN KEY (document_id) REFERENCES documents (id) ON DELETE CASCADE
);

-- Tabela de Matriz de Rastreabilidade
CREATE TABLE IF NOT EXISTS traceability (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    requirement_id INTEGER NOT NULL,
    test_case_id INTEGER NOT NULL,
    acceptance_criteria TEXT,
    status TEXT DEFAULT 'mapped',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (requirement_id) REFERENCES requirements (id) ON DELETE CASCADE,
    FOREIGN KEY (test_case_id) REFERENCES test_cases (id) ON DELETE CASCADE,
    UNIQUE(requirement_id, test_case_id)
);

-- Tabela de Evidências de Produtividade
CREATE TABLE IF NOT EXISTS evidence (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    analysis_id INTEGER,
    document_id INTEGER NOT NULL,
    analysis_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    document_name TEXT NOT NULL,
    prompt_used TEXT,
    result_summary TEXT,
    manual_time_min REAL NOT NULL DEFAULT 0,
    ai_time_min REAL NOT NULL DEFAULT 0,
    productivity_gain_pct REAL NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (analysis_id) REFERENCES analyses (id) ON DELETE SET NULL,
    FOREIGN KEY (document_id) REFERENCES documents (id) ON DELETE CASCADE
);

-- Tabela de Relatórios Gerados
CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    type TEXT NOT NULL,
    content_config TEXT,
    generated_by INTEGER,
    file_path TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (generated_by) REFERENCES users (id) ON DELETE SET NULL
);

-- Tabela de Configuração de ROI
CREATE TABLE IF NOT EXISTS roi_config (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    hourly_rate REAL DEFAULT 95.0,
    monthly_volume INTEGER DEFAULT 30,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- DADOS INICIAIS (SEED)
-- ============================================================

-- Usuário Padrão
INSERT OR IGNORE INTO users (id, name, email, role)
VALUES (1, 'Admin QA Lead', 'admin@qacopilot.io', 'lead_qa');

-- Configuração inicial de ROI
INSERT OR IGNORE INTO roi_config (id, hourly_rate, monthly_volume)
VALUES (1, 95.00, 30);

-- Documento 1: Sistema de Gestão de Pedidos
INSERT OR IGNORE INTO documents (id, name, type, content, file_path, uploaded_by, version, status, created_at)
VALUES (
    1,
    'Sistema de Gestão de Pedidos - Especificação Funcional v1.2',
    'txt',
    'DOCUMENTO DE ESPECIFICAÇÃO DE REQUISITOS - SISTEMA DE GESTÃO DE PEDIDOS (OMS)

1. OBJETIVO DO SISTEMA
O Sistema de Gestão de Pedidos centraliza o processamento de compras originadas nos canais online (E-commerce B2C e B2B), coordenando validação de estoque, análise antifraude, faturamento e expedição integrada.

2. REQUISITOS FUNCIONAIS
RF001 - Autenticação e Autorização: O sistema deve permitir autenticação corporativa via OAuth2/OpenID Connect. Apenas operadores com perfil "Faturamento" podem autorizar notas fiscais.
RF002 - Captura de Pedidos: O sistema deve receber pedidos via webhook HTTPS ou fila RabbitMQ em até 500ms. Cada pedido deve possuir identificador único UUIDv4.
RF003 - Validação de Estoque em Tempo Real: Antes de confirmar o pedido, o sistema deve reservar o saldo do estoque nas filiais mais próximas do CEP de entrega.
RF004 - Cálculo de Frete e Prazos: O cálculo de frete deve consultar as tabelas de transportadoras e retornar valor com até 2 casas decimais e prazo em dias úteis.
RF005 - Integração Antifraude: Transações acima de R$ 500,00 ou com divergência de endereço de entrega/faturamento devem ser submetidas à pontuação de risco. Score superior a 75 deve bloquear o pedido para análise manual.
RF006 - Cancelamento e Estorno: O cliente poderá solicitar cancelamento automático se o status estiver "Em Processamento". Pedidos já despachados exigem fluxo de logística reversa.

3. REQUISITOS NÃO-FUNCIONAIS
RNF001 - Desempenho: O processamento de checkout não deve exceder 2 segundos em 95% das requisições (p95).
RNF002 - Segurança: Todos os dados de cartão e pessoais devem ser mascarados em logs conforme LGPD. Comunicação obrigatória via TLS 1.3.
RNF003 - Disponibilidade: O sistema deve manter índice de disponibilidade de 99.9% durante a Black Friday.

4. REGRAS DE NEGÓCIO
RN001 - Pedidos com cupons de primeira compra só são válidos se o CPF nunca concluiu pedido anterior com status "Faturado".
RN002 - Prazo limite de cancelamento sem taxa é de 7 dias corridos após o recebimento do produto.',
    'uploads/sistema_gestao_pedidos.txt',
    1,
    1,
    'analyzed',
    '2026-09-10 10:15:00'
);

-- Documento 2: Portal do Cliente
INSERT OR IGNORE INTO documents (id, name, type, content, file_path, uploaded_by, version, status, created_at)
VALUES (
    2,
    'Portal do Cliente - Requisitos de Autenticação e Autoatendimento v2.0',
    'docx',
    'ESPECIFICAÇÃO TÉCNICA - PORTAL DO CLIENTE E AUTOATENDIMENTO WEB

1. VISÃO GERAL
Portal responsivo destinado ao autoatendimento de clientes ativos, fornecendo histórico de compras, emissão de segunda via de boletos, atualização cadastral e abertura de chamados técnicos (SAC).

2. REQUISITOS FUNCIONAIS
RF001 - Login Multi-fator (MFA): Usuários cadastrados devem autenticar com e-mail/senha e token de 6 dígitos enviado por SMS ou e-mail cadastrado.
RF002 - Emissão de 2ª Via de Boletos: O portal deve gerar PDF do boleto bancário atualizado com novo cálculo de juros/multa se vencido em até 30 dias.
RF003 - Abertura de Chamados SAC: O cliente poderá abrir chamados anexando até 3 fotos/documentos nos formatos PNG, JPG ou PDF (máx. 5MB cada).
RF004 - Notificações de Status: Mudanças no status de pedidos e chamados devem gerar alertas no painel do usuário e push notifications.
RF005 - Troca de Senha Segura: A troca de senha deve exigir senha atual, mínimo de 10 caracteres, letras maiúsculas, minúsculas, números e caracteres especiais.

3. REQUISITOS NÃO FUNCIONAIS
RNF001 - Responsividade: Interface adaptável para resoluções mobile (a partir de 360px) e desktop (até 4K).
RNF002 - Acessibilidade: O portal deve seguir as diretrizes WCAG 2.1 nível AA, incluindo suporte a leitores de tela e contraste elevado.
RNF003 - Auditoria: Todas as ações de alteração de dados cadastrais sensíveis devem registrar log de auditoria com IP, data/hora e identificador da sessão.',
    'uploads/portal_cliente_v2.docx',
    1,
    2,
    'analyzed',
    '2026-09-15 14:30:00'
);

-- Documento 3: App Mobile de Entregas
INSERT OR IGNORE INTO documents (id, name, type, content, file_path, uploaded_by, version, status, created_at)
VALUES (
    3,
    'App Mobile de Entregas - Módulo de Rastreamento e Notificações v1.0',
    'pdf',
    'MANUAL DE REQUISITOS - APLICATIVO MOBILE DE ENTREGADORES E LOGÍSTICA

1. OBJETIVO
Aplicativo móvel Android/iOS para motoristas e entregadores parceiros com telemetria GPS em tempo real, confirmação de entrega via comprovante digital e funcionamento offline.

2. REQUISITOS FUNCIONAIS
RF001 - Rastreamento por Telemetria GPS: Envio periódico das coordenadas de latitude e longitude do entregador a cada 15 segundos durante rota ativa.
RF002 - Modo Offline: O aplicativo deve permitir registrar entregas, assinaturas e fotos mesmo sem conexão de internet, sincronizando assim que a rede for restabelecida.
RF003 - Comprovante Digital de Entrega: Captura obrigatória da assinatura na tela ou foto nítida do documento com o recebedor.
RF004 - Roteirização Inteligente: Integração com API de mapas para sugerir a rota mais rápida com menor custo de pedágio.
RF005 - Botão de Pânico / Alerta de Sinistro: Em situações de roubo ou acidente, botão físico/virtual aciona alerta silencioso para a central de monitoramento com localização exata.

3. REQUISITOS NÃO FUNCIONAIS
RNF001 - Consumo de Bateria: O app não deve consumir mais que 12% da bateria por hora de utilização contínua com GPS ativo.
RNF002 - Resiliência de Sincronização: Nenhuma evidência de entrega pode ser perdida em caso de reinicialização inesperada do sistema operacional.',
    'uploads/app_mobile_entregas.pdf',
    1,
    1,
    'analyzed',
    '2026-09-22 09:00:00'
);

-- Análise 1: Documento 1 (Sistema de Gestão de Pedidos)
INSERT OR IGNORE INTO analyses (id, document_id, type, result, prompt_used, ai_time_ms, manual_time_estimate_ms, provider, created_at)
VALUES (
    1,
    1,
    'full',
    '{"summary":"O documento especifica o fluxo central de pedidos de e-commerce, abordando validação de estoque, pagamento, antifraude e regras de cancelamento. Apresenta boa estrutura, com foco em resiliência e integridade de dados.","requirements":[{"code":"RF-PED-001","description":"Autenticação corporativa via OAuth2/OpenID com controle RBAC para operadores de faturamento","type":"Funcional","priority":"Alta"},{"code":"RF-PED-002","description":"Captura assíncrona de pedidos via Webhook HTTPS ou RabbitMQ com resposta sob 500ms","type":"Funcional","priority":"Alta"},{"code":"RF-PED-003","description":"Reserva de estoque em tempo real nas filiais mais próximas do destinatário","type":"Funcional","priority":"Crítica"},{"code":"RF-PED-004","description":"Cálculo automatizado de frete e prazos em dias úteis com suporte a múltiplas transportadoras","type":"Funcional","priority":"Média"},{"code":"RF-PED-005","description":"Análise de risco antifraude com bloqueio automático para pontuações superiores a 75","type":"Funcional","priority":"Alta"},{"code":"RF-PED-006","description":"Cancelamento automático de pedidos em processamento e acionamento de logística reversa para despachados","type":"Funcional","priority":"Média"}],"nonFunctionalRequirements":[{"code":"RNF-PED-001","description":"Tempo de resposta p95 de checkout inferior a 2 segundos","category":"Performance","priority":"Crítica"},{"code":"RNF-PED-002","description":"Mascaramento de dados confidenciais de cartão e conformidade total com a LGPD via TLS 1.3","category":"Segurança","priority":"Alta"},{"code":"RNF-PED-003","description":"Disponibilidade mínima de 99.9% durante picos sazonais (Black Friday)","category":"Disponibilidade","priority":"Alta"}],"businessRules":[{"code":"RN-PED-001","description":"Cupom de primeira compra intransferível e vinculado estritamente ao CPF sem histórico faturado"},{"code":"RN-PED-002","description":"Prazo legal de arrependimento e cancelamento isento de 7 dias após o recebimento comprovado"}],"acceptanceCriteria":[{"code":"CA-001","requirement_code":"RF-PED-003","description":"Ao submeter pedido, o estoque reservado deve ser deduzido imediatamente e liberado caso o pagamento expire em 24h"},{"code":"CA-002","requirement_code":"RF-PED-005","description":"Pedidos com divergência de CEP superior a 500km entre titular e entrega devem gerar flag de revisão manual"}],"risks":[{"id":"RSK-001","description":"Condições de corrida (race conditions) durante reservas simultâneas de estoque do último item disponível","severity":"Alta","mitigation":"Implementar locks distribuídos via Redis Redlock ou transações com isolamento SERIALIZABLE"},{"id":"RSK-002","description":"Latência na resposta do gateway antifraude bloqueando conclusão do pedido","severity":"Média","mitigation":"Configurar circuit breaker com fallback assíncrono para fila de contingência"}],"ambiguities":[{"id":"AMB-001","description":"Não define o tempo máximo de expiração da reserva de estoque enquanto o cliente aguarda o Pix","location":"Seção 2 - RF003","suggestion":"Especificar timeout padrão de 15 a 30 minutos para expiração automática da reserva"}]}',
    'Analise completa dos requisitos funcionais, não-funcionais, regras de negócio, critérios de aceite, riscos e ambigüidades.',
    1650,
    10800000,
    'mock',
    '2026-09-10 10:16:30'
);

-- Análise 2: Documento 2 (Portal do Cliente)
INSERT OR IGNORE INTO analyses (id, document_id, type, result, prompt_used, ai_time_ms, manual_time_estimate_ms, provider, created_at)
VALUES (
    2,
    2,
    'full',
    '{"summary":"Especificação voltada para autosserviço com alta exigência de conformidade de segurança (MFA) e acessibilidade WCAG.","requirements":[{"code":"RF-POR-001","description":"Autenticação em duas etapas com código temporário via SMS/E-mail de 6 dígitos","type":"Funcional","priority":"Alta"},{"code":"RF-POR-002","description":"Geração e download de 2ª via de boleto bancário recalculando juros até 30 dias","type":"Funcional","priority":"Média"},{"code":"RF-POR-003","description":"Upload e validação de até 3 arquivos anexos por chamado SAC (PNG, JPG, PDF até 5MB)","type":"Funcional","priority":"Média"},{"code":"RF-POR-004","description":"Notificações em tempo real na plataforma e envio de push notification sobre atualizações","type":"Funcional","priority":"Baixa"}],"nonFunctionalRequirements":[{"code":"RNF-POR-001","description":"Interface adaptativa e fluida para resoluções mobile a partir de 360px","category":"Usabilidade","priority":"Alta"},{"code":"RNF-POR-002","description":"Conformidade estrita com WCAG 2.1 nível AA para inclusão digital","category":"Acessibilidade","priority":"Alta"}],"businessRules":[{"code":"RN-POR-001","description":"Boletos vencidos há mais de 30 dias não podem ser recalculados via portal, exigindo contato com cobrança"}],"acceptanceCriteria":[{"code":"CA-POR-001","requirement_code":"RF-POR-001","description":"Código MFA expira rigorosamente em 5 minutos após emissão"}],"risks":[{"id":"RSK-POR-001","description":"Upload de arquivos maliciosos através da funcionalidade de anexos do SAC","severity":"Alta","mitigation":"Escanear arquivos em sandbox antivírus e validar Magic Numbers no backend"}],"ambiguities":[{"id":"AMB-POR-001","description":"Não especifica comportamento quando a operadora de telefonia falha na entrega do SMS","location":"Seção 2 - RF001","suggestion":"Disponibilizar botão de reenvio por e-mail ou chamada de voz após 60 segundos"}]}',
    'Analise estrutural de segurança e usabilidade do portal do cliente.',
    1420,
    9000000,
    'mock',
    '2026-09-15 14:31:40'
);

-- Requisitos do Documento 1
INSERT OR IGNORE INTO requirements (id, document_id, analysis_id, code, description, type, priority, status)
VALUES
(1, 1, 1, 'RF-PED-001', 'Autenticação corporativa via OAuth2/OpenID com controle RBAC para operadores de faturamento', 'Funcional', 'Alta', 'approved'),
(2, 1, 1, 'RF-PED-002', 'Captura assíncrona de pedidos via Webhook HTTPS ou RabbitMQ com resposta sob 500ms', 'Funcional', 'Alta', 'approved'),
(3, 1, 1, 'RF-PED-003', 'Reserva de estoque em tempo real nas filiais mais próximas do destinatário', 'Funcional', 'Crítica', 'approved'),
(4, 1, 1, 'RF-PED-004', 'Cálculo automatizado de frete e prazos em dias úteis com suporte a múltiplas transportadoras', 'Funcional', 'Média', 'approved'),
(5, 1, 1, 'RF-PED-005', 'Análise de risco antifraude com bloqueio automático para pontuações superiores a 75', 'Funcional', 'Alta', 'approved'),
(6, 1, 1, 'RF-PED-006', 'Cancelamento automático de pedidos em processamento e acionamento de logística reversa', 'Funcional', 'Média', 'identified'),
(7, 1, 1, 'RNF-PED-001', 'Tempo de resposta p95 de checkout inferior a 2 segundos', 'Não-Funcional', 'Crítica', 'approved'),
(8, 1, 1, 'RNF-PED-002', 'Mascaramento de dados de cartão de crédito e conformidade com LGPD', 'Não-Funcional', 'Alta', 'approved');

-- Requisitos do Documento 2
INSERT OR IGNORE INTO requirements (id, document_id, analysis_id, code, description, type, priority, status)
VALUES
(9, 2, 2, 'RF-POR-001', 'Autenticação em duas etapas com código temporário via SMS/E-mail de 6 dígitos', 'Funcional', 'Alta', 'approved'),
(10, 2, 2, 'RF-POR-002', 'Geração e download de 2ª via de boleto bancário recalculando juros até 30 dias', 'Funcional', 'Média', 'approved'),
(11, 2, 2, 'RF-POR-003', 'Upload e validação de até 3 arquivos anexos por chamado SAC (PNG, JPG, PDF até 5MB)', 'Funcional', 'Média', 'approved'),
(12, 2, 2, 'RNF-POR-002', 'Conformidade estrita com WCAG 2.1 nível AA para inclusão digital', 'Não-Funcional', 'Alta', 'approved');

-- Casos de Teste para Documento 1
INSERT OR IGNORE INTO test_cases (id, requirement_id, document_id, tc_code, scenario, preconditions, steps, expected_result, priority, test_type, status)
VALUES
(1, 3, 1, 'TC-EST-001', 'Validar reserva imediata de item com estoque unitário concorrente', 'Produto cadastrado com saldo = 1 unidade na filial SP-01', '["1. Fazer login simultâneo com Usuário A e Usuário B","2. Ambos adicionam o mesmo produto ao carrinho","3. Ambos clicam em Concluir Pedido no mesmo instante"]', 'Apenas uma transação deve ser confirmada com sucesso (HTTP 200). A outra deve receber aviso de estoque esgotado (HTTP 409) sem inconsistência no banco.', 'Crítica', 'Funcional', 'approved'),
(2, 5, 1, 'TC-FRA-001', 'Bloquear pedido de alto valor com score de risco superior a 75', 'Gateway antifraude configurado em ambiente de homologação', '["1. Iniciar checkout com pedido no valor de R$ 3.500,00","2. Informar endereço de entrega diferente da cobrança (estados distintos)","3. Simular resposta antifraude com score 82"]', 'Pedido é retido no status EM_ANALISE_MANUAL, notificação é enviada à mesa de risco e nenhum débito definitivo é lançado.', 'Alta', 'Segurança', 'approved'),
(3, 4, 1, 'TC-FRE-001', 'Calcular frete com CEP de destino inexistente ou inválido', 'API de transportadora ativa', '["1. Adicionar produto ao carrinho","2. Inserir CEP 00000-000 no simulador de frete","3. Submeter formulário"]', 'Mensagem de erro amigável informando CEP inválido; o botão de avançar para pagamento deve permanecer desabilitado.', 'Média', 'Regressão', 'approved'),
(4, 7, 1, 'TC-PERF-001', 'Validar latência p95 de checkout sob carga de 500 requisições simultâneas', 'Ambiente de teste de performance provisionado com JMeter/k6', '["1. Iniciar teste de estresse simulando 500 usuários simultâneos","2. Executar chamadas do endpoint POST /api/checkout por 10 minutos","3. Coletar métricas do APM"]', 'O tempo de resposta do percentil 95 deve permanecer inferior a 2.000 milissegundos sem ocorrência de erro 5xx.', 'Crítica', 'Performance', 'approved');

-- Casos de Teste para Documento 2
INSERT OR IGNORE INTO test_cases (id, requirement_id, document_id, tc_code, scenario, preconditions, steps, expected_result, priority, test_type, status)
VALUES
(5, 9, 2, 'TC-MFA-001', 'Autenticação bem-sucedida com token MFA válido no tempo regulamentar', 'Usuário com MFA ativo e telefone verificado', '["1. Preencher e-mail e senha corretos na tela de login","2. Receber SMS com código de 6 dígitos","3. Inserir código em até 2 minutos e clicar em Validar"]', 'Sessão é autenticada com sucesso, token JWT é emitido e usuário é redirecionado para a home do portal.', 'Alta', 'Segurança', 'approved'),
(6, 11, 2, 'TC-SAC-001', 'Barrar tentativa de upload de arquivo executável malicioso (.exe disfarçado)', 'Tela de abertura de chamado aberta', '["1. Acessar formulário de chamado","2. Tentar anexar arquivo executável payload.exe renomeado para comprovante.pdf","3. Clicar em Enviar"]', 'Sistema detecta inconsistência no MIME-type/Magic Number, rejeita o arquivo e exibe mensagem de formato não autorizado.', 'Alta', 'Segurança', 'approved');

-- Matriz de Rastreabilidade
INSERT OR IGNORE INTO traceability (id, requirement_id, test_case_id, acceptance_criteria, status)
VALUES
(1, 3, 1, 'O estoque reservado deve ser deduzido imediatamente e não permitir overbooking', 'approved'),
(2, 5, 2, 'Transações com score superior a 75 devem obrigatoriamente ser bloqueadas', 'approved'),
(3, 4, 3, 'O cálculo de frete deve tratar entradas inválidas graciosamente', 'approved'),
(4, 7, 4, 'O tempo de resposta do checkout sob carga não deve ultrapassar 2 segundos no p95', 'approved'),
(5, 9, 5, 'O login com duplo fator deve rejeitar tokens expirados ou incorretos', 'approved'),
(6, 11, 6, 'Arquivos anexos devem ser validados quanto a tipo e integridade de conteúdo', 'approved');

-- Evidências de Produtividade (Histórico para Dashboard e ROI)
INSERT OR IGNORE INTO evidence (id, analysis_id, document_id, analysis_date, document_name, prompt_used, result_summary, manual_time_min, ai_time_min, productivity_gain_pct, created_at)
VALUES
(1, 1, 1, '2026-09-10 10:16:30', 'Sistema de Gestão de Pedidos - Especificação Funcional v1.2', 'Análise completa de requisitos funcionais e não-funcionais', 'Extraídos 8 requisitos, 2 regras de negócio, 2 riscos críticos e 4 casos de teste estruturados.', 180.0, 1.8, 99.0, '2026-09-10 10:16:30'),
(2, 2, 2, '2026-09-15 14:31:40', 'Portal do Cliente - Requisitos de Autenticação e Autoatendimento v2.0', 'Extração de matriz de segurança e cenários de acessibilidade', 'Mapeados 4 requisitos de segurança, validação MFA e cenários de testes de penetração.', 150.0, 1.5, 99.0, '2026-09-15 14:31:40'),
(3, NULL, 3, '2026-09-22 09:12:00', 'App Mobile de Entregas - Módulo de Rastreamento e Notificações v1.0', 'Análise de resiliência offline e telemetria', 'Extraídos 5 requisitos móveis, casos de borda sem conectividade e consumo de bateria.', 210.0, 2.2, 98.9, '2026-09-22 09:12:00'),
(4, NULL, 1, '2026-10-02 11:20:00', 'Sistema de Gestão de Pedidos - Especificação Funcional v1.2', 'Geração de Casos de Teste de Performance e Carga', 'Gerados 6 cenários automatizados para execução no pipeline de CI/CD.', 120.0, 1.2, 99.0, '2026-10-02 11:20:00'),
(5, NULL, 2, '2026-10-14 16:45:00', 'Portal do Cliente - Requisitos de Autenticação e Autoatendimento v2.0', 'Matriz de Rastreabilidade e Conformidade WCAG', 'Matriz de cobertura 100% preenchida com critérios de aceitação e links de testes.', 90.0, 1.0, 98.8, '2026-10-14 16:45:00');
