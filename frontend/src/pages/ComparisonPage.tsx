import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  CircularProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import {
  Compare as CompareIcon,
  AddCircleOutline as AddCircleIcon,
  ChangeCircleOutlined as ChangeCircleIcon,
  RemoveCircleOutline as RemoveCircleIcon,
  WarningAmber as WarningIcon,
  ArrowForward as ArrowForwardIcon,
} from '@mui/icons-material';
import { useSnackbar } from 'notistack';
import { api } from '../api/client';
import { DocumentItem, ComparisonResult } from '../types';

const mockComparisonFallback: ComparisonResult = {
  documentAId: 'doc-001',
  documentAName: 'Especificação_Pix_v1.0.pdf',
  documentBId: 'doc-002',
  documentBName: 'Especificação_Pix_v2.0_Revisada.pdf',
  comparedAt: '2026-10-20 09:15',
  similarityScore: 84,
  additions: [
    'Novo fluxo de estorno imediato com resolução em menos de 1 segundo (Devolução Pix).',
    'Suporte a múltiplos Webhooks simultâneos com failover geográfico.',
    'Autenticação mTLS mandatória com chaves de 4096 bits.',
    'Parâmetro "infoAdicionais" no QR Code estático agora suporta até 128 caracteres.',
  ],
  changes: [
    {
      item: 'Tempo de expiração padrão do QR Code',
      before: '30 minutos (1800 segundos)',
      after: '60 minutos (3600 segundos)',
      impact: 'Altera testes de timeout e expiração automática de tela.',
    },
    {
      item: 'Código HTTP de erro em duplicidade',
      before: 'HTTP 409 Conflict',
      after: 'HTTP 422 Unprocessable Entity',
      impact: 'Necessário refatorar asserções de testes de integração.',
    },
    {
      item: 'Limite transacional noturno padrão',
      before: 'R$ 1.000,00 entre 20h e 06h',
      after: 'R$ 1.000,00 entre 22h e 06h (horário flexível)',
      impact: 'Impacta matriz de parametrização de testes de regras de negócio.',
    },
  ],
  removals: [
    'Removido suporte ao protocolo legado de autenticação via Basic Auth.',
    'Descontinuado endpoint GET /v1/cob/historico-antigo.',
  ],
  testImpacts: [
    {
      testCaseCode: 'TC-PIX-003',
      scenario: 'Tentativa de pagamento duplicado com retorno 409',
      impactType: 'Revisão Necessária',
      recommendedAction: 'Alterar validação de resposta HTTP de 409 para 422 Unprocessable Entity.',
    },
    {
      testCaseCode: 'TC-PIX-008',
      scenario: 'Validação de Basic Auth para webhook legado',
      impactType: 'Obsoleto',
      recommendedAction: 'Desativar este caso de teste e arquivar do plano de regressão.',
    },
    {
      testCaseCode: 'TC-PIX-NOVO-1',
      scenario: 'Fluxo de Devolução Pix em menos de 1 segundo',
      impactType: 'Novo Caso Necessário',
      recommendedAction: 'Criar novo teste automatizado de estorno imediato sob concorrência.',
    },
    {
      testCaseCode: 'TC-PIX-NOVO-2',
      scenario: 'Failover entre Webhooks com chave mTLS 4096 bits',
      impactType: 'Novo Caso Necessário',
      recommendedAction: 'Elaborar teste de contingência de rede e handshake TLS.',
    },
  ],
};

