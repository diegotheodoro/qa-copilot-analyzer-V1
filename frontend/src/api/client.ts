import axios, { AxiosError } from 'axios';
import {
  DocumentItem,
  AnalysisType,
  AnalysisResults,
  RequirementItem,
  TestCaseItem,
  ComparisonResult,
  TraceabilityItem,
  EvidenceItem,
  ROICalculation,
  ROIConfig,
  ReportItem,
  DashboardStats,
} from '../types';

export const apiClient = axios.create({
  baseURL: '/api',
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => config,
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const errorMsg =
      (error.response?.data as { message?: string })?.message ||
      error.message ||
      'Erro inesperado na comunicação com o servidor.';
    console.warn(`[API Client Error] ${error.config?.url}:`, errorMsg);
    return Promise.reject(error);
  }
);

const CHART_COLORS = ['#1565C0', '#2E7D32', '#ED6C02', '#9C27B0', '#00838F', '#D32F2F'];

function mapDocumentStatus(status?: string): DocumentItem['status'] {
  const s = (status || '').toLowerCase();
  if (s === 'analyzed' || s === 'parsed' || s === 'processado') return 'Processado';
  if (s === 'processing' || s === 'processando') return 'Processando';
  if (s === 'error' || s === 'erro') return 'Erro';
  return 'Pendente';
}

function mapDocument(d: any): DocumentItem {
  const contentStr = typeof d.content === 'string' ? d.content : '';
  return {
    id: String(d.id),
    name: d.name || 'Documento sem título',
    originalName: d.name || 'Documento sem título',
    type: String(d.type || 'TXT').toUpperCase(),
    size: contentStr ? new Blob([contentStr]).size : 24576,
    status: mapDocumentStatus(d.status),
    uploadedAt: String(d.created_at || new Date().toISOString()).replace('T', ' ').slice(0, 16),
    description: contentStr
      ? contentStr.slice(0, 160).replace(/\s+/g, ' ').trim() + (contentStr.length > 160 ? '...' : '')
      : 'Documento armazenado na base SQLite para análise com QA Copilot.',
    contentPreview: contentStr || undefined,
    requirementCount: d.requirements_count ?? d.requirements?.length ?? 0,
    testCaseCount: d.test_cases_count ?? d.testCases?.length ?? 0,
  };
}

function normalizePriority(p?: string): 'Alta' | 'Média' | 'Baixa' {
  const val = (p || '').toLowerCase();
  if (val.includes('alta') || val.includes('crít') || val.includes('crit')) return 'Alta';
  if (val.includes('baixa')) return 'Baixa';
  return 'Média';
}

function normalizeReqType(t?: string): RequirementItem['type'] {
  const val = (t || '').toLowerCase();
  if (val.includes('não-funcional') || val.includes('nao-funcional') || val.includes('não funcional')) {
    return 'Não-Funcional';
  }
  if (val.includes('regra')) return 'Regra de Negócio';
  if (val.includes('interface') || val.includes('ui')) return 'Interface';
  if (val.includes('integra')) return 'Integração';
  return 'Funcional';
}

