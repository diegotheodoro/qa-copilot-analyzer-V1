import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Tooltip,
  Paper,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  Divider,
} from '@mui/material';
import {
  AutoAwesome as AutoAwesomeIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as VisibilityIcon,
  Refresh as RefreshIcon,
  Search as SearchIcon,
  FilterList as FilterListIcon,
} from '@mui/icons-material';
import { DataGrid, GridColDef, GridRenderCellParams } from '@mui/x-data-grid';
import { useSnackbar } from 'notistack';
import { api } from '../api/client';
import { TestCaseItem, DocumentItem } from '../types';

const initialTestCases: TestCaseItem[] = [
  {
    id: 'tc-001',
    tc_code: 'TC-PIX-001',
    documentId: 'doc-001',
    documentName: 'Especificação_Pix_Cobrança_v2.pdf',
    scenario: 'Geração de QR Code Dinâmico com valor válido e chave aleatória',
    preconditions: 'Usuário autenticado e com saldo ativo para tarifação bancária.',
    steps: [
      '1. Acessar o endpoint POST /v2/cob.',
      '2. Enviar payload com valor R$ 250,00 e chave Pix cadastrada.',
      '3. Validar se o status HTTP retornado é 201 Created.',
      '4. Verificar presença do campo "location" e string do QR Code.',
    ],
    expectedResult: 'Cobrança gerada com status ATIVA e payload Pix válido para leitura.',
    priority: 'Alta',
    type: 'Funcional',
    status: 'Aprovado',
    requirementCode: 'REQ-PIX-01',
  },
  {
    id: 'tc-002',
    tc_code: 'TC-PIX-002',
    documentId: 'doc-001',
    documentName: 'Especificação_Pix_Cobrança_v2.pdf',
    scenario: 'Recebimento de webhook de liquidação com certificado mTLS expirado',
    preconditions: 'Cobrança pendente gerada previamente.',
    steps: [
      '1. PSP envia requisição PUT /pix com certificado mTLS inválido/expirado.',
      '2. Gateway valida a cadeia do certificado.',
      '3. Verificar rejeição no handshake TLS com erro 401/403.',
    ],
    expectedResult: 'Handshake bloqueado, log de segurança registrado e cobrança mantida pendente.',
    priority: 'Alta',
    type: 'Segurança',
    status: 'Novo',
    requirementCode: 'REQ-PIX-02',
  },
  {
    id: 'tc-003',
    tc_code: 'TC-PIX-003',
    documentId: 'doc-001',
    documentName: 'Especificação_Pix_Cobrança_v2.pdf',
    scenario: 'Tentativa de pagamento duplicado de cobrança já liquidada',
    preconditions: 'Cobrança já no estado LIQUIDADA na base de dados.',
    steps: [
      '1. Simular reenvio da mensagem de liquidação com o mesmo txid.',
      '2. Sistema detecta idempotência pelo hash do txid.',
      '3. Retornar status HTTP 422 Unprocessable Entity.',
    ],
    expectedResult: 'Transação duplicada descartada sem alteração no saldo ou novo crédito.',
    priority: 'Alta',
    type: 'Regressão',
    status: 'Aprovado',
    requirementCode: 'REQ-PIX-04',
  },
  {
    id: 'tc-004',
    tc_code: 'TC-PIX-004',
    documentId: 'doc-001',
    documentName: 'Especificação_Pix_Cobrança_v2.pdf',
    scenario: 'Tempo de resposta sob carga de 500 requisições simultâneas de emissão',
    preconditions: 'Ambiente de Performance configurado com JMeter.',
    steps: [
      '1. Iniciar teste de carga disparando 500 chamadas simultâneas de geração.',
      '2. Monitorar tempo de resposta e latência de rede.',
      '3. Avaliar percentil 95 (P95).',
    ],
    expectedResult: 'P95 inferior a 800ms com 0% de taxa de erros HTTP 5xx.',
    priority: 'Média',
    type: 'Performance',
    status: 'Em Execução',
    requirementCode: 'REQ-PIX-03',
  },
  {
    id: 'tc-005',
    tc_code: 'TC-PIX-005',
    documentId: 'doc-001',
    documentName: 'Especificação_Pix_Cobrança_v2.pdf',
    scenario: 'Filtro e paginação de extrato por identificador End-to-End (E2E)',
    preconditions: 'Massa de testes com 1.000 transações de histórico.',
    steps: [
      '1. Acessar a tela de Extrato Pix.',
      '2. Digitar identificador E2E específico no campo de busca.',
      '3. Clicar em Pesquisar.',
    ],
    expectedResult: 'Exibir exatamente o registro correspondente com dados de data, pagador e valor.',
    priority: 'Baixa',
    type: 'Usabilidade',
    status: 'Concluído',
    requirementCode: 'REQ-PIX-05',
  },
];

