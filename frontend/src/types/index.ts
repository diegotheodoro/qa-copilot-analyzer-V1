export interface DocumentItem {
  id: string;
  name: string;
  originalName?: string;
  type: string;
  size: number;
  status: 'Pendente' | 'Processando' | 'Processado' | 'Erro';
  uploadedAt: string;
  description?: string;
  contentPreview?: string;
  requirementCount?: number;
  testCaseCount?: number;
}

export type AnalysisType =
  | 'full'
  | 'summary'
  | 'requirements'
  | 'business_rules'
  | 'acceptance_criteria'
  | 'risks'
  | 'ambiguities';

export interface RequirementItem {
  id: string;
  code: string;
  description: string;
  type: 'Funcional' | 'Não-Funcional' | 'Regra de Negócio' | 'Interface' | 'Integração';
  priority: 'Alta' | 'Média' | 'Baixa';
  acceptanceCriteria?: string[];
}

export interface BusinessRuleItem {
  id: string;
  code: string;
  title: string;
  description: string;
  impact: string;
}

export interface AcceptanceCriterionItem {
  id: string;
  requirementCode: string;
  scenario: string;
  given: string;
  when: string;
  then: string;
}

export interface RiskItem {
  id: string;
  title: string;
  description: string;
  severity: 'Alta' | 'Média' | 'Baixa';
  probability: 'Alta' | 'Média' | 'Baixa';
  mitigation: string;
}

export interface AmbiguityItem {
  id: string;
  location: string;
  excerpt: string;
  problem: string;
  suggestion: string;
}

export interface AnalysisResults {
  documentId: string;
  documentName: string;
  summary: string;
  analyzedAt: string;
  confidenceScore: number;
  requirements: RequirementItem[];
  businessRules: BusinessRuleItem[];
  acceptanceCriteria: AcceptanceCriterionItem[];
  risks: RiskItem[];
  ambiguities: AmbiguityItem[];
}

export interface TestCaseItem {
  id: string;
  tc_code: string;
  documentId?: string;
  documentName?: string;
  scenario: string;
  preconditions: string;
  steps: string[];
  expectedResult: string;
  priority: 'Alta' | 'Média' | 'Baixa';
  type: 'Funcional' | 'Regressão' | 'Integração' | 'Segurança' | 'Performance' | 'Usabilidade';
  status: 'Novo' | 'Aprovado' | 'Em Execução' | 'Concluído' | 'Depreciado';
  createdAt?: string;
  requirementCode?: string;
}

export interface ComparisonImpact {
  testCaseCode: string;
  scenario: string;
  impactType: 'Revisão Necessária' | 'Obsoleto' | 'Novo Caso Necessário' | 'Sem Impacto';
  recommendedAction: string;
}

export interface ComparisonResult {
  documentAId: string;
  documentAName: string;
  documentBId: string;
  documentBName: string;
  comparedAt: string;
  similarityScore: number;
  additions: string[];
  changes: Array<{
    item: string;
    before: string;
    after: string;
    impact: string;
  }>;
  removals: string[];
  testImpacts: ComparisonImpact[];
}

export interface TraceabilityItem {
  id: string;
  requirementCode: string;
  requirementDescription: string;
  acceptanceCriteria: string;
  testCaseCode: string;
  status: 'Mapeado' | 'Coberto' | 'Sem Cobertura' | 'Em Progresso';
  lastUpdated?: string;
}

export interface EvidenceItem {
  id: string;
  analysisDate: string;
  documentId?: string;
  documentName: string;
  promptUsed: string;
  resultSummary: string;
  manualTimeMinutes: number;
  aiTimeMinutes: number;
  productivityGainPercent: number;
  analystName?: string;
}

export interface ROIConfig {
  analystHourlyCost: number; // R$
  monthlyDocumentVolume: number;
  manualHoursPerDoc: number;
  aiHoursPerDoc: number;
}

export interface ROICalculation {
  hoursSaved: number;
  effortReductionPercent: number;
  automationPercent: number;
  financialSaved: number; // R$
  roiPercent: number;
  config: ROIConfig;
  monthlyComparison: Array<{
    month: string;
    manualHours: number;
    aiHours: number;
    savings: number;
  }>;
  effortDistribution: {
    manualHours: number;
    aiHours: number;
    savedHours: number;
  };
}

export interface ReportItem {
  id: string;
  title: string;
  format: 'PDF' | 'Excel' | 'Word';
  createdAt: string;
  documentName?: string;
  sectionsIncluded: string[];
  fileSize?: string;
  downloadUrl?: string;
}

export interface DashboardStats {
  documentsAnalyzed: number;
  documentsChangePercent: number;
  requirementsIdentified: number;
  requirementsChangePercent: number;
  testCasesGenerated: number;
  testCasesChangePercent: number;
  hoursSaved: number;
  hoursSavedChangePercent: number;
  documentsByMonth: Array<{
    month: string;
    quantidade: number;
  }>;
  testTypeDistribution: Array<{
    name: string;
    value: number;
    color: string;
  }>;
  productivityGainHistory: Array<{
    date: string;
    gain: number;
  }>;
  recentAnalyses: Array<{
    id: string;
    documentName: string;
    type: string;
    date: string;
    status: string;
    score: number;
  }>;
}
