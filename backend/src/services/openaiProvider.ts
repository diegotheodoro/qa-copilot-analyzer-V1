import OpenAI from 'openai';
import type { AIProvider, AnalysisResult, TestCaseGeneration, ComparisonResult } from './aiProvider';

export class OpenAIProvider implements AIProvider {
  private client: OpenAI | null = null;
  private model: string;

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    this.model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

    if (apiKey) {
      this.client = new OpenAI({
        apiKey,
      });
    } else {
      console.warn('OPENAI_API_KEY não configurada. Chamadas ao OpenAIProvider falharão se não fornecidas.');
    }
  }

  private ensureClient(): OpenAI {
    if (!this.client) {
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) {
        throw new Error('A variável de ambiente OPENAI_API_KEY não foi configurada no servidor.');
      }
      this.client = new OpenAI({ apiKey });
    }
    return this.client;
  }

  async analyzeDocument(
    content: string,
    type: 'full' | 'summary' | 'requirements' | 'risks' | 'ambiguities' | 'business_rules' | 'acceptance_criteria'
  ): Promise<AnalysisResult> {
    const client = this.ensureClient();

    const systemPrompt = `Você é um Analista Sênior de Qualidade de Software (QA Lead) e Engenheiro de Requisitos com foco em testes ágeis, BDD e conformidade.
Analise detalhadamente o documento de especificação fornecido e responda ESTRITAMENTE em formato JSON com base no tipo de análise solicitado: "${type}".
Todo o conteúdo DEVE ser escrito em Português do Brasil de alto nível técnico.

Estrutura JSON esperada:
{
  "summary": "Resumo executivo do sistema sob a ótica de QA (1 a 3 parágrafos claros)",
  "requirements": [
    {"code": "RF-001", "description": "Descrição clara e testável", "type": "Funcional", "priority": "Alta|Média|Baixa|Crítica"}
  ],
  "nonFunctionalRequirements": [
    {"code": "RNF-001", "description": "Requisito mensurável", "category": "Desempenho|Segurança|Confiabilidade|Usabilidade", "priority": "Alta|Média|Baixa|Crítica"}
  ],
  "businessRules": [
    {"code": "RN-001", "description": "Regra estrita que orienta o comportamento do sistema"}
  ],
  "acceptanceCriteria": [
    {"code": "CA-001", "requirement_code": "RF-001", "description": "Critério de aceite no padrão BDD Dado/Quando/Então"}
  ],
  "risks": [
    {"id": "RSK-001", "description": "Risco de produto, arquitetura ou teste", "severity": "Alta|Média|Baixa|Crítica", "mitigation": "Ação concreta preventiva para QA"}
  ],
  "ambiguities": [
    {"id": "AMB-001", "description": "Lacuna ou termo vago", "location": "Seção do documento", "suggestion": "Como clarificar o requisito"}
  ]
}

Se o tipo for restrito (ex: apenas 'requirements' ou 'risks'), preencha os campos relevantes e mantenha os outros vazios ou omitidos. Não inclua markdown fora do JSON.`;

    try {
      const completion = await client.chat.completions.create({
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `DOCUMENTO DE REQUISITOS:\n\n${content}` },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.2,
      });

      const responseText = completion.choices[0]?.message?.content || '{}';
      const parsed: AnalysisResult = JSON.parse(responseText);
      return parsed;
    } catch (error: any) {
      console.error('Erro na chamada da OpenAI para análise de documento:', error);
      throw new Error(`Falha na análise via OpenAI: ${error?.message || 'Erro desconhecido'}`);
    }
  }

  async generateTestCases(
    requirements: Array<{ code: string; description: string; type: string }>
  ): Promise<TestCaseGeneration> {
    const client = this.ensureClient();

    const systemPrompt = `Você é um Especialista em Automação e Engenharia de Testes de Software.
Com base na lista de requisitos fornecida, gere casos de teste completos, rigorosos e prontos para execução manual ou automatizada.
Retorne ESTRITAMENTE um objeto JSON no seguinte formato:
{
  "testCases": [
    {
      "tc_code": "TC-001",
      "scenario": "Descrição do objetivo do teste (cenários positivos, negativos ou de borda)",
      "preconditions": "Pré-requisitos necessários para execução",
      "steps": ["Passo 1", "Passo 2", "Passo 3"],
      "expected_result": "Resultado esperado verificável",
      "priority": "Crítica|Alta|Média|Baixa",
      "test_type": "Funcional|Regressão|Segurança|Performance|Usabilidade"
    }
  ]
}
Todo o texto deve estar em Português do Brasil.`;

    try {
      const completion = await client.chat.completions.create({
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `REQUISITOS PARA GERAÇÃO DE TESTES:\n\n${JSON.stringify(requirements, null, 2)}` },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.3,
      });

      const responseText = completion.choices[0]?.message?.content || '{"testCases":[]}';
      const parsed: TestCaseGeneration = JSON.parse(responseText);
      return parsed;
    } catch (error: any) {
      console.error('Erro na chamada da OpenAI para geração de casos de teste:', error);
      throw new Error(`Falha na geração de testes via OpenAI: ${error?.message || 'Erro desconhecido'}`);
    }
  }

  async compareDocuments(doc1: string, doc2: string): Promise<ComparisonResult> {
    const client = this.ensureClient();

    const systemPrompt = `Você é um Especialista em Análise de Impacto de Requisitos e Regressão de Testes.
Compare as duas versões do documento abaixo (Versão 1 e Versão 2) e determine:
1. O que foi adicionado (additions)
2. O que foi alterado/modificado (modifications com before e after)
3. O que foi removido (removals)
4. O impacto direto na suíte de testes de QA (testImpact)

Retorne ESTRITAMENTE um JSON no seguinte formato em Português do Brasil:
{
  "additions": [{"section": "Nome da seção", "content": "Descrição da adição"}],
  "modifications": [{"section": "Nome da seção", "before": "Texto anterior", "after": "Novo texto"}],
  "removals": [{"section": "Nome da seção", "content": "Descrição do que foi removido"}],
  "testImpact": [{"test_case": "Nome ou tipo do teste afetado", "impact": "Nível de impacto", "action": "Ação recomendada para a equipe de QA"}]
}`;

    try {
      const completion = await client.chat.completions.create({
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: `--- DOCUMENTO VERSÃO 1 ---\n${doc1}\n\n--- DOCUMENTO VERSÃO 2 ---\n${doc2}`,
          },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.2,
      });

      const responseText = completion.choices[0]?.message?.content || '{}';
      const parsed: ComparisonResult = JSON.parse(responseText);
      return parsed;
    } catch (error: any) {
      console.error('Erro na chamada da OpenAI para comparação de documentos:', error);
      throw new Error(`Falha na comparação de documentos via OpenAI: ${error?.message || 'Erro desconhecido'}`);
    }
  }
}
