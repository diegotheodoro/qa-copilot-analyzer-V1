import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  Chip,
  LinearProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Add as AddIcon,
  Refresh as RefreshIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Schedule as ScheduleIcon,
  Bookmark as BookmarkIcon,
  Edit as EditIcon,
} from '@mui/icons-material';
import { useSnackbar } from 'notistack';
import { api } from '../api/client';
import { TraceabilityItem } from '../types';

const initialTraceabilityData: TraceabilityItem[] = [
  {
    id: 'tr-001',
    requirementCode: 'REQ-PIX-01',
    requirementDescription: 'Geração de QR Code Dinâmico com expiração parametrizada',
    acceptanceCriteria: 'Dado valor R$ 150,00 e chave Pix, quando solicitar cobrança, retornar QR Code ativo.',
    testCaseCode: 'TC-PIX-001',
    status: 'Coberto',
  },
  {
    id: 'tr-002',
    requirementCode: 'REQ-PIX-02',
    requirementDescription: 'Notificação de liquidação via Webhook com autenticação mTLS',
    acceptanceCriteria: 'Dado PSP emitir webhook com certificado válido, sistema liquida cobrança.',
    testCaseCode: 'TC-PIX-002',
    status: 'Coberto',
  },
  {
    id: 'tr-003',
    requirementCode: 'REQ-PIX-03',
    requirementDescription: 'Tempo de resposta de geração inferior a 800ms em 99% dos casos',
    acceptanceCriteria: 'Dado 500 requisições simultâneas, quando aferido percentil 95, tempo < 800ms.',
    testCaseCode: 'TC-PIX-004',
    status: 'Em Progresso',
  },
  {
    id: 'tr-004',
    requirementCode: 'REQ-PIX-04',
    requirementDescription: 'Tratamento de estorno imediato em caso de duplicidade na conciliação',
    acceptanceCriteria: 'Dado tentativa de pagamento repetida, sistema rejeita e mantém saldo íntegro.',
    testCaseCode: 'TC-PIX-003',
    status: 'Coberto',
  },
  {
    id: 'tr-005',
    requirementCode: 'REQ-PIX-05',
    requirementDescription: 'Interface de extrato deve permitir filtrar pagamentos por identificador E2E',
    acceptanceCriteria: 'Dado busca por ID E2E, exibir detalhamento completo da transação.',
    testCaseCode: 'TC-PIX-005',
    status: 'Coberto',
  },
  {
    id: 'tr-006',
    requirementCode: 'REQ-PIX-06',
    requirementDescription: 'Envio de comprovante em PDF assinado digitalmente por e-mail',
    acceptanceCriteria: 'Dado liquidação confirmada, gerar e disparar PDF com hash SHA-256.',
    testCaseCode: 'Pendente',
    status: 'Sem Cobertura',
  },
  {
    id: 'tr-007',
    requirementCode: 'REQ-PIX-07',
    requirementDescription: 'Suporte a chaves Pix no formato EVP (chave aleatória)',
    acceptanceCriteria: 'Dado cadastro de chave UUID v4, validar formato e registrar com sucesso.',
    testCaseCode: 'TC-PIX-009',
    status: 'Mapeado',
  },
];