function mapAnalysisPayload(
  rawResult: any,
  documentId: string,
  documentName: string,
  analyzedAt?: string
): AnalysisResults {
  const reqs: RequirementItem[] = [];
  if (Array.isArray(rawResult?.requirements)) {
    for (const r of rawResult.requirements) {
      reqs.push({
        id: String(r.id || r.code || Math.random()),
        code: r.code || 'RF-001',
        description: r.description || '',
        type: normalizeReqType(r.type),
        priority: normalizePriority(r.priority),
      });
    }
  }
  if (Array.isArray(rawResult?.nonFunctionalRequirements)) {
    for (const r of rawResult.nonFunctionalRequirements) {
      reqs.push({
        id: String(r.id || r.code || Math.random()),
        code: r.code || 'RNF-001',
        description: r.category ? `[${r.category}] ${r.description}` : r.description || '',
        type: 'Não-Funcional',
        priority: normalizePriority(r.priority),
      });
    }
  }

  const businessRules = Array.isArray(rawResult?.businessRules)
    ? rawResult.businessRules.map((b: any, idx: number) => ({
        id: String(b.id || b.code || `RN-${idx + 1}`),
        code: b.code || `RN-00${idx + 1}`,
        title: b.title || `Regra de Negócio ${b.code || idx + 1}`,
        description: b.description || '',
        impact: b.impact || 'Impacta validação de fluxo e integridade de domínio.',
      }))
    : [];

  const acceptanceCriteria = Array.isArray(rawResult?.acceptanceCriteria)
    ? rawResult.acceptanceCriteria.map((c: any, idx: number) => ({
        id: String(c.id || c.code || `CA-${idx + 1}`),
        requirementCode: c.requirementCode || c.requirement_code || 'RF-001',
        scenario: c.scenario || `Critério ${c.code || idx + 1}`,
        given: c.given || 'o sistema esteja operacional e o usuário autenticado',
        when: c.when || `a validação do requisito ${c.requirement_code || 'principal'} for executada`,
        then: c.then || c.description || '',
      }))
    : [];

  const risks = Array.isArray(rawResult?.risks)
    ? rawResult.risks.map((rk: any, idx: number) => ({
        id: String(rk.id || `RSK-${idx + 1}`),
        title: rk.title || `Risco Identificado (${rk.id || idx + 1})`,
        description: rk.description || '',
        severity: normalizePriority(rk.severity),
        probability: normalizePriority(rk.probability || 'Média'),
        mitigation: rk.mitigation || 'Implementar cobertura automatizada e testes de regressão.',
      }))
    : [];

  const ambiguities = Array.isArray(rawResult?.ambiguities)
    ? rawResult.ambiguities.map((am: any, idx: number) => ({
        id: String(am.id || `AMB-${idx + 1}`),
        location: am.location || 'Seção Geral',
        excerpt: am.excerpt || am.description || '',
        problem: am.problem || am.description || '',
        suggestion: am.suggestion || 'Alinhar definição objetiva com Product Owner antes do desenvolvimento.',
      }))
    : [];

  return {
    documentId: String(documentId),
    documentName: documentName || `Documento #${documentId}`,
    summary:
      rawResult?.summary ||
      'Análise concluída com sucesso. Explore as abas ao lado para visualizar os artefatos extraídos.',
    analyzedAt: String(analyzedAt || new Date().toISOString()).replace('T', ' ').slice(0, 16),
    confidenceScore: 96,
    requirements: reqs,
    businessRules,
    acceptanceCriteria,
    risks,
    ambiguities,
  };
}

function mapTestCase(tc: any): TestCaseItem {
  let steps: string[] = [];
  if (Array.isArray(tc.steps)) {
    steps = tc.steps.map(String);
  } else if (typeof tc.steps === 'string') {
    try {
      const parsed = JSON.parse(tc.steps);
      steps = Array.isArray(parsed) ? parsed.map(String) : [tc.steps];
    } catch {
      steps = tc.steps ? [tc.steps] : [];
    }
  }

  const rawStatus = String(tc.status || '').toLowerCase();
  let mappedStatus: TestCaseItem['status'] = 'Novo';
  if (rawStatus === 'approved' || rawStatus === 'aprovado') mappedStatus = 'Aprovado';
  else if (rawStatus === 'in_progress' || rawStatus === 'em execução') mappedStatus = 'Em Execução';
  else if (rawStatus === 'completed' || rawStatus === 'concluído') mappedStatus = 'Concluído';
  else if (rawStatus === 'deprecated' || rawStatus === 'depreciado') mappedStatus = 'Depreciado';

  const allowedTypes: TestCaseItem['type'][] = [
    'Funcional',
    'Regressão',
    'Integração',
    'Segurança',
    'Performance',
    'Usabilidade',
  ];
  const rawType = tc.test_type || tc.type || 'Funcional';
  const mappedType = (allowedTypes.find((t) => t.toLowerCase() === String(rawType).toLowerCase()) ||
    'Funcional') as TestCaseItem['type'];

  return {
    id: String(tc.id),
    tc_code: tc.tc_code || `TC-${tc.id}`,
    documentId: tc.document_id ? String(tc.document_id) : undefined,
    documentName: tc.document_name || undefined,
    scenario: tc.scenario || '',
    preconditions: tc.preconditions || '',
    steps,
    expectedResult: tc.expected_result ?? tc.expectedResult ?? '',
    priority: normalizePriority(tc.priority),
    type: mappedType,
    status: mappedStatus,
    createdAt: tc.created_at,
    requirementCode: tc.requirement_code,
  };
}

