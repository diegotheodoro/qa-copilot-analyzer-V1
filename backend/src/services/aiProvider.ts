import { MockAIProvider } from './mockAI';
import { OpenAIProvider } from './openaiProvider';
import { AzureOpenAIProvider } from './azureProvider';

export interface AnalysisResult {
  summary?: string;
  requirements?: Array<{
    code: string;
    description: string;
    type: string;
    priority: string;
  }>;
  nonFunctionalRequirements?: Array<{
    code: string;
    description: string;
    category: string;
    priority: string;
  }>;
  businessRules?: Array<{
    code: string;
    description: string;
  }>;
  acceptanceCriteria?: Array<{
    code: string;
    description: string;
    requirement_code: string;
  }>;
  risks?: Array<{
    id: string;
    description: string;
    severity: string;
    mitigation: string;
  }>;
  ambiguities?: Array<{
    id: string;
    description: string;
    location: string;
    suggestion: string;
  }>;
}

export interface TestCaseGeneration {
  testCases: Array<{
    tc_code: string;
    scenario: string;
    preconditions: string;
    steps: string[];
    expected_result: string;
    priority: string;
    test_type: string;
  }>;
}

export interface ComparisonResult {
  additions: Array<{
    content: string;
    section: string;
  }>;
  modifications: Array<{
    before: string;
    after: string;
    section: string;
  }>;
  removals: Array<{
    content: string;
    section: string;
  }>;
  testImpact: Array<{
    test_case: string;
    impact: string;
    action: string;
  }>;
}

export interface AIProvider {
  analyzeDocument(
    content: string,
    type: 'full' | 'summary' | 'requirements' | 'risks' | 'ambiguities' | 'business_rules' | 'acceptance_criteria'
  ): Promise<AnalysisResult>;
  generateTestCases(
    requirements: Array<{ code: string; description: string; type: string }>
  ): Promise<TestCaseGeneration>;
  compareDocuments(doc1: string, doc2: string): Promise<ComparisonResult>;
}

/**
 * Factory para criação do provedor de IA configurado no ambiente
 * @param providerType Tipo do provedor ('mock' | 'openai' | 'azure')
 */
export function createAIProvider(providerType?: string): AIProvider {
  const chosenProvider = (
    providerType ||
    process.env.AI_PROVIDER ||
    'mock'
  ).toLowerCase();

  switch (chosenProvider) {
    case 'openai':
      return new OpenAIProvider();
    case 'azure':
    case 'azure-openai':
      return new AzureOpenAIProvider();
    case 'mock':
    default:
      return new MockAIProvider();
  }
}
