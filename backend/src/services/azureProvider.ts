import { AzureOpenAI } from 'openai';
import type { AIProvider, AnalysisResult, TestCaseGeneration, ComparisonResult } from './aiProvider';

export class AzureOpenAIProvider implements AIProvider {
  private client: AzureOpenAI | null = null;
  private deployment: string;

  constructor() {
    const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
    const apiKey = process.env.AZURE_OPENAI_API_KEY;
    this.deployment = process.env.AZURE_OPENAI_DEPLOYMENT || 'gpt-4o';
    const apiVersion = process.env.AZURE_OPENAI_API_VERSION || '2024-06-01';

    if (endpoint && apiKey) {
      this.client = new AzureOpenAI({
        endpoint,
        apiKey,
        apiVersion,
        deployment: this.deployment,
      });
    } else {
      console.warn('Configurações do Azure OpenAI não preenchidas (AZURE_OPENAI_ENDPOINT ou AZURE_OPENAI_API_KEY ausentes).');
    }
  }

  private ensureClient(): AzureOpenAI {
    if (!this.client) {
      const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
      const apiKey = process.env.AZURE_OPENAI_API_KEY;
      const apiVersion = process.env.AZURE_OPENAI_API_VERSION || '2024-06-01';
      this.deployment = process.env.AZURE_OPENAI_DEPLOYMENT || 'gpt-4o';

      if (!endpoint || !apiKey) {
        throw new Error('As variáveis de ambiente AZURE_OPENAI_ENDPOINT e AZURE_OPENAI_API_KEY são obrigatórias para o AzureOpenAIProvider.');
      }

      this.client = new AzureOpenAI({
        endpoint,
        apiKey,
        apiVersion,
        deployment: this.deployment,
      });
    }
    return this.client;
  }

  async analyzeDocument(
    content: string,
    type: 'full' | 'summary' | 'requirements' | 'risks' | 'ambiguities' | 'business_rules' | 'acceptance_criteria'
  ): Promise<AnalysisResult> {
    const client = this.ensureClient();

    const systemPrompt = `Você é um Engenheiro Sênior de Qualidade e Arquitetura de Testes atuando no Azure OpenAI.
Analise a especificação técnica fornecida e gere uma análise estruturada para o tipo: "${type}".
O retorno deve ser ESTRITAMENTE um objeto JSON válido, redigido em Português do Brasil.

Estrutura JSON:
{
  "summary": "Resumo detalhado com foco em testabilidade",
  "requirements": [
    {"code": "RF-001", "description": "Texto do requisito", "type": "Funcional", "priority": "Alta|Média|Baixa|Crítica"}
  ],
  "nonFunctionalRequirements": [
    {"code": "RNF-001", "description": "Texto do requisito mensurável", "category": "Desempenho|Segurança|Confiabilidade|Usabilidade", "priority": "Alta|Média|Baixa|Crítica"}
  ],
  "businessRules": [
    {"code": "RN-001", "description": "Regra mandatória de negócio"}
  ],
  "acceptanceCriteria": [
    {"code": "CA-001", "requirement_code": "RF-001", "description": "Critério de aceite BDD"}
  ],
  "risks": [
    {"id": "RSK-001", "description": "Risco de QA identificado", "severity": "Alta|Média|Baixa|Crítica", "mitigation": "Mitigação recomendada"}
  ],
  "ambiguities": [
    {"id": "AMB-001", "description": "Lacuna ou ambigüidade", "location": "Local", "suggestion": "Sugestão de melhoria"}
  ]
}`;

    try {
      const completion = await client.chat.completions.create({
        model: this.deployment,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `CONTEÚDO DO DOCUMENTO:\n\n${content}` },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.2,
      });

      const responseText = completion.choices[0]?.message?.content || '{}';
      return JSON.parse(responseText);
    } catch (error: any) {
      console.error('Erro na chamada Azure OpenAI (analyzeDocument):', error);
      throw new Error(`Falha no processamento com Azure OpenAI: ${error?.message || 'Erro desconhecido'}`);
    }
  }

  async generateTestCases(
    requirements: Array<{ code: string; description: string; type: string }>
  ): Promise<TestCaseGeneration> {
    const client = this.ensureClient();

    const systemPrompt = `Você é um Especialista em Automação de Testes e Estratégia de Qualidade de Software.
Com base na lista de requisitos fornecida, gere casos de teste completos e padronizados.
Retorne ESTRITAMENTE JSON:
{
  "testCases": [
    {
      "tc_code": "TC-001",
      "scenario": "Cenário de teste claro",
      "preconditions": "Pré-requisitos",
      "steps": ["Passo 1", "Passo 2"],
      "expected_result": "Resultado esperado",
      "priority": "Crítica|Alta|Média|Baixa",
      "test_type": "Funcional|Regressão|Segurança|Performance|Usabilidade"
    }
  ]
}
Idioma: Português do Brasil.`;

    try {
      const completion = await client.chat.completions.create({
        model: this.deployment,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `REQUISITOS:\n\n${JSON.stringify(requirements, null, 2)}` },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.3,
      });

      const responseText = completion.choices[0]?.message?.content || '{"testCases":[]}';
      return JSON.parse(responseText);
    } catch (error: any) {
      console.error('Erro na chamada Azure OpenAI (generateTestCases):', error);
      throw new Error(`Falha na geração de testes com Azure OpenAI: ${error?.message || 'Erro desconhecido'}`);
    }
  }

  async compareDocuments(doc1: string, doc2: string): Promise<ComparisonResult> {
    const client = this.ensureClient();

    const systemPrompt = `Você é um Analista de Impacto de Requisitos de Software.
Compare as duas versões do documento abaixo e identifique adições, modificações, remoções e o impacto em testes de QA.
Retorne ESTRITAMENTE JSON:
{
  "additions": [{"section": "Nome da seção", "content": "Descrição"}],
  "modifications": [{"section": "Nome da seção", "before": "Antes", "after": "Depois"}],
  "removals": [{"section": "Nome da seção", "content": "Descrição"}],
  "testImpact": [{"test_case": "Caso ou grupo de teste", "impact": "Impacto", "action": "Ação de QA recomendada"}]
}
Idioma: Português do Brasil.`;

    try {
      const completion = await client.chat.completions.create({
        model: this.deployment,
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: `--- VERSÃO 1 ---\n${doc1}\n\n--- VERSÃO 2 ---\n${doc2}`,
          },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.2,
      });

      const responseText = completion.choices[0]?.message?.content || '{}';
      return JSON.parse(responseText);
    } catch (error: any) {
      console.error('Erro na chamada Azure OpenAI (compareDocuments):', error);
      throw new Error(`Falha na comparação de documentos com Azure OpenAI: ${error?.message || 'Erro desconhecido'}`);
    }
  }
}
