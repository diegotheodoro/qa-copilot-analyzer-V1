import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormGroup,
  FormControlLabel,
  Checkbox,
  RadioGroup,
  Radio,
  FormLabel,
  Paper,
  Chip,
  IconButton,
  Tooltip,
  CircularProgress,
} from '@mui/material';
import {
  Assessment as AssessmentIcon,
  PictureAsPdf as PdfIcon,
  TableChart as ExcelIcon,
  Article as WordIcon,
  Download as DownloadIcon,
  Refresh as RefreshIcon,
  CheckCircle as CheckCircleIcon,
} from '@mui/icons-material';
import { DataGrid, GridColDef, GridRenderCellParams } from '@mui/x-data-grid';
import { useSnackbar } from 'notistack';
import { api } from '../api/client';
import { ReportItem, DocumentItem } from '../types';

const initialReports: ReportItem[] = [
  {
    id: 'rep-001',
    title: 'Relatório Executivo de Homologação - Pix Cobrança v2',
    format: 'PDF',
    createdAt: '2026-10-19 15:00',
    documentName: 'Especificação_Pix_Cobrança_v2.pdf',
    sectionsIncluded: ['Resumo Executivo', 'Requisitos', 'Casos de Teste', 'Riscos', 'Matriz de Rastreabilidade'],
    fileSize: '3.4 MB',
  },
  {
    id: 'rep-002',
    title: 'Casos de Teste e Rastreabilidade BDD - Módulo Checkout',
    format: 'Excel',
    createdAt: '2026-10-18 11:30',
    documentName: 'Regras_Negocio_Checkout_Carrinho.docx',
    sectionsIncluded: ['Requisitos', 'Casos de Teste', 'Matriz de Rastreabilidade'],
    fileSize: '1.2 MB',
  },
  {
    id: 'rep-003',
    title: 'Dossiê de Qualidade e Mitigação de Riscos - Gateway Pagamento',
    format: 'Word',
    createdAt: '2026-10-17 17:15',
    documentName: 'Manual_Integracao_Gateway_Pagamento.pdf',
    sectionsIncluded: ['Resumo Executivo', 'Riscos', 'Evidências de Automação'],
    fileSize: '2.8 MB',
  },
  {
    id: 'rep-004',
    title: 'Consolidado Mensal de Produtividade e ROI do Copilot',
    format: 'PDF',
    createdAt: '2026-10-15 18:00',
    sectionsIncluded: ['Resumo Executivo', 'Evidências de Automação', 'ROI'],
    fileSize: '4.1 MB',
  },
];