export const TraceabilityPage: React.FC = () => {
  const { enqueueSnackbar } = useSnackbar();

  const [items, setItems] = useState<TraceabilityItem[]>(initialTraceabilityData);
  const [loading, setLoading] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchFilter, setSearchFilter] = useState<string>('');

  // Dialog State
  const [dialogOpen, setDialogOpen] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<Partial<TraceabilityItem>>({});

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getTraceability();
      setItems(data.length > 0 ? data : initialTraceabilityData);
    } catch {
      setItems(initialTraceabilityData);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Statistics calculation
  const total = items.length;
  const covered = items.filter((i) => i.status === 'Coberto').length;
  const inProgress = items.filter((i) => i.status === 'Em Progresso').length;
  const mapped = items.filter((i) => i.status === 'Mapeado').length;
  const uncovered = items.filter((i) => i.status === 'Sem Cobertura').length;
  const coveragePercent = total > 0 ? Math.round((covered / total) * 100) : 0;

  const handleSave = async () => {
    if (!editingItem.requirementCode || !editingItem.acceptanceCriteria) {
      enqueueSnackbar('Preencha os campos obrigatórios.', { variant: 'warning' });
      return;
    }

    try {
      if (editingItem.id) {
        await api.updateTraceability(editingItem.id, editingItem);
        setItems((prev) =>
          prev.map((it) => (it.id === editingItem.id ? ({ ...it, ...editingItem } as TraceabilityItem) : it))
        );
        enqueueSnackbar('Mapeamento atualizado com sucesso!', { variant: 'success' });
      } else {
        const created = await api.createTraceability(editingItem);
        setItems((prev) => [created, ...prev]);
        enqueueSnackbar('Novo mapeamento criado com sucesso!', { variant: 'success' });
      }
    } catch {
      // Local fallback
      if (editingItem.id) {
        setItems((prev) =>
          prev.map((it) => (it.id === editingItem.id ? ({ ...it, ...editingItem } as TraceabilityItem) : it))
        );
        enqueueSnackbar('Mapeamento atualizado!', { variant: 'success' });
      } else {
        const newItem: TraceabilityItem = {
          id: `tr-${Date.now()}`,
          requirementCode: editingItem.requirementCode || 'REQ-NOVO',
          requirementDescription: editingItem.requirementDescription || '',
          acceptanceCriteria: editingItem.acceptanceCriteria || '',
          testCaseCode: editingItem.testCaseCode || 'Pendente',
          status: editingItem.status || 'Mapeado',
        };
        setItems((prev) => [newItem, ...prev]);
        enqueueSnackbar('Mapeamento registrado!', { variant: 'success' });
      }
    } finally {
      setDialogOpen(false);
    }
  };

  const filteredItems = items.filter((item) => {
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchesSearch =
      item.requirementCode.toLowerCase().includes(searchFilter.toLowerCase()) ||
      item.requirementDescription.toLowerCase().includes(searchFilter.toLowerCase()) ||
      item.testCaseCode.toLowerCase().includes(searchFilter.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const getStatusChip = (status: TraceabilityItem['status']) => {
    switch (status) {
      case 'Coberto':
        return (
          <Chip
            icon={<CheckCircleIcon style={{ fontSize: 13, color: '#2E7D32' }} />}
            label="Coberto"
            size="small"
            sx={{ bgcolor: '#E8F5E9', color: '#2E7D32', fontWeight: 700 }}
          />
        );
      case 'Mapeado':
        return (
          <Chip
            icon={<BookmarkIcon style={{ fontSize: 13, color: '#1565C0' }} />}
            label="Mapeado"
            size="small"
            sx={{ bgcolor: '#EFF6FF', color: '#1565C0', fontWeight: 700 }}
          />
        );
      case 'Em Progresso':
        return (
          <Chip
            icon={<ScheduleIcon style={{ fontSize: 13, color: '#ED6C02' }} />}
            label="Em Progresso"
            size="small"
            sx={{ bgcolor: '#FFF3E0', color: '#ED6C02', fontWeight: 700 }}
          />
        );
      case 'Sem Cobertura':
      default:
        return (
          <Chip
            icon={<CancelIcon style={{ fontSize: 13, color: '#D32F2F' }} />}
            label="Sem Cobertura"
            size="small"
            sx={{ bgcolor: '#FEE2E2', color: '#B91C1C', fontWeight: 700 }}
          />
        );
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Title & Actions */}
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
            Matriz de Rastreabilidade (RTM)
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748B', mt: 0.5 }}>
            Alinhamento ponta a ponta entre requisitos, critérios de aceitação BDD e casos de teste
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={() => {
              setEditingItem({
                status: 'Mapeado',
                testCaseCode: 'TC-',
              });
              setDialogOpen(true);
            }}
            sx={{ fontWeight: 600 }}
          >
            Adicionar Mapeamento
          </Button>
          <Tooltip title="Atualizar dados">
            <IconButton onClick={loadData} sx={{ bgcolor: '#FFFFFF', border: '1px solid #E2E8F0' }}>
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Coverage Summary Card */}
      <Card sx={{ p: 2 }}>
        <CardContent sx={{ p: 1 }}>
          <Grid container spacing={3} alignItems="center">
            <Grid item xs={12} md={4}>
              <Typography variant="subtitle2" sx={{ color: '#64748B', fontWeight: 600 }}>
                COBERTURA GERAL DE TESTES
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, my: 0.5 }}>
                <Typography variant="h3" sx={{ fontWeight: 800, color: '#1565C0' }}>
                  {coveragePercent}%
                </Typography>
                <Typography variant="body2" sx={{ color: '#64748B' }}>
                  ({covered} de {total} requisitos 100% cobertos)
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={coveragePercent}
                sx={{
                  height: 10,
                  borderRadius: 5,
                  bgcolor: '#E2E8F0',
                  '& .MuiLinearProgress-bar': {
                    bgcolor: coveragePercent >= 80 ? '#2E7D32' : coveragePercent >= 50 ? '#ED6C02' : '#D32F2F',
                  },
                }}
              />
            </Grid>

            <Grid item xs={12} md={8}>
              <Grid container spacing={2}>
                <Grid item xs={6} sm={3}>
                  <Paper sx={{ p: 1.5, textAlign: 'center', bgcolor: '#E8F5E9', borderRadius: 2 }}>
                    <Typography variant="h6" sx={{ color: '#2E7D32', fontWeight: 800 }}>
                      {covered}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#475569', fontWeight: 600 }}>
                      Cobertos
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Paper sx={{ p: 1.5, textAlign: 'center', bgcolor: '#EFF6FF', borderRadius: 2 }}>
                    <Typography variant="h6" sx={{ color: '#1565C0', fontWeight: 800 }}>
                      {mapped}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#475569', fontWeight: 600 }}>
                      Mapeados
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Paper sx={{ p: 1.5, textAlign: 'center', bgcolor: '#FFF3E0', borderRadius: 2 }}>
                    <Typography variant="h6" sx={{ color: '#ED6C02', fontWeight: 800 }}>
                      {inProgress}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#475569', fontWeight: 600 }}>
                      Em Progresso
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Paper sx={{ p: 1.5, textAlign: 'center', bgcolor: '#FEE2E2', borderRadius: 2 }}>
                    <Typography variant="h6" sx={{ color: '#B91C1C', fontWeight: 800 }}>
                      {uncovered}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#475569', fontWeight: 600 }}>
                      Sem Cobertura
                    </Typography>
                  </Paper>
                </Grid>
              </Grid>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Filters and Table */}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 2,
              mb: 2.5,
            }}
          >
            <TextField
              size="small"
              placeholder="Filtrar por código de requisito ou caso de teste..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              sx={{ flexGrow: 1, width: { xs: '100%', sm: 'auto' } }}
            />

            <FormControl size="small" sx={{ minWidth: 180, width: { xs: '100%', sm: 'auto' } }}>
              <InputLabel>Status de Rastreabilidade</InputLabel>
              <Select
                value={statusFilter}
                label="Status de Rastreabilidade"
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <MenuItem value="all">Todos os Status</MenuItem>
                <MenuItem value="Coberto">Coberto</MenuItem>
                <MenuItem value="Mapeado">Mapeado</MenuItem>
                <MenuItem value="Em Progresso">Em Progresso</MenuItem>
                <MenuItem value="Sem Cobertura">Sem Cobertura</MenuItem>
              </Select>
            </FormControl>
          </Box>

          <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #E2E8F0' }}>
            <Table>
              <TableHead sx={{ bgcolor: '#F8FAFC' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700, width: 220 }}>Requisito</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Critério de Aceitação (BDD)</TableCell>
                  <TableCell sx={{ fontWeight: 700, width: 160 }}>Caso de Teste</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, width: 150 }}>
                    Status
                  </TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, width: 80 }}>
                    Ações
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredItems.map((row) => (
                  <TableRow key={row.id} hover>
                    <TableCell sx={{ verticalAlign: 'top' }}>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#1565C0' }}>
                        {row.requirementCode}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#475569', display: 'block' }}>
                        {row.requirementDescription}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ verticalAlign: 'top', color: '#1E293B', fontSize: '0.86rem' }}>
                      {row.acceptanceCriteria}
                    </TableCell>
                    <TableCell sx={{ verticalAlign: 'top' }}>
                      <Chip
                        label={row.testCaseCode}
                        size="small"
                        variant={row.testCaseCode === 'Pendente' ? 'outlined' : 'filled'}
                        sx={{
                          fontWeight: 600,
                          bgcolor: row.testCaseCode === 'Pendente' ? 'transparent' : '#EFF6FF',
                          color: row.testCaseCode === 'Pendente' ? '#94A3B8' : '#1565C0',
                        }}
                      />
                    </TableCell>
                    <TableCell align="center" sx={{ verticalAlign: 'top' }}>
                      {getStatusChip(row.status)}
                    </TableCell>
                    <TableCell align="center" sx={{ verticalAlign: 'top' }}>
                      <Tooltip title="Editar Mapeamento">
                        <IconButton
                          size="small"
                          onClick={() => {
                            setEditingItem(row);
                            setDialogOpen(true);
                          }}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* Dialog Add/Edit Mapping */}
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, p: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          {editingItem.id ? 'Editar Mapeamento' : 'Novo Mapeamento de Rastreabilidade'}
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField
              label="Código do Requisito (ex: REQ-001)"
              value={editingItem.requirementCode || ''}
              onChange={(e) => setEditingItem({ ...editingItem, requirementCode: e.target.value })}
              fullWidth
              size="small"
              required
            />
            <TextField
              label="Descrição Resumida do Requisito"
              value={editingItem.requirementDescription || ''}
              onChange={(e) =>
                setEditingItem({ ...editingItem, requirementDescription: e.target.value })
              }
              fullWidth
              multiline
              rows={2}
              size="small"
            />
            <TextField
              label="Critério de Aceitação BDD"
              value={editingItem.acceptanceCriteria || ''}
              onChange={(e) =>
                setEditingItem({ ...editingItem, acceptanceCriteria: e.target.value })
              }
              fullWidth
              multiline
              rows={3}
              size="small"
              required
            />
            <TextField
              label="Caso de Teste Vinculado (ex: TC-001)"
              value={editingItem.testCaseCode || ''}
              onChange={(e) => setEditingItem({ ...editingItem, testCaseCode: e.target.value })}
              fullWidth
              size="small"
            />
            <FormControl fullWidth size="small">
              <InputLabel>Status</InputLabel>
              <Select
                value={editingItem.status || 'Mapeado'}
                label="Status"
                onChange={(e) =>
                  setEditingItem({
                    ...editingItem,
                    status: e.target.value as TraceabilityItem['status'],
                  })
                }
              >
                <MenuItem value="Coberto">Coberto</MenuItem>
                <MenuItem value="Mapeado">Mapeado</MenuItem>
                <MenuItem value="Em Progresso">Em Progresso</MenuItem>
                <MenuItem value="Sem Cobertura">Sem Cobertura</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDialogOpen(false)}>Cancelar</Button>
          <Button variant="contained" color="primary" onClick={handleSave}>
            Salvar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
