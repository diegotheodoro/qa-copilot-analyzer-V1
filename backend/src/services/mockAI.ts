import type { AIProvider, AnalysisResult, TestCaseGeneration, ComparisonResult } from './aiProvider';

// Função utilitária para delay realista simulando tempo de inferência de LLM
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class MockAIProvider implements AIProvider {
  /**
   * Executa a análise inteligente do documento com base em palavras-chave e contexto
   */
  async analyzeDocument(
    content: string,
    type: 'full' | 'summary' | 'requirements' | 'risks' | 'ambiguities' | 'business_rules' | 'acceptance_criteria'
  ): Promise<AnalysisResult> {
    // Delay realista entre 900ms e 1800ms
    const delay = Math.floor(Math.random() * 900) + 900;
    await sleep(delay);

    const lower = (content || '').toLowerCase();
    const isPayment = lower.includes('pagamento') || lower.includes('cartão') || lower.includes('checkout') || lower.includes('pix');
    const isMobile = lower.includes('mobile') || lower.includes('app') || lower.includes('gps') || lower.includes('offline');
    const isAuth = lower.includes('login') || lower.includes('autentica') || lower.includes('mfa') || lower.includes('senha');
    const isDelivery = lower.includes('entrega') || lower.includes('rastreamento') || lower.includes('frete');

    // Contexto temático detectado
    const domain = isPayment
      ? 'Financeiro / Pagamentos e Checkout'
      : isMobile
      ? 'Mobile / Telemetria e Operações de Campo'
      : isAuth
      ? 'Segurança de Identidade e Autoatendimento'
      : isDelivery
      ? 'Logística e Gestão de Encomendas'
      : 'Gestão Empresarial e Integrações';

    // 1. Resumo Executivo
    const summary = `Análise QA Automatizada concluída com sucesso para o domínio de [${domain}]. O documento possui ${content.length} caracteres estruturados em seções normativas. Foram identificadas regras críticas de negócio, fluxos de exceção que exigem testes de regressão profundos e potenciais gargalos de concorrência ou segurança transacional. Recomenda-se cobertura preventiva com automação de testes de integração e validação de segurança no pipeline de CI/CD.`;

    // 2. Requisitos Funcionais
    const functionalRequirements = [
      {
        code: 'RF-COP-001',
        description: isPayment
          ? 'Processar autorização de pagamento com tokenização PCI-DSS e idempotência via header X-Idempotency-Key'
          : isMobile
          ? 'Sincronizar telemetria e coordenadas de GPS no modo offline e descarregar fila ao recuperar 4G/Wi-Fi'
          : 'Autenticar credenciais com suporte a Single Sign-On (SSO) e expiração automática de sessão inativa em 15 minutos',
        type: 'Funcional',
        priority: 'Crítica',
      },
      {
        code: 'RF-COP-002',
        description: isDelivery
          ? 'Calcular estimativa dinâmica de entrega com base no trânsito em tempo real e janelas de agendamento'
          : 'Registrar histórico completo de alterações de status e emitir eventos Kafka para os sistemas legados',
        type: 'Funcional',
        priority: 'Alta',
      },
      {
        code: 'RF-COP-003',
        description: 'Validar integridade de payload com esquema JSON Schema estrito, rejeitando campos desconhecidos com HTTP 422',
        type: 'Funcional',
        priority: 'Alta',
      },
      {
        code: 'RF-COP-004',
        description: 'Disponibilizar painel operacional com paginação cursor-based e busca textual com filtros combinados',
        type: 'Funcional',
        priority: 'Média',
      },
      {
        code: 'RF-COP-005',
        description: isPayment
          ? 'Realizar estorno automático em caso de timeout de integração superior a 3.500ms com o adquirente'
          : 'Gerar comprovante digital em formato PDF com assinatura criptográfica SHA-256 e QR Code de validação',
        type: 'Funcional',
        priority: 'Alta',
      },
      {
        code: 'RF-COP-006',
        description: 'Permitir parametrização de permissões RBAC diferenciando perfil Operador, Analista e Administrador',
        type: 'Funcional',
        priority: 'Média',
      },
      {
        code: 'RF-COP-007',
        description: 'Enviar notificações multicanal (E-mail transacional, SMS e Webhook corporativo) a cada mudança de estado',
        type: 'Funcional',
        priority: 'Média',
      },
      {
        code: 'RF-COP-008',
        description: 'Garantir retenção e arquivamento seguro de logs de auditoria por no mínimo 5 anos conforme exigência legal',
        type: 'Funcional',
        priority: 'Baixa',
      },
    ];

    // 3. Requisitos Não Funcionais
    const nonFunctionalRequirements = [
      {
        code: 'RNF-COP-001',
        description: 'Latência p99 inferior a 800ms para consultas e inferior a 1.500ms para mutações sob carga nominal',
        category: 'Desempenho',
        priority: 'Crítica',
      },
      {
        code: 'RNF-COP-002',
        description: 'Criptografia em repouso com algoritmo AES-256 e trânsito protegido exclusivamente via TLS 1.3 com HSTS',
        category: 'Segurança',
        priority: 'Crítica',
      },
      {
        code: 'RNF-COP-003',
        description: 'Disponibilidade de serviço SLA 99.95% com tolerância a falhas multi-zona (Multi-AZ) e failover em 30s',
        category: 'Confiabilidade',
        priority: 'Alta',
      },
      {
        code: 'RNF-COP-004',
        description: 'Aderência às diretrizes WCAG 2.1 nível AA nas interfaces web e tempo de inicialização mobile menor que 2s',
        category: 'Usabilidade',
        priority: 'Média',
      },
    ];

    // 4. Regras de Negócio
    const businessRules = [
      {
        code: 'RN-COP-001',
        description: 'Tentativas de acesso com senha incorreta consecutivas superiores a 5 bloqueiam a conta temporariamente por 30 minutos.',
      },
      {
        code: 'RN-COP-002',
        description: 'Cancelamentos ou estornos solicitados após 7 dias corridos exigem aprovação mandatória do comitê de supervisão.',
      },
      {
        code: 'RN-COP-003',
        description: 'Operações com valor superior a R$ 10.000,00 exigem obrigatoriamente validação de duplo fator (2FA) e assinatura de log.',
      },
      {
        code: 'RN-COP-004',
        description: 'Não é permitida a duplicidade de chaves primárias ou transacionais em um intervalo menor que 60 segundos (controle de debounce).',
      },
    ];

    // 5. Critérios de Aceitação
    const acceptanceCriteria = [
      {
        code: 'CA-COP-001',
        requirement_code: 'RF-COP-001',
        description: 'Dado um usuário autenticado, quando enviar transação com chave idempotente já processada, o sistema deve retornar o mesmo payload original sem reprocessar.',
      },
      {
        code: 'CA-COP-002',
        requirement_code: 'RF-COP-002',
        description: 'Dado o status atualizado para "Concluído", o evento assíncrono deve ser entregue no broker em menos de 200ms com garantia de entrega at-least-once.',
      },
      {
        code: 'CA-COP-003',
        requirement_code: 'RF-COP-005',
        description: 'Dado um timeout no gateway parceiro, o estorno deve reverter limites e saldo imediatamente, gerando código de rastreio de auditoria.',
      },
    ];

    // 6. Riscos de QA
    const risks = [
      {
        id: 'RSK-COP-001',
        description: 'Inconsistência de concorrência e condições de corrida (Race Condition) em acessos simultâneos de escrita ao mesmo recurso.',
        severity: 'Alta',
        mitigation: 'Implementar locks otimistas na base de dados com controle de versão @Version e testes de estresse com JMeter/k6.',
      },
      {
        id: 'RSK-COP-002',
        description: 'Vazamento inadvertido de dados pessoais protegidos pela LGPD (como CPF e e-mail) em logs de depuração de produção.',
        severity: 'Crítica',
        mitigation: 'Adicionar sanitizador automático com regex para mascaramento de PII no middleware de logs Winston/Morgan.',
      },
      {
        id: 'RSK-COP-003',
        description: 'Indisponibilidade ou degradação de APIs de terceiros gerando cascata de timeouts e esgotamento do pool de threads.',
        severity: 'Alta',
        mitigation: 'Aplicar padrão Circuit Breaker (Resilience4j / Opossum) com fallback amigável e fila de reprocessamento dead-letter.',
      },
      {
        id: 'RSK-COP-004',
        description: 'Falta de cobertura para cenários de perda abrupta de conexão durante o fluxo crítico.',
        severity: 'Média',
        mitigation: 'Automatizar testes de caos de rede (Chaos Engineering com Toxiproxy) simulando alta latência e desconexões forçadas.',
      },
    ];

    // 7. Ambigüidades e Lacunas
    const ambiguities = [
      {
        id: 'AMB-COP-001',
        description: 'O documento menciona "expiração rápida da sessão", mas não estipula o tempo exato em minutos ou se há renovação por refresh token.',
        location: 'Seção de Autenticação e Segurança',
        suggestion: 'Definir tempo de inatividade padrão de 15 minutos e tempo de vida do access token de 1 hora com refresh token rotativo.',
      },
      {
        id: 'AMB-COP-002',
        description: 'Não há detalhamento sobre o comportamento esperado caso a notificação push falhe devido a token inválido do dispositivo.',
        location: 'Seção de Comunicação e Mensageria',
        suggestion: 'Especificar política de expurgo de tokens de push inválidos após 3 tentativas com erro HTTP 410 (Gone).',
      },
      {
        id: 'AMB-COP-003',
        description: 'Não está explícito o formato dos arquivos aceitos nem o limite de tamanho individual e total para anexos.',
        location: 'Seção de Upload de Comprovantes',
        suggestion: 'Limitar arquivos aos formatos PDF, JPG e PNG com no máximo 5MB por anexo e validação de MIME type real.',
      },
    ];

    // Monta o retorno conforme o tipo solicitado
    const result: AnalysisResult = {};

    if (type === 'full' || type === 'summary') {
      result.summary = summary;
    }

    if (type === 'full' || type === 'requirements') {
      result.requirements = functionalRequirements;
      result.nonFunctionalRequirements = nonFunctionalRequirements;
    }

    if (type === 'full' || type === 'business_rules') {
      result.businessRules = businessRules;
    }

    if (type === 'full' || type === 'acceptance_criteria') {
      result.acceptanceCriteria = acceptanceCriteria;
    }

    if (type === 'full' || type === 'risks') {
      result.risks = risks;
    }

    if (type === 'full' || type === 'ambiguities') {
      result.ambiguities = ambiguities;
    }

    return result;
  }

  /**
   * Gera Casos de Teste realistas com base na lista de requisitos fornecida
   */
  async generateTestCases(
    requirements: Array<{ code: string; description: string; type: string }>
  ): Promise<TestCaseGeneration> {
    const delay = Math.floor(Math.random() * 800) + 1000;
    await sleep(delay);

    const testCases: TestCaseGeneration['testCases'] = [];

    const reqList = requirements.length > 0
      ? requirements
      : [
          { code: 'RF-GER-001', description: 'Validação de autenticação e controle de acesso', type: 'Funcional' },
          { code: 'RF-GER-002', description: 'Processamento de transação central do sistema', type: 'Funcional' },
          { code: 'RNF-GER-001', description: 'Tempo de resposta inferior a 2s e criptografia', type: 'Não-Funcional' },
        ];

    let counter = 1;

    for (const req of reqList) {
      const padIndex = String(counter).padStart(3, '0');
      // Caso de Teste Positivo (Caminho Feliz)
      testCases.push({
        tc_code: `TC-${req.code}-${padIndex}-POS`,
        scenario: `[Positivo] Validar execução com sucesso de: ${req.description}`,
        preconditions: 'Ambiente de homologação ativo, dados de massa válidos cadastrados e usuário autenticado.',
        steps: [
          `1. Acessar a interface ou endpoint associado a ${req.code}`,
          '2. Preencher os dados de entrada com parâmetros obrigatórios e válidos',
          '3. Submeter a operação clicando no botão Confirmar ou disparando POST',
          '4. Verificar resposta do sistema e persistência no banco de dados',
        ],
        expected_result: 'A operação deve ser concluída com sucesso (HTTP 200/201), exibindo feedback confirmatório e registrando log de auditoria.',
        priority: req.type === 'Não-Funcional' ? 'Crítica' : 'Alta',
        test_type: req.type === 'Não-Funcional' ? 'Performance' : 'Funcional',
      });
      counter++;

      // Caso de Teste Negativo (Tratamento de Exceção)
      const padNegIndex = String(counter).padStart(3, '0');
      testCases.push({
        tc_code: `TC-${req.code}-${padNegIndex}-NEG`,
        scenario: `[Negativo] Validar rejeição com parâmetros inválidos para: ${req.description}`,
        preconditions: 'Sessão válida, simulando falha de validação ou payload corrompido.',
        steps: [
          `1. Acessar a operação referente a ${req.code}`,
          '2. Omitir campo obrigatório ou inserir formato inadequado (ex: caracteres especiais)',
          '3. Tentar submeter o formulário ou requisição',
        ],
        expected_result: 'O sistema deve barrar a submissão no cliente e no servidor, retornando erro amigável (HTTP 400/422) sem crash do serviço.',
        priority: 'Alta',
        test_type: 'Segurança',
      });
      counter++;

      // Se for não funcional ou crítico, adiciona caso de teste de carga/segurança
      if (req.type === 'Não-Funcional' || counter % 3 === 0) {
        const padEdgeIndex = String(counter).padStart(3, '0');
        testCases.push({
          tc_code: `TC-${req.code}-${padEdgeIndex}-SEC`,
          scenario: `[Segurança/Resiliência] Testar limite de requisições e injeção de caracteres para ${req.code}`,
          preconditions: 'Ferramenta de teste de segurança (OWASP ZAP / Burp Suite) configurada.',
          steps: [
            '1. Interceptar a requisição HTTP destinada ao endpoint',
            '2. Inserir payloads comuns de SQL Injection (\' OR \'1\'=\'1) e Cross-Site Scripting (<script>)',
            '3. Enviar rajada de 100 requisições consecutivas em 2 segundos para testar rate limiting',
          ],
          expected_result: 'Entradas maliciosas devem ser sanitizadas ou rejeitadas com HTTP 400. O rate limit deve acionar HTTP 429 para requisições excedentes.',
          priority: 'Alta',
          test_type: 'Segurança',
        });
        counter++;
      }
    }

    return { testCases: testCases.slice(0, 10) };
  }

  /**
   * Compara duas versões de documentos e identifica impactos em QA
   */
  async compareDocuments(doc1: string, doc2: string): Promise<ComparisonResult> {
    const delay = Math.floor(Math.random() * 800) + 1200;
    await sleep(delay);

    return {
      additions: [
        {
          section: 'Autenticação e Segurança',
          content: 'Inclusão mandatória de suporte a biometria facial e WebAuthn/FIDO2 para logins administrativos.',
        },
        {
          section: 'Regras de Checkout',
          content: 'Adicionado suporte a pagamentos instantâneos via Pix Automático com recorrência mensal.',
        },
      ],
      modifications: [
        {
          section: 'Políticas de Cancelamento',
          before: 'Cancelamento permitido em até 24 horas após confirmação do pedido.',
          after: 'Cancelamento instantâneo liberado apenas se o status for "Aguardando Separação" (máximo 60 minutos).',
        },
        {
          section: 'SLA de Notificações',
          before: 'Envio de SMS com intervalo padrão de até 5 minutos.',
          after: 'Envio preferencial via WhatsApp Business API com fallback para SMS em caso de falha.',
        },
      ],
      removals: [
        {
          section: 'Métodos Legados',
          content: 'Removida compatibilidade com depósitos identificados e boletos de compensação manual.',
        },
      ],
      testImpact: [
        {
          test_case: 'TC-AUTH-001 (Fluxo de Autenticação)',
          impact: 'ALTO - Novos fatores de biometria exigem atualização da suíte de testes E2E e mocks de dispositivos.',
          action: 'Atualizar scripts Cypress/Playwright para simular credenciais virtuais FIDO2.',
        },
        {
          test_case: 'TC-PAY-003 (Validação de Cancelamento)',
          impact: 'CRÍTICO - Regra de janela de cancelamento reduzida de 24h para 60 minutos invalida asserções vigentes.',
          action: 'Refatorar cenários de teste automatizados e ajustar timeouts nos testes de regressão.',
        },
        {
          test_case: 'TC-LEGACY-002 (Depósitos Manuais)',
          impact: 'MÉDIO - Funcionalidade descontinuada.',
          action: 'Depreciar e arquivar os casos de teste antigos para não poluir o relatório de cobertura.',
        },
      ],
    };
  }
}