function mapTraceabilityStatus(status?: string): TraceabilityItem['status'] {
  const s = (status || '').toLowerCase();
  if (s === 'approved' || s === 'coberto' || s === 'covered') return 'Coberto';
  if (s === 'in_progress' || s === 'em progresso') return 'Em Progresso';
  if (s === 'uncovered' || s === 'sem cobertura') return 'Sem Cobertura';
  return 'Mapeado';
}

function mapTraceability(m: any): TraceabilityItem {
  return {
    id: String(m.mapping_id ?? m.id),
    requirementCode: m.requirement_code || m.requirementCode || 'RF-001',
    requirementDescription: m.requirement_description || m.requirementDescription || '',
    acceptanceCriteria: m.acceptance_criteria || m.acceptanceCriteria || '',
    testCaseCode: m.tc_code || m.testCaseCode || 'TC-001',
    status: mapTraceabilityStatus(m.mapping_status ?? m.status),
    lastUpdated: m.mapped_at || m.created_at,
  };
}

function mapEvidence(e: any): EvidenceItem {
  return {
    id: String(e.id),
    analysisDate: String(e.analysis_date || e.created_at || new Date().toISOString())
      .replace('T', ' ')
      .slice(0, 16),
    documentId: e.document_id ? String(e.document_id) : undefined,
    documentName: e.document_name || e.document_real_name || 'Documento QA',
    promptUsed: e.prompt_used || '',
    resultSummary: e.result_summary || '',
    manualTimeMinutes: Number(e.manual_time_min ?? e.manualTimeMinutes ?? 0),
    aiTimeMinutes: Number(e.ai_time_min ?? e.aiTimeMinutes ?? 0),
    productivityGainPercent: Number(e.productivity_gain_pct ?? e.productivityGainPercent ?? 0),
    analystName: 'Admin QA',
  };
}

function mapReport(r: any): ReportItem {
  const rawFmt = String(r.type || r.format || 'pdf').toLowerCase();
  const format: ReportItem['format'] =
    rawFmt === 'excel' || rawFmt === 'xlsx'
      ? 'Excel'
      : rawFmt === 'word' || rawFmt === 'docx'
      ? 'Word'
      : 'PDF';

  let sectionsIncluded = ['Resumo Executivo', 'Requisitos', 'Casos de Teste'];
  if (r.content_config) {
    try {
      const cfg = typeof r.content_config === 'string' ? JSON.parse(r.content_config) : r.content_config;
      if (Array.isArray(cfg?.sections) && cfg.sections.length > 0) {
        sectionsIncluded = cfg.sections;
      }
    } catch {
      // mantém padrão
    }
  }

  return {
    id: String(r.id),
    title: r.title || 'Relatório QA',
    format,
    createdAt: String(r.created_at || new Date().toISOString()).replace('T', ' ').slice(0, 16),
    documentName: r.documentName || 'Consolidado Geral',
    sectionsIncluded,
    fileSize: format === 'PDF' ? '1.4 MB' : format === 'Excel' ? '850 KB' : '1.1 MB',
    downloadUrl: r.downloadUrl || `/api/reports/${r.id}/download`,
  };
}