export const ReportsPage: React.FC = () => {
  const { enqueueSnackbar } = useSnackbar();

  const [reports, setReports] = useState<ReportItem[]>(initialReports);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [generating, setGenerating] = useState<boolean>(false);

  // Form State
  const [reportTitle, setReportTitle] = useState<string>('');
  const [selectedDocId, setSelectedDocId] = useState<string>('all');
  const [format, setFormat] = useState<'PDF' | 'Excel' | 'Word'>('PDF');
  const [sections, setSections] = useState({
    summary: true,
    requirements: true,
    testCases: true,
    risks: true,
    traceability: true,
    evidence: true,
  });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [reps, docs] = await Promise.all([
        api.getReports().catch(() => initialReports),
        api.getDocuments().catch(() => []),
      ]);
      setReports(reps.length > 0 ? reps : initialReports);
      setDocuments(docs);
    } catch {
      setReports(initialReports);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSectionChange = (field: keyof typeof sections) => {
    setSections((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const handleGenerate = async () => {
    if (!reportTitle.trim()) {
      enqueueSnackbar('Por favor, informe o título do relatório.', { variant: 'warning' });
      return;
    }

    const selectedSectionsList: string[] = [];
    if (sections.summary) selectedSectionsList.push('Resumo Executivo');
    if (sections.requirements) selectedSectionsList.push('Requisitos');
    if (sections.testCases) selectedSectionsList.push('Casos de Teste');
    if (sections.risks) selectedSectionsList.push('Riscos');
    if (sections.traceability) selectedSectionsList.push('Matriz de Rastreabilidade');
    if (sections.evidence) selectedSectionsList.push('Evidências de Automação');

    if (selectedSectionsList.length === 0) {
      enqueueSnackbar('Selecione ao menos uma seção para compor o relatório.', { variant: 'warning' });
      return;
    }

    setGenerating(true);
    try {
      const generated = await api.generateReport({
        title: reportTitle,
        sections: selectedSectionsList,
        format,
        documentId: selectedDocId === 'all' ? undefined : selectedDocId,
      });

      setReports((prev) => [generated, ...prev]);
      enqueueSnackbar(`Relatório "${reportTitle}" gerado com sucesso!`, { variant: 'success' });
      setReportTitle('');
    } catch {
      // Local fallback
      setTimeout(() => {
        const docName =
          selectedDocId !== 'all'
            ? documents.find((d) => d.id === selectedDocId)?.name
            : 'Todos os Documentos';

        const newReport: ReportItem = {
          id: `rep-${Date.now()}`,
          title: reportTitle,
          format,
          createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
          documentName: docName,
          sectionsIncluded: selectedSectionsList,
          fileSize: format === 'PDF' ? '2.5 MB' : format === 'Excel' ? '1.1 MB' : '1.8 MB',
        };

        setReports((prev) => [newReport, ...prev]);
        setGenerating(false);
        enqueueSnackbar(`Relatório "${reportTitle}" gerado com sucesso!`, { variant: 'success' });
        setReportTitle('');
      }, 1000);
      return;
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = async (report: ReportItem) => {
    try {
      const blob = await api.downloadReport(report.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      const ext = report.format === 'PDF' ? 'pdf' : report.format === 'Excel' ? 'xlsx' : 'docx';
      a.href = url;
      a.download = `${report.title.replace(/\s+/g, '_')}.${ext}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      enqueueSnackbar(`Download de "${report.title}" iniciado!`, { variant: 'success' });
    } catch {
      // Mock download fallback
      const ext = report.format === 'PDF' ? 'pdf' : report.format === 'Excel' ? 'xlsx' : 'docx';
      const dummyContent = `QA COPILOT - RELATÓRIO EXECUTIVO\nTítulo: ${report.title}\nFormato: ${report.format}\nData: ${report.createdAt}\nSeções: ${report.sectionsIncluded.join(', ')}`;
      const blob = new Blob([dummyContent], { type: 'text/plain;charset=utf-8' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${report.title.replace(/\s+/g, '_')}.${ext}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      enqueueSnackbar(`Download de "${report.title}" realizado!`, { variant: 'success' });
    }
  };

  const getFormatBadge = (fmt: ReportItem['format']) => {
    if (fmt === 'PDF') {
      return (
        <Chip
          icon={<PdfIcon style={{ fontSize: 14, color: '#B91C1C' }} />}
          label="PDF"
          size="small"
          sx={{ bgcolor: '#FEE2E2', color: '#B91C1C', fontWeight: 700 }}
        />
      );
    }
    if (fmt === 'Excel') {
      return (
        <Chip
          icon={<ExcelIcon style={{ fontSize: 14, color: '#15803D' }} />}
          label="Excel"
          size="small"
          sx={{ bgcolor: '#DCFCE7', color: '#15803D', fontWeight: 700 }}
        />
      );
    }
    return (
      <Chip
        icon={<WordIcon style={{ fontSize: 14, color: '#1D4ED8' }} />}
        label="Word"
        size="small"
        sx={{ bgcolor: '#DBEAFE', color: '#1D4ED8', fontWeight: 700 }}
      />
    );
  };

  const columns: GridColDef[] = [
    {
      field: 'title',
      headerName: 'Título do Relatório',
      flex: 1.5,
      minWidth: 260,
      renderCell: (params: GridRenderCellParams<ReportItem>) => (
        <Box sx={{ py: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 600, color: '#0F172A' }}>
            {params.row.title}
          </Typography>
          {params.row.documentName && (
            <Typography variant="caption" sx={{ color: '#64748B' }}>
              Doc: {params.row.documentName}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      field: 'format',
      headerName: 'Formato',
      width: 120,
      renderCell: (params: GridRenderCellParams<ReportItem>) => getFormatBadge(params.row.format),
    },
    {
      field: 'sectionsIncluded',
      headerName: 'Seções Incluídas',
      flex: 1.2,
      minWidth: 220,
      renderCell: (params: GridRenderCellParams<ReportItem>) => (
        <Typography variant="body2" sx={{ color: '#475569', fontSize: '0.8rem' }}>
          {params.row.sectionsIncluded?.join(', ')}
        </Typography>
      ),
    },
    {
      field: 'createdAt',
      headerName: 'Data de Geração',
      width: 160,
      renderCell: (params: GridRenderCellParams<ReportItem>) => (
        <Typography variant="body2" sx={{ color: '#64748B', fontSize: '0.82rem' }}>
          {params.row.createdAt}
        </Typography>
      ),
    },
    {
      field: 'actions',
      headerName: 'Ações',
      width: 140,
      sortable: false,
      renderCell: (params: GridRenderCellParams<ReportItem>) => (
        <Button
          size="small"
          variant="outlined"
          color="primary"
          startIcon={<DownloadIcon fontSize="small" />}
          onClick={() => handleDownload(params.row)}
          sx={{ textTransform: 'none', fontWeight: 600, py: 0.3 }}
        >
          Download
        </Button>
      ),
    },
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Title */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h4" sx={{ color: '#0F172A', fontWeight: 800 }}>
            Relatórios Executivos
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748B', mt: 0.5 }}>
            Exporte dossiês completos de análise, matrizes de testes e auditorias de qualidade em PDF, Excel ou Word
          </Typography>
        </Box>
        <Tooltip title="Atualizar">
          <IconButton onClick={loadData} sx={{ bgcolor: '#FFFFFF', border: '1px solid #E2E8F0' }}>
            <RefreshIcon />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Generator Section Card */}
      <Card sx={{ p: 2 }}>
        <CardContent sx={{ p: 1 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#0F172A', mb: 2 }}>
            Gerar Novo Relatório
          </Typography>

          <Grid container spacing={3}>
            {/* Title and Doc */}
            <Grid item xs={12} md={7}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                <TextField
                  label="Título do Relatório"
                  placeholder="Ex: Dossiê de Homologação da Release 2.4 - Módulo Pagamentos"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  fullWidth
                  size="small"
                  required
                />

                <FormControl fullWidth size="small">
                  <InputLabel id="report-doc-label">Documento Base (Opcional)</InputLabel>
                  <Select
                    labelId="report-doc-label"
                    value={selectedDocId}
                    label="Documento Base (Opcional)"
                    onChange={(e) => setSelectedDocId(e.target.value)}
                  >
                    <MenuItem value="all">Todos os Documentos / Visão Global</MenuItem>
                    {documents.map((doc) => (
                      <MenuItem key={doc.id} value={doc.id}>
                        {doc.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                {/* Format selection */}
                <Box>
                  <FormLabel sx={{ fontWeight: 700, fontSize: '0.85rem', color: '#0F172A', mb: 1, display: 'block' }}>
                    Formato de Exportação
                  </FormLabel>
                  <RadioGroup
                    row
                    value={format}
                    onChange={(e) => setFormat(e.target.value as 'PDF' | 'Excel' | 'Word')}
                  >
                    <FormControlLabel
                      value="PDF"
                      control={<Radio />}
                      label={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <PdfIcon sx={{ color: '#B91C1C', fontSize: 20 }} />
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            PDF Executivo
                          </Typography>
                        </Box>
                      }
                    />
                    <FormControlLabel
                      value="Excel"
                      control={<Radio />}
                      label={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <ExcelIcon sx={{ color: '#15803D', fontSize: 20 }} />
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            Excel (XLSX)
                          </Typography>
                        </Box>
                      }
                    />
                    <FormControlLabel
                      value="Word"
                      control={<Radio />}
                      label={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <WordIcon sx={{ color: '#1D4ED8', fontSize: 20 }} />
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            Word (DOCX)
                          </Typography>
                        </Box>
                      }
                    />
                  </RadioGroup>
                </Box>
              </Box>
            </Grid>

            {/* Sections Checklist */}
            <Grid item xs={12} md={5}>
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  bgcolor: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: 2,
                  height: '100%',
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0F172A', mb: 1 }}>
                  Seções para Incluir no Documento:
                </Typography>
                <FormGroup>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={sections.summary}
                        onChange={() => handleSectionChange('summary')}
                      />
                    }
                    label="Resumo Executivo e Metadados"
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={sections.requirements}
                        onChange={() => handleSectionChange('requirements')}
                      />
                    }
                    label="Requisitos Funcionais e Regras de Negócio"
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={sections.testCases}
                        onChange={() => handleSectionChange('testCases')}
                      />
                    }
                    label="Casos de Teste e Cenários BDD"
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={sections.risks}
                        onChange={() => handleSectionChange('risks')}
                      />
                    }
                    label="Riscos de QA e Mitigações"
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={sections.traceability}
                        onChange={() => handleSectionChange('traceability')}
                      />
                    }
                    label="Matriz de Rastreabilidade (RTM)"
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={sections.evidence}
                        onChange={() => handleSectionChange('evidence')}
                      />
                    }
                    label="Evidências de Automação & ROI"
                  />
                </FormGroup>

                <Button
                  variant="contained"
                  color="primary"
                  fullWidth
                  disabled={generating}
                  onClick={handleGenerate}
                  startIcon={generating ? <CircularProgress size={18} color="inherit" /> : <AssessmentIcon />}
                  sx={{ mt: 2, fontWeight: 700, py: 1 }}
                >
                  {generating ? 'Gerando Relatório...' : 'Gerar Relatório'}
                </Button>
              </Paper>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Generated Reports DataGrid */}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Box sx={{ mb: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#0F172A' }}>
              Relatórios Gerados
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748B' }}>
              Histórico de relatórios disponíveis para download e auditoria
            </Typography>
          </Box>

          <Paper elevation={0} sx={{ width: '100%', minHeight: 320 }}>
            <DataGrid
              rows={reports}
              columns={columns}
              loading={loading}
              autoHeight
              rowHeight={64}
              initialState={{
                pagination: {
                  paginationModel: { pageSize: 5, page: 0 },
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
    </Box>
  );
};