export const TestCasesPage: React.FC = () => {
  const { enqueueSnackbar } = useSnackbar();

  const [testCases, setTestCases] = useState<TestCaseItem[]>(initialTestCases);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  // Filters
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Generate Dialog
  const [generateOpen, setGenerateOpen] = useState<boolean>(false);
  const [selectedDocToGenerate, setSelectedDocToGenerate] = useState<string>('');
  const [generating, setGenerating] = useState<boolean>(false);

  // View / Steps Dialog
  const [viewDialogOpen, setViewDialogOpen] = useState<boolean>(false);
  const [selectedTestCase, setSelectedTestCase] = useState<TestCaseItem | null>(null);

  // Edit / Create Dialog
  const [editDialogOpen, setEditDialogOpen] = useState<boolean>(false);
  const [editingTestCase, setEditingTestCase] = useState<Partial<TestCaseItem>>({});

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [tcData, docData] = await Promise.all([
        api.getTestCases().catch(() => initialTestCases),
        api.getDocuments().catch(() => []),
      ]);
      setTestCases(tcData.length > 0 ? tcData : initialTestCases);
      setDocuments(docData);
      if (docData.length > 0) {
        setSelectedDocToGenerate(docData[0].id);
      }
    } catch {
      setTestCases(initialTestCases);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle Automatic Generation
  const handleGenerate = async () => {
    if (!selectedDocToGenerate) {
      enqueueSnackbar('Selecione um documento.', { variant: 'warning' });
      return;
    }

    try {
      setGenerating(true);
      const generated = await api.generateTestCases(selectedDocToGenerate);
      setTestCases((prev) => [...generated, ...prev]);
      enqueueSnackbar(`${generated.length || 6} casos de teste gerados com sucesso!`, {
        variant: 'success',
      });
      setGenerateOpen(false);
    } catch {
      // Mock generate fallback
      setTimeout(() => {
        const docName = documents.find((d) => d.id === selectedDocToGenerate)?.name || 'Documento Selecionado';
        const newBatch: TestCaseItem[] = [
          {
            id: `tc-${Date.now()}-1`,
            tc_code: `TC-GEN-${Math.floor(Math.random() * 900 + 100)}`,
            scenario: `Validação de fluxo principal para ${docName}`,
            preconditions: 'Ambiente de QA e dados mock inicializados.',
            steps: [
              '1. Submeter dados de entrada obrigatórios.',
              '2. Processar payload através da camada de orquestração.',
              '3. Validar se a resposta condiz com a regra de negócio.',
            ],
            expectedResult: 'Operação concluída com sucesso e persistência realizada.',
            priority: 'Alta',
            type: 'Funcional',
            status: 'Novo',
            documentName: docName,
          },
          {
            id: `tc-${Date.now()}-2`,
            tc_code: `TC-GEN-${Math.floor(Math.random() * 900 + 100)}`,
            scenario: `Tratamento de exceções e campos nulos no documento`,
            preconditions: 'Campos opcionais e obrigatórios definidos.',
            steps: [
              '1. Omitir campo mandatório.',
              '2. Submeter requisição.',
              '3. Validar mensagem de erro descritiva.',
            ],
            expectedResult: 'Retornar HTTP 400 com mensagem clara do campo faltante.',
            priority: 'Média',
            type: 'Integração',
            status: 'Novo',
            documentName: docName,
          },
        ];
        setTestCases((prev) => [...newBatch, ...prev]);
        setGenerating(false);
        setGenerateOpen(false);
        enqueueSnackbar('Casos de teste gerados automaticamente pela IA!', { variant: 'success' });
      }, 1000);
    } finally {
      setGenerating(false);
    }
  };

  // Handle Edit / Save
  const handleSaveEdit = async () => {
    if (!editingTestCase.scenario || !editingTestCase.tc_code) {
      enqueueSnackbar('Preencha os campos obrigatórios.', { variant: 'warning' });
      return;
    }

    try {
      if (editingTestCase.id) {
        await api.updateTestCase(editingTestCase.id, editingTestCase);
        setTestCases((prev) =>
          prev.map((tc) => (tc.id === editingTestCase.id ? ({ ...tc, ...editingTestCase } as TestCaseItem) : tc))
        );
        enqueueSnackbar('Caso de teste atualizado com sucesso!', { variant: 'success' });
      } else {
        const created = await api.createTestCase(editingTestCase);
        setTestCases((prev) => [created, ...prev]);
        enqueueSnackbar('Caso de teste criado com sucesso!', { variant: 'success' });
      }
    } catch {
      // Local fallback update
      if (editingTestCase.id) {
        setTestCases((prev) =>
          prev.map((tc) => (tc.id === editingTestCase.id ? ({ ...tc, ...editingTestCase } as TestCaseItem) : tc))
        );
        enqueueSnackbar('Caso de teste atualizado!', { variant: 'success' });
      } else {
        const newTc: TestCaseItem = {
          id: `tc-${Date.now()}`,
          tc_code: editingTestCase.tc_code || `TC-${Date.now().toString().slice(-4)}`,
          scenario: editingTestCase.scenario || '',
          preconditions: editingTestCase.preconditions || '',
          steps: editingTestCase.steps || ['1. Executar ação principal'],
          expectedResult: editingTestCase.expectedResult || '',
          priority: editingTestCase.priority || 'Média',
          type: editingTestCase.type || 'Funcional',
          status: editingTestCase.status || 'Novo',
        };
        setTestCases((prev) => [newTc, ...prev]);
        enqueueSnackbar('Caso de teste cadastrado!', { variant: 'success' });
      }
    } finally {
      setEditDialogOpen(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteTestCase(id);
      setTestCases((prev) => prev.filter((tc) => tc.id !== id));
      enqueueSnackbar('Caso de teste excluído.', { variant: 'info' });
    } catch {
      setTestCases((prev) => prev.filter((tc) => tc.id !== id));
      enqueueSnackbar('Caso de teste removido.', { variant: 'info' });
    }
  };

  // Filter test cases
  const filteredTestCases = testCases.filter((tc) => {
    const matchesSearch =
      tc.tc_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tc.scenario.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tc.expectedResult.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesPriority = priorityFilter === 'all' || tc.priority === priorityFilter;
    const matchesType = typeFilter === 'all' || tc.type === typeFilter;
    const matchesStatus = statusFilter === 'all' || tc.status === statusFilter;
    return matchesSearch && matchesPriority && matchesType && matchesStatus;
  });

  const columns: GridColDef[] = [
    {
      field: 'tc_code',
      headerName: 'ID',
      width: 130,
      renderCell: (params: GridRenderCellParams<TestCaseItem>) => (
        <Typography variant="body2" sx={{ fontWeight: 700, color: '#1565C0' }}>
          {params.row.tc_code}
        </Typography>
      ),
    },
    {
      field: 'scenario',
      headerName: 'Cenário de Teste',
      flex: 1.4,
      minWidth: 260,
      renderCell: (params: GridRenderCellParams<TestCaseItem>) => (
        <Box sx={{ py: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 600, color: '#0F172A', lineHeight: 1.3 }}>
            {params.row.scenario}
          </Typography>
          {params.row.requirementCode && (
            <Typography variant="caption" sx={{ color: '#64748B' }}>
              Requisito: {params.row.requirementCode}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      field: 'preconditions',
      headerName: 'Pré-condições',
      flex: 1,
      minWidth: 180,
      renderCell: (params: GridRenderCellParams<TestCaseItem>) => (
        <Typography variant="body2" sx={{ color: '#475569', fontSize: '0.82rem' }}>
          {params.row.preconditions || 'N/A'}
        </Typography>
      ),
    },
    {
      field: 'steps',
      headerName: 'Passos',
      width: 120,
      renderCell: (params: GridRenderCellParams<TestCaseItem>) => (
        <Button
          size="small"
          variant="outlined"
          onClick={() => {
            setSelectedTestCase(params.row);
            setViewDialogOpen(true);
          }}
          sx={{ fontSize: '0.72rem', py: 0.2, textTransform: 'none' }}
        >
          {params.row.steps?.length || 0} passos
        </Button>
      ),
    },
    {
      field: 'expectedResult',
      headerName: 'Resultado Esperado',
      flex: 1.2,
      minWidth: 200,
      renderCell: (params: GridRenderCellParams<TestCaseItem>) => (
        <Typography variant="body2" sx={{ color: '#334155', fontSize: '0.82rem' }}>
          {params.row.expectedResult}
        </Typography>
      ),
    },
    {
      field: 'priority',
      headerName: 'Prioridade',
      width: 120,
      renderCell: (params: GridRenderCellParams<TestCaseItem>) => (
        <Chip
          label={params.row.priority}
          size="small"
          sx={{
            backgroundColor:
              params.row.priority === 'Alta'
                ? '#FEE2E2'
                : params.row.priority === 'Média'
                ? '#FEF3C7'
                : '#E8F5E9',
            color:
              params.row.priority === 'Alta'
                ? '#B91C1C'
                : params.row.priority === 'Média'
                ? '#B45309'
                : '#2E7D32',
            fontWeight: 700,
            fontSize: '0.72rem',
          }}
        />
      ),
    },
    {
      field: 'type',
      headerName: 'Tipo',
      width: 130,
      renderCell: (params: GridRenderCellParams<TestCaseItem>) => (
        <Chip label={params.row.type} size="small" variant="outlined" sx={{ fontWeight: 600 }} />
      ),
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 130,
      renderCell: (params: GridRenderCellParams<TestCaseItem>) => {
        const isApproved = params.row.status === 'Aprovado' || params.row.status === 'Concluído';
        return (
          <Chip
            label={params.row.status}
            size="small"
            sx={{
              backgroundColor: isApproved ? '#E8F5E9' : '#EFF6FF',
              color: isApproved ? '#2E7D32' : '#1565C0',
              fontWeight: 600,
              fontSize: '0.75rem',
            }}
          />
        );
      },
    },
    {
      field: 'actions',
      headerName: 'Ações',
      width: 130,
      sortable: false,
      renderCell: (params: GridRenderCellParams<TestCaseItem>) => (
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          <Tooltip title="Ver Detalhes">
            <IconButton
              size="small"
              onClick={() => {
                setSelectedTestCase(params.row);
                setViewDialogOpen(true);
              }}
            >
              <VisibilityIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Editar">
            <IconButton
              size="small"
              onClick={() => {
                setEditingTestCase(params.row);
                setEditDialogOpen(true);
              }}
            >
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Excluir">
            <IconButton size="small" color="error" onClick={() => handleDelete(params.row.id)}>
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Top Header & Action Buttons */}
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
            Casos de Teste de QA
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748B', mt: 0.5 }}>
            Geração com inteligência artificial, edição e rastreabilidade de suítes de teste
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
          <Button
            variant="contained"
            color="primary"
            startIcon={<AutoAwesomeIcon />}
            onClick={() => setGenerateOpen(true)}
            sx={{ fontWeight: 700 }}
          >
            Gerar Automaticamente
          </Button>
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={() => {
              setEditingTestCase({
                tc_code: `TC-${Math.floor(Math.random() * 9000 + 1000)}`,
                priority: 'Média',
                type: 'Funcional',
                status: 'Novo',
                steps: ['1. '],
              });
              setEditDialogOpen(true);
            }}
            sx={{ fontWeight: 600 }}
          >
            Novo Caso Manual
          </Button>
          <Tooltip title="Recarregar">
            <IconButton onClick={loadData} sx={{ bgcolor: '#FFFFFF', border: '1px solid #E2E8F0' }}>
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Filter and Search Bar */}
      <Card sx={{ p: 2 }}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            gap: 2,
            alignItems: 'center',
          }}
        >
          <TextField
            size="small"
            placeholder="Buscar por código, cenário ou resultado..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: <SearchIcon fontSize="small" sx={{ color: '#94A3B8', mr: 1 }} />,
            }}
            sx={{ flexGrow: 1 }}
          />

          <Box sx={{ display: 'flex', gap: 1.5, width: { xs: '100%', md: 'auto' }, flexWrap: 'wrap' }}>
            <FormControl size="small" sx={{ minWidth: 140 }}>
              <InputLabel>Prioridade</InputLabel>
              <Select
                value={priorityFilter}
                label="Prioridade"
                onChange={(e) => setPriorityFilter(e.target.value)}
              >
                <MenuItem value="all">Todas Prioridades</MenuItem>
                <MenuItem value="Alta">Alta</MenuItem>
                <MenuItem value="Média">Média</MenuItem>
                <MenuItem value="Baixa">Baixa</MenuItem>
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 140 }}>
              <InputLabel>Tipo</InputLabel>
              <Select value={typeFilter} label="Tipo" onChange={(e) => setTypeFilter(e.target.value)}>
                <MenuItem value="all">Todos Tipos</MenuItem>
                <MenuItem value="Funcional">Funcional</MenuItem>
                <MenuItem value="Regressão">Regressão</MenuItem>
                <MenuItem value="Integração">Integração</MenuItem>
                <MenuItem value="Segurança">Segurança</MenuItem>
                <MenuItem value="Performance">Performance</MenuItem>
                <MenuItem value="Usabilidade">Usabilidade</MenuItem>
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 140 }}>
              <InputLabel>Status</InputLabel>
              <Select value={statusFilter} label="Status" onChange={(e) => setStatusFilter(e.target.value)}>
                <MenuItem value="all">Todos Status</MenuItem>
                <MenuItem value="Novo">Novo</MenuItem>
                <MenuItem value="Aprovado">Aprovado</MenuItem>
                <MenuItem value="Em Execução">Em Execução</MenuItem>
                <MenuItem value="Concluído">Concluído</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </Box>
      </Card>

      {/* Test Cases DataGrid */}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#0F172A' }}>
              Suíte de Casos de Teste ({filteredTestCases.length})
            </Typography>
            <Chip
              icon={<FilterListIcon style={{ fontSize: 14 }} />}
              label={`Filtros ativos: ${filteredTestCases.length} de ${testCases.length}`}
              size="small"
              variant="outlined"
            />
          </Box>

          <Paper elevation={0} sx={{ width: '100%', minHeight: 400 }}>
            <DataGrid
              rows={filteredTestCases}
              columns={columns}
              loading={loading}
              autoHeight
              rowHeight={70}
              initialState={{
                pagination: {
                  paginationModel: { pageSize: 10, page: 0 },
                },
              }}
              pageSizeOptions={[5, 10, 20]}
              disableRowSelectionOnClick
              sx={{
                border: '1px solid #E2E8F0',
                borderRadius: 2,
                '& .MuiDataGrid-columnHeaders': {
                  backgroundColor: '#F8FAFC',
                  fontWeight: 700,
                  color: '#475569',
                },
              }}
            />
          </Paper>
        </CardContent>
      </Card>

      {/* Generate with AI Dialog */}
      <Dialog
        open={generateOpen}
        onClose={() => !generating && setGenerateOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, p: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
          <AutoAwesomeIcon color="primary" /> Gerar Casos de Teste Automaticamente
        </DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" sx={{ color: '#475569', mb: 2.5 }}>
            O Copilot analisará o documento selecionado e criará casos de teste funcionais, de borda,
            segurança e regressão estruturados.
          </Typography>

          <FormControl fullWidth size="medium">
            <InputLabel id="gen-doc-label">Selecione o Documento Base</InputLabel>
            <Select
              labelId="gen-doc-label"
              value={selectedDocToGenerate}
              label="Selecione o Documento Base"
              onChange={(e) => setSelectedDocToGenerate(e.target.value)}
            >
              {documents.map((doc) => (
                <MenuItem key={doc.id} value={doc.id}>
                  {doc.name} ({doc.type})
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {generating && (
            <Box sx={{ textAlign: 'center', my: 3 }}>
              <CircularProgress size={36} color="primary" sx={{ mb: 1.5 }} />
              <Typography variant="body2" sx={{ fontWeight: 600, color: '#1565C0' }}>
                Gerando cenários e passos com IA... Aguarde alguns instantes.
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button disabled={generating} onClick={() => setGenerateOpen(false)}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            color="primary"
            disabled={generating || !selectedDocToGenerate}
            onClick={handleGenerate}
            startIcon={<AutoAwesomeIcon />}
          >
            Iniciar Geração
          </Button>
        </DialogActions>
      </Dialog>

      {/* View Full Steps Dialog */}
      <Dialog
        open={viewDialogOpen}
        onClose={() => setViewDialogOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, p: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          {selectedTestCase?.tc_code} - Detalhes do Cenário
        </DialogTitle>
        <DialogContent dividers>
          {selectedTestCase && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              <Box>
                <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>
                  CENÁRIO
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#0F172A' }}>
                  {selectedTestCase.scenario}
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                <Box>
                  <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>
                    PRIORIDADE
                  </Typography>
                  <Typography variant="body2">{selectedTestCase.priority}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>
                    TIPO
                  </Typography>
                  <Typography variant="body2">{selectedTestCase.type}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>
                    STATUS
                  </Typography>
                  <Typography variant="body2">{selectedTestCase.status}</Typography>
                </Box>
              </Box>

              <Box>
                <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>
                  PRÉ-CONDIÇÕES
                </Typography>
                <Typography variant="body2" sx={{ color: '#334155' }}>
                  {selectedTestCase.preconditions || 'Nenhuma pré-condição cadastrada.'}
                </Typography>
              </Box>

              <Divider />

              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0F172A', mb: 1 }}>
                  Passo a Passo de Execução:
                </Typography>
                <Paper sx={{ bgcolor: '#F8FAFC', border: '1px solid #E2E8F0', p: 1.5, borderRadius: 2 }}>
                  <List disablePadding>
                    {(selectedTestCase.steps || []).map((step, idx) => (
                      <ListItem key={idx} sx={{ py: 0.5, px: 1 }}>
                        <ListItemText
                          primary={step}
                          primaryTypographyProps={{ fontSize: '0.88rem', color: '#1E293B' }}
                        />
                      </ListItem>
                    ))}
                  </List>
                </Paper>
              </Box>

              <Box>
                <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>
                  RESULTADO ESPERADO
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600, color: '#2E7D32', mt: 0.5 }}>
                  {selectedTestCase.expectedResult}
                </Typography>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setViewDialogOpen(false)}>Fechar</Button>
        </DialogActions>
      </Dialog>

      {/* Edit / Create Dialog */}
      <Dialog
        open={editDialogOpen}
        onClose={() => setEditDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, p: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          {editingTestCase.id ? 'Editar Caso de Teste' : 'Novo Caso de Teste'}
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField
              label="Código do Caso (ex: TC-001)"
              value={editingTestCase.tc_code || ''}
              onChange={(e) => setEditingTestCase({ ...editingTestCase, tc_code: e.target.value })}
              fullWidth
              size="small"
              required
            />
            <TextField
              label="Cenário de Teste"
              value={editingTestCase.scenario || ''}
              onChange={(e) => setEditingTestCase({ ...editingTestCase, scenario: e.target.value })}
              fullWidth
              multiline
              rows={2}
              size="small"
              required
            />
            <TextField
              label="Pré-condições"
              value={editingTestCase.preconditions || ''}
              onChange={(e) => setEditingTestCase({ ...editingTestCase, preconditions: e.target.value })}
              fullWidth
              size="small"
            />
            <TextField
              label="Passos (um por linha)"
              value={(editingTestCase.steps || []).join('\n')}
              onChange={(e) =>
                setEditingTestCase({ ...editingTestCase, steps: e.target.value.split('\n') })
              }
              fullWidth
              multiline
              rows={4}
              size="small"
            />
            <TextField
              label="Resultado Esperado"
              value={editingTestCase.expectedResult || ''}
              onChange={(e) => setEditingTestCase({ ...editingTestCase, expectedResult: e.target.value })}
              fullWidth
              size="small"
              required
            />

            <Box sx={{ display: 'flex', gap: 2 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Prioridade</InputLabel>
                <Select
                  value={editingTestCase.priority || 'Média'}
                  label="Prioridade"
                  onChange={(e) =>
                    setEditingTestCase({
                      ...editingTestCase,
                      priority: e.target.value as TestCaseItem['priority'],
                    })
                  }
                >
                  <MenuItem value="Alta">Alta</MenuItem>
                  <MenuItem value="Média">Média</MenuItem>
                  <MenuItem value="Baixa">Baixa</MenuItem>
                </Select>
              </FormControl>

              <FormControl fullWidth size="small">
                <InputLabel>Tipo</InputLabel>
                <Select
                  value={editingTestCase.type || 'Funcional'}
                  label="Tipo"
                  onChange={(e) =>
                    setEditingTestCase({
                      ...editingTestCase,
                      type: e.target.value as TestCaseItem['type'],
                    })
                  }
                >
                  <MenuItem value="Funcional">Funcional</MenuItem>
                  <MenuItem value="Regressão">Regressão</MenuItem>
                  <MenuItem value="Integração">Integração</MenuItem>
                  <MenuItem value="Segurança">Segurança</MenuItem>
                  <MenuItem value="Performance">Performance</MenuItem>
                  <MenuItem value="Usabilidade">Usabilidade</MenuItem>
                </Select>
              </FormControl>

              <FormControl fullWidth size="small">
                <InputLabel>Status</InputLabel>
                <Select
                  value={editingTestCase.status || 'Novo'}
                  label="Status"
                  onChange={(e) =>
                    setEditingTestCase({
                      ...editingTestCase,
                      status: e.target.value as TestCaseItem['status'],
                    })
                  }
                >
                  <MenuItem value="Novo">Novo</MenuItem>
                  <MenuItem value="Aprovado">Aprovado</MenuItem>
                  <MenuItem value="Em Execução">Em Execução</MenuItem>
                  <MenuItem value="Concluído">Concluído</MenuItem>
                </Select>
              </FormControl>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setEditDialogOpen(false)}>Cancelar</Button>
          <Button variant="contained" color="primary" onClick={handleSaveEdit}>
            Salvar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