export const api = {
  // Dashboard
  getDashboardStats: async (): Promise<DashboardStats> => {
    const response = await apiClient.get('/dashboard/stats');
    const d = response.data?.data ?? response.data;

    const testTypeDistribution = Array.isArray(d.testTypeDistribution)
      ? d.testTypeDistribution.map((item: any, idx: number) => ({
          name: item.test_type || item.name || 'Funcional',
          value: Number(item.count ?? item.value ?? 0),
          color: CHART_COLORS[idx % CHART_COLORS.length],
        }))
      : [];

    const documentsByMonth = Array.isArray(d.monthlyStats)
      ? d.monthlyStats.map((m: any) => ({
          month: m.month,
          quantidade: Number(m.count ?? m.quantidade ?? 0),
        }))
      : [];

    const avgGain = Number(d.avgProductivityGain ?? 96);
    const productivityGainHistory = [
      { date: 'Sem 1', gain: Math.max(40, Math.round(avgGain - 25)) },
      { date: 'Sem 2', gain: Math.max(55, Math.round(avgGain - 16)) },
      { date: 'Sem 3', gain: Math.max(70, Math.round(avgGain - 9)) },
      { date: 'Sem 4', gain: Math.max(82, Math.round(avgGain - 4)) },
      { date: 'Atual', gain: Math.round(avgGain) },
    ];

    const recentAnalyses = Array.isArray(d.recentAnalyses)
      ? d.recentAnalyses.map((a: any) => ({
          id: String(a.id),
          documentName: a.document_name || `Documento #${a.document_id}`,
          type: a.type === 'full' ? 'Análise Completa' : String(a.type || 'Completa'),
          date: String(a.created_at || '').replace('T', ' ').slice(0, 16),
          status: 'Concluído',
          score: 97,
        }))
      : [];

    return {
      documentsAnalyzed: Number(d.totalDocuments ?? 0),
      documentsChangePercent: 18.5,
      requirementsIdentified: Number(d.totalRequirements ?? 0),
      requirementsChangePercent: 24.0,
      testCasesGenerated: Number(d.totalTestCases ?? 0),
      testCasesChangePercent: 32.4,
      hoursSaved: Number(d.totalTimeSavedHours ?? 0),
      hoursSavedChangePercent: 27.8,
      documentsByMonth,
      testTypeDistribution,
      productivityGainHistory,
      recentAnalyses,
    };
  },

  // Documents
  getDocuments: async (): Promise<DocumentItem[]> => {
    const response = await apiClient.get('/documents', { params: { limit: 100 } });
    const list = response.data?.data ?? response.data;
    return Array.isArray(list) ? list.map(mapDocument) : [];
  },

  getDocumentById: async (id: string): Promise<DocumentItem> => {
    const response = await apiClient.get(`/documents/${id}`);
    const doc = response.data?.data ?? response.data;
    return mapDocument(doc);
  },

  uploadDocument: async (file: File): Promise<DocumentItem> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    const doc = response.data?.data ?? response.data;
    return mapDocument(doc);
  },

  deleteDocument: async (id: string): Promise<void> => {
    await apiClient.delete(`/documents/${id}`);
  },

  // Analysis
  runAnalysis: async (documentId: string, type: AnalysisType = 'full'): Promise<AnalysisResults> => {
    const response = await apiClient.post(`/analysis/${documentId}`, { type });
    const payload = response.data?.data ?? response.data;
    const rawResult = payload?.result ?? payload;
    return mapAnalysisPayload(rawResult, documentId, `Documento #${documentId}`);
  },

  getAnalysisResults: async (documentId: string): Promise<AnalysisResults> => {
    const response = await apiClient.get(`/analysis/${documentId}/results`);
    const list = response.data?.data ?? response.data;
    if (!Array.isArray(list) || list.length === 0) {
      throw new Error('Nenhuma análise encontrada para este documento');
    }
    // Mescla resultados do mais antigo para o mais recente para preservar todas as abas
    const mergedRaw: Record<string, any> = {};
    const chronological = [...list].reverse();
    for (const item of chronological) {
      const r = item.result || {};
      if (r.summary) mergedRaw.summary = r.summary;
      if (r.requirements?.length) mergedRaw.requirements = r.requirements;
      if (r.nonFunctionalRequirements?.length) {
        mergedRaw.nonFunctionalRequirements = r.nonFunctionalRequirements;
      }
      if (r.businessRules?.length) mergedRaw.businessRules = r.businessRules;
      if (r.acceptanceCriteria?.length) mergedRaw.acceptanceCriteria = r.acceptanceCriteria;
      if (r.risks?.length) mergedRaw.risks = r.risks;
      if (r.ambiguities?.length) mergedRaw.ambiguities = r.ambiguities;
    }
    return mapAnalysisPayload(mergedRaw, documentId, `Documento #${documentId}`, list[0].created_at);
  },

  // Test Cases
  getTestCases: async (): Promise<TestCaseItem[]> => {
    const response = await apiClient.get('/testcases', { params: { limit: 100 } });
    const list = response.data?.data ?? response.data;
    return Array.isArray(list) ? list.map(mapTestCase) : [];
  },

  generateTestCases: async (documentId: string): Promise<TestCaseItem[]> => {
    const response = await apiClient.post(`/testcases/generate/${documentId}`);
    const list = response.data?.data ?? response.data;
    return Array.isArray(list) ? list.map(mapTestCase) : [];
  },

  createTestCase: async (testCase: Partial<TestCaseItem>): Promise<TestCaseItem> => {
    const response = await apiClient.post('/testcases', {
      ...testCase,
      expected_result: testCase.expectedResult,
      test_type: testCase.type,
      document_id: testCase.documentId ? Number(testCase.documentId) : undefined,
    });
    const tc = response.data?.data ?? response.data;
    return mapTestCase(tc);
  },

  updateTestCase: async (id: string, testCase: Partial<TestCaseItem>): Promise<TestCaseItem> => {
    const response = await apiClient.put(`/testcases/${id}`, {
      ...testCase,
      expected_result: testCase.expectedResult,
      test_type: testCase.type,
    });
    const tc = response.data?.data ?? response.data;
    return mapTestCase(tc);
  },

  deleteTestCase: async (id: string): Promise<void> => {
    await apiClient.delete(`/testcases/${id}`);
  },

  // Comparison
  compareDocuments: async (docAId: string, docBId: string): Promise<ComparisonResult> => {
    const response = await apiClient.post('/comparison', {
      documentId1: Number(docAId),
      documentId2: Number(docBId),
    });
    const payload = response.data?.data ?? response.data;
    const r = payload?.result ?? payload;

    return {
      documentAId: String(payload?.document1?.id ?? docAId),
      documentAName: payload?.document1?.name || `Documento #${docAId}`,
      documentBId: String(payload?.document2?.id ?? docBId),
      documentBName: payload?.document2?.name || `Documento #${docBId}`,
      comparedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
      similarityScore: 76,
      additions: Array.isArray(r.additions)
        ? r.additions.map((a: any) =>
            typeof a === 'string' ? a : `[${a.section || 'Geral'}] ${a.content}`
          )
        : [],
      changes: Array.isArray(r.modifications)
        ? r.modifications.map((m: any) => ({
            item: m.section || 'Alteração de Especificação',
            before: m.before || '',
            after: m.after || '',
            impact: 'Requer validação nos cenários de teste relacionados.',
          }))
        : [],
      removals: Array.isArray(r.removals)
        ? r.removals.map((rm: any) =>
            typeof rm === 'string' ? rm : `[${rm.section || 'Geral'}] ${rm.content}`
          )
        : [],
      testImpacts: Array.isArray(r.testImpact)
        ? r.testImpact.map((ti: any) => ({
            testCaseCode: ti.test_case || 'TC-001',
            scenario: ti.impact || '',
            impactType: 'Revisão Necessária',
            recommendedAction: ti.action || '',
          }))
        : [],
    };
  },

  // Traceability
  getTraceability: async (): Promise<TraceabilityItem[]> => {
    const response = await apiClient.get('/traceability');
    const payload = response.data?.data ?? response.data;
    const mappings = payload?.mappings ?? payload;
    return Array.isArray(mappings) ? mappings.map(mapTraceability) : [];
  },

  createTraceability: async (data: Partial<TraceabilityItem>): Promise<TraceabilityItem> => {
    const response = await apiClient.post('/traceability', data);
    const created = response.data?.data ?? response.data;
    return {
      id: String(created.id),
      requirementCode: data.requirementCode || 'REQ-NOVO',
      requirementDescription: data.requirementDescription || '',
      acceptanceCriteria: created.acceptance_criteria || data.acceptanceCriteria || '',
      testCaseCode: data.testCaseCode || 'TC-NOVO',
      status: mapTraceabilityStatus(created.status || data.status),
    };
  },

  updateTraceability: async (id: string, data: Partial<TraceabilityItem>): Promise<TraceabilityItem> => {
    const response = await apiClient.put(`/traceability/${id}`, data);
    const updated = response.data?.data ?? response.data;
    return {
      id: String(updated.id ?? id),
      requirementCode: data.requirementCode || 'REQ',
      requirementDescription: data.requirementDescription || '',
      acceptanceCriteria: updated.acceptance_criteria || data.acceptanceCriteria || '',
      testCaseCode: data.testCaseCode || 'TC',
      status: mapTraceabilityStatus(updated.status || data.status),
    };
  },

  // Evidence
  getEvidence: async (): Promise<EvidenceItem[]> => {
    const response = await apiClient.get('/evidence', { params: { limit: 100 } });
    const list = response.data?.data ?? response.data;
    return Array.isArray(list) ? list.map(mapEvidence) : [];
  },

  createEvidence: async (data: Partial<EvidenceItem>): Promise<EvidenceItem> => {
    const response = await apiClient.post('/evidence', data);
    const item = response.data?.data ?? response.data;
    return mapEvidence(item);
  },

  exportEvidencePdf: async (): Promise<Blob> => {
    const response = await apiClient.get('/evidence/export-pdf', {
      responseType: 'blob',
    });
    return response.data;
  },

  // ROI
  calculateROI: async (config?: Partial<ROIConfig>): Promise<ROICalculation> => {
    const response = await apiClient.get('/roi/calculate', { params: config });
    const d = response.data?.data ?? response.data;
    const cfg: ROIConfig = {
      analystHourlyCost: Number(d?.config?.hourlyRate ?? 95),
      monthlyDocumentVolume: Number(d?.config?.monthlyVolume ?? 30),
      manualHoursPerDoc: 5,
      aiHoursPerDoc: 0.5,
    };
    const m = d?.metrics ?? {};
    const monthlyComparison = Array.isArray(d?.monthlyComparison)
      ? d.monthlyComparison.map((mc: any) => ({
          month: mc.month,
          manualHours: Number(mc.manual_hours ?? 0),
          aiHours: Number(mc.ai_hours ?? 0),
          savings: Number(mc.financial_savings ?? 0),
        }))
      : [];

    const totalHoursSaved = Number(m.totalHoursSaved ?? 0);
    const totalAiHours = Number(m.totalAiHours ?? 0.5);

    return {
      hoursSaved: totalHoursSaved,
      effortReductionPercent: Math.round(Number(m.effortReductionPct ?? 98)),
      automationPercent: Math.round(Number(m.automationPct ?? 92)),
      financialSaved: Number(m.financialSavings ?? 0),
      roiPercent: 430,
      config: cfg,
      monthlyComparison,
      effortDistribution: {
        manualHours: Number(m.totalManualHours ?? totalHoursSaved + totalAiHours),
        aiHours: totalAiHours,
        savedHours: totalHoursSaved,
      },
    };
  },

  updateROIConfig: async (config: ROIConfig): Promise<ROIConfig> => {
    await apiClient.put('/roi/config', {
      hourly_rate: config.analystHourlyCost,
      monthly_volume: config.monthlyDocumentVolume,
    });
    return config;
  },

  // Reports
  getReports: async (): Promise<ReportItem[]> => {
    const response = await apiClient.get('/reports');
    const list = response.data?.data ?? response.data;
    return Array.isArray(list) ? list.map(mapReport) : [];
  },

  generateReport: async (payload: {
    title: string;
    sections: string[];
    format: string;
    documentId?: string;
  }): Promise<ReportItem> => {
    const response = await apiClient.post('/reports/generate', payload);
    const item = response.data?.data ?? response.data;
    return mapReport(item);
  },

  downloadReport: async (id: string): Promise<Blob> => {
    const response = await apiClient.get(`/reports/${id}/download`, {
      responseType: 'blob',
    });
    return response.data;
  },
};