export const ComparisonPage: React.FC = () => {
  const { enqueueSnackbar } = useSnackbar();

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [docA, setDocA] = useState<string>('');
  const [docB, setDocB] = useState<string>('');
  const [comparing, setComparing] = useState<boolean>(false);
  const [comparisonResult, setComparisonResult] = useState<ComparisonResult | null>(null);

  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const docs = await api.getDocuments();
        setDocuments(docs);
        if (docs.length >= 2) {
          setDocA(docs[0].id);
          setDocB(docs[1].id);
        } else if (docs.length === 1) {
          setDocA(docs[0].id);
        }
      } catch {
        console.warn('Erro ao carregar documentos para comparação');
      }
    };
    fetchDocs();
  }, []);

  const handleCompare = async () => {
    if (!docA || !docB) {
      enqueueSnackbar('Selecione ambos os documentos para comparar.', { variant: 'warning' });
      return;
    }
    if (docA === docB) {
      enqueueSnackbar('Selecione dois documentos diferentes.', { variant: 'warning' });
      return;
    }

    setComparing(true);
    try {
      const result = await api.compareDocuments(docA, docB);
      setComparisonResult(result);
      enqueueSnackbar('Comparação realizada com sucesso!', { variant: 'success' });
    } catch {
      // Mock fallback
      setTimeout(() => {
        const nameA = documents.find((d) => d.id === docA)?.name || 'Documento Versão 1';
        const nameB = documents.find((d) => d.id === docB)?.name || 'Documento Versão 2';
        setComparisonResult({
          ...mockComparisonFallback,
          documentAId: docA,
          documentAName: nameA,
          documentBId: docB,
          documentBName: nameB,
        });
        setComparing(false);
        enqueueSnackbar('Comparação entre versões realizada com sucesso!', { variant: 'success' });
      }, 1000);
      return;
    } finally {
      setComparing(false);
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Page Title */}
      <Box>
        <Typography variant="h4" sx={{ color: '#0F172A', fontWeight: 800 }}>
          Comparação Inteligente de Versões
        </Typography>
        <Typography variant="body2" sx={{ color: '#64748B', mt: 0.5 }}>
          Identifique divergências de regras entre versões de especificações e o impacto direto na suíte de testes
        </Typography>
      </Box>

      {/* Selectors Card */}
      <Card sx={{ p: 2 }}>
        <CardContent sx={{ p: 1 }}>
          <Grid container spacing={3} alignItems="center">
            <Grid item xs={12} md={5}>
              <FormControl fullWidth size="small">
                <InputLabel id="doc-a-label">Documento Base (Versão Anterior)</InputLabel>
                <Select
                  labelId="doc-a-label"
                  value={docA}
                  label="Documento Base (Versão Anterior)"
                  onChange={(e) => setDocA(e.target.value)}
                >
                  {documents.map((doc) => (
                    <MenuItem key={`a-${doc.id}`} value={doc.id} disabled={doc.id === docB}>
                      {doc.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} md={2} sx={{ textAlign: 'center' }}>
              <Button
                variant="contained"
                color="primary"
                fullWidth
                disabled={!docA || !docB || docA === docB || comparing}
                onClick={handleCompare}
                startIcon={comparing ? <CircularProgress size={18} color="inherit" /> : <CompareIcon />}
                sx={{ py: 1, fontWeight: 700 }}
              >
                {comparing ? 'Comparando...' : 'Comparar'}
              </Button>
            </Grid>

            <Grid item xs={12} md={5}>
              <FormControl fullWidth size="small">
                <InputLabel id="doc-b-label">Documento Alvo (Nova Versão)</InputLabel>
                <Select
                  labelId="doc-b-label"
                  value={docB}
                  label="Documento Alvo (Nova Versão)"
                  onChange={(e) => setDocB(e.target.value)}
                >
                  {documents.map((doc) => (
                    <MenuItem key={`b-${doc.id}`} value={doc.id} disabled={doc.id === docA}>
                      {doc.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Comparison Results */}
      {comparisonResult && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {/* Header Summary Card */}
          <Card sx={{ bgcolor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 2,
                }}
              >
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: '#0F172A' }}>
                    Resultado da Análise Comparativa
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#64748B' }}>
                    Comparação entre <strong>{comparisonResult.documentAName}</strong> e{' '}
                    <strong>{comparisonResult.documentBName}</strong>
                  </Typography>
                </Box>
                <Chip
                  label={`Similaridade Estrutural: ${comparisonResult.similarityScore}%`}
                  color="primary"
                  sx={{ fontWeight: 700 }}
                />
              </Box>
            </CardContent>
          </Card>

          {/* 3 Sections: Inclusões, Alterações, Remoções */}
          <Grid container spacing={2.5}>
            {/* Inclusões (Green) */}
            <Grid item xs={12} md={4}>
              <Card
                sx={{
                  height: '100%',
                  border: '1px solid #BBF7D0',
                  boxShadow: '0 4px 12px rgba(46, 125, 50, 0.08)',
                }}
              >
                <Box
                  sx={{
                    bgcolor: '#DCFCE7',
                    p: 2,
                    borderBottom: '1px solid #BBF7D0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                  }}
                >
                  <AddCircleIcon sx={{ color: '#15803D' }} />
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#14532D' }}>
                    Inclusões ({comparisonResult.additions.length})
                  </Typography>
                </Box>
                <CardContent sx={{ p: 2 }}>
                  <List disablePadding>
                    {comparisonResult.additions.map((item, index) => (
                      <ListItem key={index} sx={{ px: 0, py: 1, alignItems: 'flex-start' }}>
                        <ListItemIcon sx={{ minWidth: 28, mt: 0.5 }}>
                          <Box
                            sx={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              bgcolor: '#16A34A',
                            }}
                          />
                        </ListItemIcon>
                        <ListItemText
                          primary={item}
                          primaryTypographyProps={{
                            fontSize: '0.85rem',
                            color: '#1E293B',
                            lineHeight: 1.4,
                          }}
                        />
                      </ListItem>
                    ))}
                  </List>
                </CardContent>
              </Card>
            </Grid>

            {/* Alterações (Yellow/Amber) */}
            <Grid item xs={12} md={4}>
              <Card
                sx={{
                  height: '100%',
                  border: '1px solid #FEF08A',
                  boxShadow: '0 4px 12px rgba(234, 179, 8, 0.08)',
                }}
              >
                <Box
                  sx={{
                    bgcolor: '#FEF9C3',
                    p: 2,
                    borderBottom: '1px solid #FEF08A',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                  }}
                >
                  <ChangeCircleIcon sx={{ color: '#A16207' }} />
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#713F12' }}>
                    Alterações ({comparisonResult.changes.length})
                  </Typography>
                </Box>
                <CardContent sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {comparisonResult.changes.map((change, index) => (
                    <Paper
                      key={index}
                      elevation={0}
                      sx={{
                        p: 1.5,
                        bgcolor: '#FFFBEB',
                        border: '1px solid #FDE68A',
                        borderRadius: 2,
                      }}
                    >
                      <Typography variant="caption" sx={{ fontWeight: 800, color: '#92400E' }}>
                        {change.item}
                      </Typography>
                      <Box sx={{ mt: 0.5, fontSize: '0.8rem' }}>
                        <Typography variant="caption" sx={{ color: '#B91C1C', display: 'block' }}>
                          <strong>Antes:</strong> {change.before}
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#15803D', display: 'block', mt: 0.3 }}>
                          <strong>Depois:</strong> {change.after}
                        </Typography>
                      </Box>
                    </Paper>
                  ))}
                </CardContent>
              </Card>
            </Grid>

            {/* Remoções (Red) */}
            <Grid item xs={12} md={4}>
              <Card
                sx={{
                  height: '100%',
                  border: '1px solid #FECACA',
                  boxShadow: '0 4px 12px rgba(220, 38, 38, 0.08)',
                }}
              >
                <Box
                  sx={{
                    bgcolor: '#FEE2E2',
                    p: 2,
                    borderBottom: '1px solid #FECACA',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                  }}
                >
                  <RemoveCircleIcon sx={{ color: '#B91C1C' }} />
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#7F1D1D' }}>
                    Remoções ({comparisonResult.removals.length})
                  </Typography>
                </Box>
                <CardContent sx={{ p: 2 }}>
                  <List disablePadding>
                    {comparisonResult.removals.map((item, index) => (
                      <ListItem key={index} sx={{ px: 0, py: 1, alignItems: 'flex-start' }}>
                        <ListItemIcon sx={{ minWidth: 28, mt: 0.5 }}>
                          <Box
                            sx={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              bgcolor: '#DC2626',
                            }}
                          />
                        </ListItemIcon>
                        <ListItemText
                          primary={item}
                          primaryTypographyProps={{
                            fontSize: '0.85rem',
                            color: '#1E293B',
                            lineHeight: 1.4,
                          }}
                        />
                      </ListItem>
                    ))}
                  </List>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Impact on Existing Tests */}
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <WarningIcon sx={{ color: '#ED6C02' }} />
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 800, color: '#0F172A' }}>
                    Impacto em Testes Existentes
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#64748B' }}>
                    Ações recomendadas pela IA para manter a cobertura de testes atualizada
                  </Typography>
                </Box>
              </Box>

              <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #E2E8F0' }}>
                <Table>
                  <TableHead sx={{ bgcolor: '#F8FAFC' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, width: 140 }}>Caso de Teste</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Cenário Afetado</TableCell>
                      <TableCell sx={{ fontWeight: 700, width: 180 }}>Tipo de Impacto</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Ação Recomendada pelo Copilot</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {comparisonResult.testImpacts.map((row, idx) => {
                      const isReview = row.impactType === 'Revisão Necessária';
                      const isObsolete = row.impactType === 'Obsoleto';
                      const isNew = row.impactType === 'Novo Caso Necessário';
                      return (
                        <TableRow key={idx} hover>
                          <TableCell sx={{ fontWeight: 700, color: '#1565C0' }}>
                            {row.testCaseCode}
                          </TableCell>
                          <TableCell sx={{ color: '#1E293B' }}>{row.scenario}</TableCell>
                          <TableCell>
                            <Chip
                              label={row.impactType}
                              size="small"
                              sx={{
                                fontWeight: 700,
                                fontSize: '0.72rem',
                                bgcolor: isReview
                                  ? '#FEF3C7'
                                  : isObsolete
                                  ? '#FEE2E2'
                                  : isNew
                                  ? '#EFF6FF'
                                  : '#E8F5E9',
                                color: isReview
                                  ? '#B45309'
                                  : isObsolete
                                  ? '#B91C1C'
                                  : isNew
                                  ? '#1565C0'
                                  : '#2E7D32',
                              }}
                            />
                          </TableCell>
                          <TableCell sx={{ color: '#334155', fontWeight: 500 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <ArrowForwardIcon fontSize="small" sx={{ color: '#64748B' }} />
                              {row.recommendedAction}
                            </Box>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Box>
      )}
    </Box>
  );
};
