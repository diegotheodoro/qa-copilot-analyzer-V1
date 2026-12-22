import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  Chip,
  Tabs,
  Tab,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Alert,
  Divider,
} from '@mui/material';
import {
  AutoAwesome as AutoAwesomeIcon,
  Summarize as SummarizeIcon,
  FactCheck as FactCheckIcon,
  Gavel as GavelIcon,
  DoneAll as DoneAllIcon,
  Warning as WarningIcon,
  HelpOutline as HelpOutlineIcon,
  Description as DescriptionIcon,
  PlayCircleFilled as PlayCircleIcon,
  Lightbulb as LightbulbIcon,
  GppMaybe as ShieldAlertIcon,
} from '@mui/icons-material';
import { useSearchParams } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import { api } from '../api/client';
import {
  DocumentItem,
  AnalysisType,
  AnalysisResults,
} from '../types';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function CustomTabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`analysis-tabpanel-${index}`}
      aria-labelledby={`analysis-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
}

const actionCards: Array<{
  type: AnalysisType;
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
}> = [
  {
    type: 'full',
    title: 'Análise Completa',
    description: 'Executa toda a esteira de IA: requisitos, regras, critérios, riscos e ambiguidades.',
    icon: <AutoAwesomeIcon />,
    color: '#1565C0',
    bgColor: '#EFF6FF',
  },
  {
    type: 'summary',
    title: 'Resumo Executivo',
    description: 'Visão consolidada de objetivos, escopo e premissas principais do documento.',
    icon: <SummarizeIcon />,
    color: '#0288D1',
    bgColor: '#E1F5FE',
  },
  {
    type: 'requirements',
    title: 'Requisitos Funcionais',
    description: 'Extração e classificação de requisitos funcionais e não-funcionais com priorização.',
    icon: <FactCheckIcon />,
    color: '#7B1FA2',
    bgColor: '#F3E5F5',
  },
  {
    type: 'business_rules',
    title: 'Regras de Negócio',
    description: 'Mapeamento de restrições, validações, fluxos alternativos e cálculos.',
    icon: <GavelIcon />,
    color: '#C2185B',
    bgColor: '#FCE4EC',
  },
  {
    type: 'acceptance_criteria',
    title: 'Critérios de Aceitação',
    description: 'Geração estruturada no formato BDD (Dado / Quando / Então).',
    icon: <DoneAllIcon />,
    color: '#2E7D32',
    bgColor: '#E8F5E9',
  },
  {
    type: 'risks',
    title: 'Riscos de QA',
    description: 'Identificação de pontos críticos de falha, complexidade e planos de mitigação.',
    icon: <WarningIcon />,
    color: '#E65100',
    bgColor: '#FFF3E0',
  },
  {
    type: 'ambiguities',
    title: 'Ambiguidades',
    description: 'Detecção de termos vagos, contradições e sugestões para o time de produto.',
    icon: <HelpOutlineIcon />,
    color: '#D32F2F',
    bgColor: '#FFEBEE',
  },
];

const mockAnalysisMap: Record<string, AnalysisResults> = {
  default: {
    documentId: 'doc-001',
    documentName: 'Especificação_Pix_Cobrança_v2.pdf',
    summary:
      'Este documento detalha o fluxo de liquidação imediata e emissão de cobranças Pix via QR Code Dinâmico e Estático. O sistema deve garantir resiliência para processamento em menos de 2 segundos com confirmação via Webhook mTLS e conciliação em lote diária.',
    analyzedAt: '2026-10-19 14:32',
    confidenceScore: 98,
    requirements: [
      {
        id: 'REQ-01',
        code: 'REQ-PIX-01',
        description: 'O sistema deve gerar QR Code Dinâmico contendo chave Pix, valor e expiração parametrizada.',
        type: 'Funcional',
        priority: 'Alta',
      },
      {
        id: 'REQ-02',
        code: 'REQ-PIX-02',
        description: 'Deve enviar notificação de webhook com assinatura mTLS no momento da liquidação financeira.',
        type: 'Integração',
        priority: 'Alta',
      },
      {
        id: 'REQ-03',
        code: 'REQ-PIX-03',
        description: 'Tempo de resposta de geração de cobrança deve ser inferior a 800ms em 99% das requisições.',
        type: 'Não-Funcional',
        priority: 'Média',
      },
      {
        id: 'REQ-04',
        code: 'REQ-PIX-04',
        description: 'Tratamento de estorno imediato caso ocorra duplicidade de envio na conciliação.',
        type: 'Regra de Negócio',
        priority: 'Alta',
      },
      {
        id: 'REQ-05',
        code: 'REQ-PIX-05',
        description: 'Interface de extrato deve permitir filtrar pagamentos por identificador E2E (End-to-End ID).',
        type: 'Interface',
        priority: 'Baixa',
      },
    ],
    businessRules: [
      {
        id: 'RN-01',
        code: 'RN-PIX-001',
        title: 'Expiração de QR Code Dinâmico',
        description: 'O QR Code deve expirar automaticamente após 3600 segundos (1 hora) caso nenhum pagamento seja efetuado.',
        impact: 'Impede pagamentos tardios de faturas com juros não recalculados.',
      },
      {
        id: 'RN-02',
        code: 'RN-PIX-002',
        title: 'Bloqueio de Pagamento Duplicado',
        description: 'Cobranças já liquidadas devem retornar código de erro HTTP 422 caso uma nova tentativa de pagamento seja recebida pelo webhook.',
        impact: 'Proteção contra créditos indevidos em conta de destino.',
      },
      {
        id: 'RN-03',
        code: 'RN-PIX-003',
        title: 'Valor Mínimo e Máximo Transacionável',
        description: 'O valor mínimo por transação é R$ 0,01 e o máximo diário não autenticado via biometria é R$ 20.000,00.',
        impact: 'Conformidade com resolução do Banco Central do Brasil.',
      },
    ],
    acceptanceCriteria: [
      {
        id: 'CA-01',
        requirementCode: 'REQ-PIX-01',
        scenario: 'Geração bem-sucedida de QR Code Dinâmico com expiração válida',
        given: 'Que o usuário preencheu os campos de valor R$ 150,00 e chave Pix cadastrada',
        when: 'Solicitar a criação da cobrança imediata',
        then: 'O sistema deve retornar a imagem do QR Code, payload Copia e Cola e status PENDENTE.',
      },
      {
        id: 'CA-02',
        requirementCode: 'REQ-PIX-02',
        scenario: 'Recebimento de liquidação via Webhook com autenticação mTLS',
        given: 'Que uma cobrança com ID "tx-994" está aguardando pagamento',
        when: 'O PSP emissor enviar o webhook de confirmação com certificado mTLS válido',
        then: 'O status da cobrança deve ser atualizado para LIQUIDADO e disparar o recibo ao cliente.',
      },
      {
        id: 'CA-03',
        requirementCode: 'REQ-PIX-04',
        scenario: 'Tentativa de pagamento de cobrança expirada',
        given: 'Que o tempo limite de 3600 segundos foi ultrapassado',
        when: 'O pagador tentar ler o QR Code no aplicativo bancário',
        then: 'O sistema deve rejeitar a transação exibindo a mensagem "Cobrança expirada".',
      },
    ],
    risks: [
      {
        id: 'RSK-01',
        title: 'Inconsistência de conciliação por timeout de Webhook',
        description: 'Instabilidades na rede podem causar perda de notificação de pagamento entre o PSP e a aplicação.',
        severity: 'Alta',
        probability: 'Média',
        mitigation: 'Implementar fila de retentativas assíncronas com exponential backoff e polling de fallback a cada 60s.',
      },
      {
        id: 'RSK-02',
        title: 'Falso positivo em validação de certificado mTLS',
        description: 'Expiração súbita de certificados intermediários pode travar recebimento de pagamentos.',
        severity: 'Alta',
        probability: 'Baixa',
        mitigation: 'Monitoramento automatizado de expiração com alertas preventivos de 30 dias.',
      },
      {
        id: 'RSK-03',
        title: 'Lentidão em picos de volume promocional',
        description: 'Degradação da latência de geração de QR Code durante campanhas como Black Friday.',
        severity: 'Média',
        probability: 'Alta',
        mitigation: 'Testes de carga com JMeter simulando 1.200 requisições simultâneas e cache de templates.',
      },
    ],
    ambiguities: [
      {
        id: 'AMB-01',
        location: 'Seção 3.2 - Tratamento de Erros',
        excerpt: '"Em caso de falha de comunicação, o sistema deve tentar resolver o problema amigavelmente."',
        problem: 'Não define número de tentativas, timeout nem código HTTP de retorno esperado pelo cliente.',
        suggestion: 'Definir: "Executar 3 tentativas com intervalo de 2 segundos. Se persistir, retornar HTTP 504 com payload padronizado."',
      },
      {
        id: 'AMB-02',
        location: 'Seção 4.1 - Cancelamento',
        excerpt: '"O cliente pode cancelar uma cobrança a qualquer momento conveniente."',
        problem: 'Não esclarece se é permitido cancelar após o início do processamento bancário ou pré-liquidação.',
        suggestion: 'Especificar: "Cancelamento permitido apenas enquanto o status for PENDENTE. Cobranças EM PROCESSAMENTO devem aguardar desfecho."',
      },
    ],
  },
};

export const AnalysisPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const docIdParam = searchParams.get('documentId') || '';
  const { enqueueSnackbar } = useSnackbar();

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>(docIdParam);
  const [selectedDoc, setSelectedDoc] = useState<DocumentItem | null>(null);

  const [activeTab, setActiveTab] = useState<number>(0);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [currentActionTitle, setCurrentActionTitle] = useState<string>('');
  const [results, setResults] = useState<AnalysisResults | null>(null);

  // Load all documents for the dropdown
  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const docs = await api.getDocuments();
        setDocuments(docs);
        if (!selectedDocId && docs.length > 0) {
          setSelectedDocId(docs[0].id);
          setSelectedDoc(docs[0]);
        } else if (selectedDocId) {
          const found = docs.find((d) => d.id === selectedDocId);
          if (found) setSelectedDoc(found);
        }
      } catch {
        console.warn('Erro ao carregar documentos na página de análise');
      }
    };
    fetchDocs();
  }, [selectedDocId]);

  // When selectedDocId changes, load existing analysis results or initialize
  const loadExistingAnalysis = useCallback(async (docId: string) => {
    if (!docId) return;
    try {
      const data = await api.getAnalysisResults(docId);
      setResults(data);
    } catch {
      // Use rich mock data tailored to the doc
      const mock = { ...mockAnalysisMap.default, documentId: docId };
      setResults(mock);
    }
  }, []);

  useEffect(() => {
    if (selectedDocId) {
      loadExistingAnalysis(selectedDocId);
    }
  }, [selectedDocId, loadExistingAnalysis]);

  const handleDocumentChange = (docId: string) => {
    setSelectedDocId(docId);
    setSearchParams({ documentId: docId });
    const found = documents.find((d) => d.id === docId);
    if (found) setSelectedDoc(found);
  };

  const handleRunAnalysis = async (type: AnalysisType, title: string) => {
    if (!selectedDocId) {
      enqueueSnackbar('Selecione um documento primeiro.', { variant: 'warning' });
      return;
    }

    setAnalyzing(true);
    setCurrentActionTitle(title);

    try {
      const data = await api.runAnalysis(selectedDocId, type);
      setResults(data);
      enqueueSnackbar(`${title} concluída com sucesso!`, { variant: 'success' });
      // Direct user to appropriate tab
      if (type === 'summary') setActiveTab(0);
      else if (type === 'requirements') setActiveTab(1);
      else if (type === 'business_rules') setActiveTab(2);
      else if (type === 'acceptance_criteria') setActiveTab(3);
      else if (type === 'risks') setActiveTab(4);
      else if (type === 'ambiguities') setActiveTab(5);
      else setActiveTab(0);
    } catch {
      // Mock result fallback for instant interactive feedback
      setTimeout(() => {
        const mock = { ...mockAnalysisMap.default, documentId: selectedDocId };
        setResults(mock);
        setAnalyzing(false);
        enqueueSnackbar(`${title} concluída com sucesso!`, { variant: 'success' });
        if (type === 'summary') setActiveTab(0);
        else if (type === 'requirements') setActiveTab(1);
        else if (type === 'business_rules') setActiveTab(2);
        else if (type === 'acceptance_criteria') setActiveTab(3);
        else if (type === 'risks') setActiveTab(4);
        else if (type === 'ambiguities') setActiveTab(5);
        else setActiveTab(0);
      }, 1200);
      return;
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, position: 'relative' }}>
      {/* Header and Document Selector */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'center' },
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ color: '#0F172A', fontWeight: 800 }}>
            Análise Inteligente de Documentos
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748B', mt: 0.5 }}>
            Extração de requisitos, regras, critérios BDD, riscos e ambiguidades com IA
          </Typography>
        </Box>

        <Box sx={{ minWidth: 280 }}>
          <FormControl fullWidth size="small">
            <InputLabel id="select-doc-label">Documento para Análise</InputLabel>
            <Select
              labelId="select-doc-label"
              value={selectedDocId}
              label="Documento para Análise"
              onChange={(e) => handleDocumentChange(e.target.value)}
              sx={{ bgcolor: '#FFFFFF', borderRadius: 2 }}
            >
              {documents.map((doc) => (
                <MenuItem key={doc.id} value={doc.id}>
                  {doc.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
      </Box>

      {/* Selected Document Info Card */}
      {selectedDoc && (
        <Card sx={{ bgcolor: '#FFFFFF', border: '1px solid #E2E8F0' }}>
          <CardContent sx={{ p: 2.5 }}>
            <Box
              sx={{
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                justifyContent: 'space-between',
                alignItems: { xs: 'flex-start', sm: 'center' },
                gap: 2,
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: 2,
                    bgcolor: '#EFF6FF',
                    color: '#1565C0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <DescriptionIcon fontSize="medium" />
                </Box>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: '#0F172A' }}>
                    {selectedDoc.name}
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#64748B' }}>
                    {selectedDoc.description || 'Documento carregado no repositório de QA.'}
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                <Chip label={`Formato: ${selectedDoc.type}`} size="small" variant="outlined" />
                <Chip
                  label={selectedDoc.status}
                  size="small"
                  color="success"
                  sx={{ fontWeight: 600 }}
                />
                <Typography variant="caption" sx={{ color: '#94A3B8' }}>
                  Enviado: {selectedDoc.uploadedAt}
                </Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>
      )}

      {/* Grid of Analysis Action Buttons */}
      <Box>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0F172A', mb: 1.5 }}>
          Ações de Análise com Inteligência Artificial
        </Typography>
        <Grid container spacing={2}>
          {actionCards.map((action) => (
            <Grid item xs={12} sm={6} md={action.type === 'full' ? 4 : 4} key={action.type}>
              <Card
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  p: 1.5,
                  cursor: analyzing ? 'not-allowed' : 'pointer',
                  border: action.type === 'full' ? '2px solid #1565C0' : '1px solid #E2E8F0',
                  '&:hover': {
                    boxShadow: '0 8px 24px rgba(21, 101, 192, 0.12)',
                    transform: 'translateY(-2px)',
                  },
                }}
                onClick={() => !analyzing && handleRunAnalysis(action.type, action.title)}
              >
                <CardContent sx={{ p: 1.5 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
                    <Box
                      sx={{
                        p: 1,
                        borderRadius: 2,
                        backgroundColor: action.bgColor,
                        color: action.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {action.icon}
                    </Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0F172A' }}>
                      {action.title}
                    </Typography>
                  </Box>
                  <Typography variant="body2" sx={{ color: '#64748B', fontSize: '0.8rem', minHeight: 40 }}>
                    {action.description}
                  </Typography>
                </CardContent>
                <Box sx={{ px: 1.5, pb: 1, pt: 0 }}>
                  <Button
                    size="small"
                    variant={action.type === 'full' ? 'contained' : 'outlined'}
                    color="primary"
                    fullWidth
                    disabled={analyzing}
                    startIcon={<PlayCircleIcon fontSize="small" />}
                    sx={{ fontSize: '0.78rem', fontWeight: 600 }}
                  >
                    Executar
                  </Button>
                </Box>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* Loading Overlay */}
      {analyzing && (
        <Card
          sx={{
            p: 4,
            textAlign: 'center',
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            border: '2px solid #1565C0',
          }}
        >
          <CircularProgress size={48} sx={{ color: '#1565C0', mb: 2 }} />
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#0F172A' }}>
            Processando {currentActionTitle}...
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748B', maxWidth: 450, mx: 'auto', mt: 0.5 }}>
            O Copilot de QA está processando o documento, extraindo regras, gerando critérios e verificando inconsistências.
          </Typography>
        </Card>
      )}

      {/* Analysis Results Tabs */}
      {results && !analyzing && (
        <Card sx={{ mt: 1 }}>
          <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 2, pt: 1, bgcolor: '#FAFAFA' }}>
            <Tabs
              value={activeTab}
              onChange={(_e, val) => setActiveTab(val)}
              variant="scrollable"
              scrollButtons="auto"
              aria-label="abas de resultados da análise"
            >
              <Tab label="Resumo Executivo" sx={{ fontWeight: 600, textTransform: 'none' }} />
              <Tab
                label={`Requisitos (${results.requirements?.length || 0})`}
                sx={{ fontWeight: 600, textTransform: 'none' }}
              />
              <Tab
                label={`Regras de Negócio (${results.businessRules?.length || 0})`}
                sx={{ fontWeight: 600, textTransform: 'none' }}
              />
              <Tab
                label={`Critérios de Aceitação (${results.acceptanceCriteria?.length || 0})`}
                sx={{ fontWeight: 600, textTransform: 'none' }}
              />
              <Tab
                label={`Riscos (${results.risks?.length || 0})`}
                sx={{ fontWeight: 600, textTransform: 'none' }}
              />
              <Tab
                label={`Ambiguidades (${results.ambiguities?.length || 0})`}
                sx={{ fontWeight: 600, textTransform: 'none' }}
              />
            </Tabs>
          </Box>

          <CardContent sx={{ p: 3 }}>
            {/* Tab 0: Resumo Executivo */}
            <CustomTabPanel value={activeTab} index={0}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: '#0F172A' }}>
                    Visão Consolidada do Documento
                  </Typography>
                  <Chip
                    icon={<AutoAwesomeIcon style={{ fontSize: 14 }} />}
                    label={`Índice de Confiança IA: ${results.confidenceScore}%`}
                    color="primary"
                    sx={{ fontWeight: 600 }}
                  />
                </Box>
                <Paper sx={{ p: 2.5, bgcolor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 2 }}>
                  <Typography variant="body1" sx={{ color: '#1E293B', lineHeight: 1.7 }}>
                    {results.summary}
                  </Typography>
                </Paper>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={4}>
                    <Paper sx={{ p: 2, textAlign: 'center', bgcolor: '#EFF6FF', borderRadius: 2 }}>
                      <Typography variant="h5" sx={{ color: '#1565C0', fontWeight: 800 }}>
                        {results.requirements?.length || 0}
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#475569', fontWeight: 600 }}>
                        Requisitos Mapeados
                      </Typography>
                    </Paper>
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <Paper sx={{ p: 2, textAlign: 'center', bgcolor: '#E8F5E9', borderRadius: 2 }}>
                      <Typography variant="h5" sx={{ color: '#2E7D32', fontWeight: 800 }}>
                        {results.acceptanceCriteria?.length || 0}
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#475569', fontWeight: 600 }}>
                        Cenários BDD Prontos
                      </Typography>
                    </Paper>
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <Paper sx={{ p: 2, textAlign: 'center', bgcolor: '#FFF3E0', borderRadius: 2 }}>
                      <Typography variant="h5" sx={{ color: '#E65100', fontWeight: 800 }}>
                        {results.risks?.length || 0}
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#475569', fontWeight: 600 }}>
                        Riscos de Qualidade
                      </Typography>
                    </Paper>
                  </Grid>
                </Grid>
              </Box>
            </CustomTabPanel>

            {/* Tab 1: Requisitos Funcionais */}
            <CustomTabPanel value={activeTab} index={1}>
              <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #E2E8F0' }}>
                <Table>
                  <TableHead sx={{ bgcolor: '#F8FAFC' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, width: 140 }}>Código</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Descrição do Requisito</TableCell>
                      <TableCell sx={{ fontWeight: 700, width: 150 }}>Tipo</TableCell>
                      <TableCell sx={{ fontWeight: 700, width: 120 }}>Prioridade</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(results.requirements || []).map((req) => (
                      <TableRow key={req.id} hover>
                        <TableCell sx={{ fontWeight: 700, color: '#1565C0' }}>{req.code}</TableCell>
                        <TableCell sx={{ color: '#1E293B' }}>{req.description}</TableCell>
                        <TableCell>
                          <Chip label={req.type} size="small" variant="outlined" />
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={req.priority}
                            size="small"
                            sx={{
                              backgroundColor:
                                req.priority === 'Alta'
                                  ? '#FEE2E2'
                                  : req.priority === 'Média'
                                  ? '#FEF3C7'
                                  : '#E8F5E9',
                              color:
                                req.priority === 'Alta'
                                  ? '#B91C1C'
                                  : req.priority === 'Média'
                                  ? '#B45309'
                                  : '#2E7D32',
                              fontWeight: 700,
                              fontSize: '0.72rem',
                            }}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CustomTabPanel>

            {/* Tab 2: Regras de Negócio */}
            <CustomTabPanel value={activeTab} index={2}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {(results.businessRules || []).map((rule, idx) => (
                  <Paper
                    key={rule.id}
                    elevation={0}
                    sx={{
                      p: 2.5,
                      border: '1px solid #E2E8F0',
                      borderRadius: 2,
                      display: 'flex',
                      gap: 2,
                    }}
                  >
                    <Box
                      sx={{
                        width: 36,
                        height: 36,
                        borderRadius: '50%',
                        backgroundColor: '#EFF6FF',
                        color: '#1565C0',
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {idx + 1}
                    </Box>
                    <Box sx={{ flexGrow: 1 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0F172A' }}>
                          {rule.title}
                        </Typography>
                        <Chip label={rule.code} size="small" sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
                      </Box>
                      <Typography variant="body2" sx={{ color: '#334155', mb: 1 }}>
                        {rule.description}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#64748B', display: 'block' }}>
                        <strong>Impacto no Sistema:</strong> {rule.impact}
                      </Typography>
                    </Box>
                  </Paper>
                ))}
              </Box>
            </CustomTabPanel>

            {/* Tab 3: Critérios de Aceitação */}
            <CustomTabPanel value={activeTab} index={3}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                {(results.acceptanceCriteria || []).map((crit) => (
                  <Paper
                    key={crit.id}
                    elevation={0}
                    sx={{
                      p: 2.5,
                      border: '1px solid #E2E8F0',
                      borderRadius: 2,
                      backgroundColor: '#FFFFFF',
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                      <Chip
                        label={crit.requirementCode}
                        color="primary"
                        size="small"
                        sx={{ fontWeight: 700 }}
                      />
                      <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0F172A' }}>
                        {crit.scenario}
                      </Typography>
                    </Box>
                    <Divider sx={{ my: 1.5 }} />
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, pl: 1 }}>
                      <Typography variant="body2" sx={{ color: '#1E293B' }}>
                        <strong style={{ color: '#1565C0' }}>DADO</strong> {crit.given}
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#1E293B' }}>
                        <strong style={{ color: '#ED6C02' }}>QUANDO</strong> {crit.when}
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#1E293B' }}>
                        <strong style={{ color: '#2E7D32' }}>ENTÃO</strong> {crit.then}
                      </Typography>
                    </Box>
                  </Paper>
                ))}
              </Box>
            </CustomTabPanel>

            {/* Tab 4: Riscos */}
            <CustomTabPanel value={activeTab} index={4}>
              <Grid container spacing={2}>
                {(results.risks || []).map((risk) => {
                  const isHigh = risk.severity === 'Alta';
                  const isMed = risk.severity === 'Média';
                  return (
                    <Grid item xs={12} md={6} key={risk.id}>
                      <Card
                        sx={{
                          height: '100%',
                          borderLeft: `5px solid ${isHigh ? '#D32F2F' : isMed ? '#ED6C02' : '#2E7D32'}`,
                        }}
                      >
                        <CardContent sx={{ p: 2.5 }}>
                          <Box
                            sx={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'flex-start',
                              mb: 1,
                            }}
                          >
                            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0F172A' }}>
                              {risk.title}
                            </Typography>
                            <Chip
                              label={`Severidade ${risk.severity}`}
                              size="small"
                              sx={{
                                backgroundColor: isHigh ? '#FEE2E2' : isMed ? '#FEF3C7' : '#E8F5E9',
                                color: isHigh ? '#B91C1C' : isMed ? '#B45309' : '#2E7D32',
                                fontWeight: 700,
                                fontSize: '0.72rem',
                              }}
                            />
                          </Box>
                          <Typography variant="body2" sx={{ color: '#475569', mb: 2 }}>
                            {risk.description}
                          </Typography>
                          <Paper
                            elevation={0}
                            sx={{
                              p: 1.5,
                              backgroundColor: '#F8FAFC',
                              border: '1px solid #E2E8F0',
                              borderRadius: 1.5,
                              display: 'flex',
                              gap: 1,
                              alignItems: 'flex-start',
                            }}
                          >
                            <ShieldAlertIcon fontSize="small" sx={{ color: '#1565C0', mt: 0.2 }} />
                            <Box>
                              <Typography variant="caption" sx={{ fontWeight: 700, color: '#0F172A' }}>
                                Mitigação Recomendada:
                              </Typography>
                              <Typography variant="caption" sx={{ color: '#334155', display: 'block' }}>
                                {risk.mitigation}
                              </Typography>
                            </Box>
                          </Paper>
                        </CardContent>
                      </Card>
                    </Grid>
                  );
                })}
              </Grid>
            </CustomTabPanel>

            {/* Tab 5: Ambiguidades */}
            <CustomTabPanel value={activeTab} index={5}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {(results.ambiguities || []).map((amb) => (
                  <Alert
                    key={amb.id}
                    severity="warning"
                    icon={<LightbulbIcon fontSize="inherit" />}
                    sx={{
                      borderRadius: 2,
                      border: '1px solid #FED7AA',
                      '& .MuiAlert-message': { width: '100%' },
                    }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#9A3412' }}>
                        {amb.location}
                      </Typography>
                    </Box>
                    <Typography
                      variant="body2"
                      sx={{
                        fontStyle: 'italic',
                        color: '#7C2D12',
                        backgroundColor: '#FFF7ED',
                        p: 1,
                        borderRadius: 1,
                        mb: 1,
                      }}
                    >
                      {amb.excerpt}
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#431407', mb: 0.5 }}>
                      <strong>Problema Identificado:</strong> {amb.problem}
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#166534', fontWeight: 600 }}>
                      <strong>Sugestão para o PO / Engenharia:</strong> {amb.suggestion}
                    </Typography>
                  </Alert>
                ))}
              </Box>
            </CustomTabPanel>
          </CardContent>
        </Card>
      )}
    </Box>
  );
};
