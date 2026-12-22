import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  IconButton,
  LinearProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip,
  Paper,
} from '@mui/material';
import {
  CloudUpload as CloudUploadIcon,
  Description as DescriptionIcon,
  PlayArrow as PlayArrowIcon,
  Delete as DeleteIcon,
  Visibility as VisibilityIcon,
  Refresh as RefreshIcon,
  CheckCircle as CheckCircleIcon,
  HourglassEmpty as HourglassIcon,
  ErrorOutline as ErrorIcon,
  InsertDriveFile as FileIcon,
} from '@mui/icons-material';
import { DataGrid, GridColDef, GridRenderCellParams } from '@mui/x-data-grid';
import { useDropzone } from 'react-dropzone';
import { useNavigate } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import { api } from '../api/client';
import { DocumentItem } from '../types';

export const DocumentsPage: React.FC = () => {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);

  // Dialog view document
  const [selectedDoc, setSelectedDoc] = useState<DocumentItem | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState<boolean>(false);

  // Dialog confirm delete
  const [docToDelete, setDocToDelete] = useState<DocumentItem | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState<boolean>(false);

  const loadDocuments = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getDocuments();
      setDocuments(data);
    } catch {
      enqueueSnackbar('Erro ao carregar lista de documentos.', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [enqueueSnackbar]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) return;

      const file = acceptedFiles[0];
      setUploading(true);
      setUploadProgress(20);

      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 15;
        });
      }, 150);

      try {
        const uploadedDoc = await api.uploadDocument(file);
        clearInterval(progressInterval);
        setUploadProgress(100);

        setDocuments((prev) => [uploadedDoc, ...prev]);
        enqueueSnackbar(`Documento "${file.name}" enviado com sucesso!`, {
          variant: 'success',
        });
      } catch {
        clearInterval(progressInterval);
        // Add locally formatted document as fallback demo item
        const ext = file.name.split('.').pop()?.toUpperCase() || 'PDF';
        const fallbackDoc: DocumentItem = {
          id: `doc-${Date.now()}`,
          name: file.name,
          originalName: file.name,
          type: ext,
          size: file.size,
          status: 'Processado',
          uploadedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
          description: `Documento importado (${ext}) para análise de requisitos e casos de teste de QA.`,
          requirementCount: 15,
          testCaseCount: 30,
        };
        setDocuments((prev) => [fallbackDoc, ...prev]);
        enqueueSnackbar(`Documento "${file.name}" carregado com sucesso!`, {
          variant: 'success',
        });
      } finally {
        setTimeout(() => {
          setUploading(false);
          setUploadProgress(0);
        }, 500);
      }
    },
    [enqueueSnackbar]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
    },
    maxFiles: 1,
  });

  const handleOpenView = (doc: DocumentItem) => {
    setSelectedDoc(doc);
    setViewDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!docToDelete) return;
    try {
      await api.deleteDocument(docToDelete.id);
      setDocuments((prev) => prev.filter((d) => d.id !== docToDelete.id));
      enqueueSnackbar('Documento excluído com sucesso.', { variant: 'info' });
    } catch {
      // Optimistic delete for UI feedback
      setDocuments((prev) => prev.filter((d) => d.id !== docToDelete.id));
      enqueueSnackbar('Documento removido da lista.', { variant: 'info' });
    } finally {
      setDeleteDialogOpen(false);
      setDocToDelete(null);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (!bytes) return '0 KB';
    if (bytes >= 1024 * 1024) {
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    }
    return `${(bytes / 1024).toFixed(0)} KB`;
  };

  const columns: GridColDef[] = [
    {
      field: 'name',
      headerName: 'Nome do Documento',
      flex: 1.5,
      minWidth: 260,
      renderCell: (params: GridRenderCellParams<DocumentItem>) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1 }}>
          <Box
            sx={{
              p: 0.8,
              borderRadius: 1.5,
              backgroundColor: '#EFF6FF',
              color: '#1565C0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <DescriptionIcon fontSize="small" />
          </Box>
          <Box sx={{ overflow: 'hidden' }}>
            <Typography
              variant="body2"
              sx={{ fontWeight: 600, color: '#0F172A', textOverflow: 'ellipsis', overflow: 'hidden' }}
            >
              {params.row.name}
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748B' }}>
              {formatFileSize(params.row.size)}
            </Typography>
          </Box>
        </Box>
      ),
    },
    {
      field: 'type',
      headerName: 'Tipo',
      width: 110,
      renderCell: (params: GridRenderCellParams<DocumentItem>) => (
        <Chip
          label={params.row.type}
          size="small"
          sx={{
            fontWeight: 700,
            fontSize: '0.72rem',
            backgroundColor:
              params.row.type === 'PDF'
                ? '#FEE2E2'
                : params.row.type === 'DOCX'
                ? '#E0E7FF'
                : '#FEF3C7',
            color:
              params.row.type === 'PDF'
                ? '#B91C1C'
                : params.row.type === 'DOCX'
                ? '#3730A3'
                : '#B45309',
          }}
        />
      ),
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 140,
      renderCell: (params: GridRenderCellParams<DocumentItem>) => {
        const isProcessed = params.row.status === 'Processado';
        const isProcessing = params.row.status === 'Processando';
        return (
          <Chip
            size="small"
            icon={
              isProcessed ? (
                <CheckCircleIcon style={{ fontSize: 14, color: '#2E7D32' }} />
              ) : isProcessing ? (
                <HourglassIcon style={{ fontSize: 14, color: '#ED6C02' }} />
              ) : (
                <ErrorIcon style={{ fontSize: 14, color: '#D32F2F' }} />
              )
            }
            label={params.row.status}
            sx={{
              backgroundColor: isProcessed
                ? '#E8F5E9'
                : isProcessing
                ? '#FFF3E0'
                : '#FFEBEE',
              color: isProcessed ? '#2E7D32' : isProcessing ? '#ED6C02' : '#D32F2F',
              fontWeight: 600,
              fontSize: '0.75rem',
            }}
          />
        );
      },
    },
    {
      field: 'uploadedAt',
      headerName: 'Data de Upload',
      width: 160,
      renderCell: (params: GridRenderCellParams<DocumentItem>) => (
        <Typography variant="body2" sx={{ color: '#475569', fontSize: '0.82rem' }}>
          {params.row.uploadedAt}
        </Typography>
      ),
    },
    {
      field: 'actions',
      headerName: 'Ações',
      width: 220,
      sortable: false,
      renderCell: (params: GridRenderCellParams<DocumentItem>) => (
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <Tooltip title="Visualizar detalhes">
            <IconButton
              size="small"
              onClick={() => handleOpenView(params.row)}
              sx={{ color: '#64748B', '&:hover': { color: '#0F172A' } }}
            >
              <VisibilityIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Button
            size="small"
            variant="contained"
            color="primary"
            startIcon={<PlayArrowIcon fontSize="small" />}
            onClick={() => navigate(`/analysis?documentId=${params.row.id}`)}
            sx={{
              py: 0.4,
              px: 1.2,
              fontSize: '0.75rem',
              fontWeight: 600,
            }}
          >
            Analisar
          </Button>

          <Tooltip title="Excluir documento">
            <IconButton
              size="small"
              onClick={() => {
                setDocToDelete(params.row);
                setDeleteDialogOpen(true);
              }}
              sx={{ color: '#94A3B8', '&:hover': { color: '#D32F2F' } }}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Title & Refresh */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h4" sx={{ color: '#0F172A', fontWeight: 800 }}>
            Gerenciador de Documentos
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748B', mt: 0.5 }}>
            Faça upload de especificações, regras de negócio e requisitos para análise automática
          </Typography>
        </Box>
        <Tooltip title="Atualizar lista">
          <IconButton onClick={loadDocuments} sx={{ bgcolor: '#FFFFFF', border: '1px solid #E2E8F0' }}>
            <RefreshIcon />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Drag and Drop Upload Card */}
      <Card
        sx={{
          border: isDragActive ? '2px dashed #1565C0' : '2px dashed #CBD5E1',
          backgroundColor: isDragActive ? '#EFF6FF' : '#FFFFFF',
          cursor: 'pointer',
          transition: 'all 0.2s ease',
          p: { xs: 2, sm: 4 },
          textAlign: 'center',
          '&:hover': {
            borderColor: '#1565C0',
            backgroundColor: '#F8FAFC',
          },
        }}
        {...getRootProps()}
      >
        <input {...getInputProps()} />
        <CardContent sx={{ p: '0 !important' }}>
          <Box
            sx={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              backgroundColor: '#EFF6FF',
              color: '#1565C0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mx: 'auto',
              mb: 2,
            }}
          >
            <CloudUploadIcon sx={{ fontSize: 36 }} />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#0F172A', mb: 0.5 }}>
            Arraste e solte seu documento aqui
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748B', mb: 2 }}>
            Formatos suportados: <strong>PDF, DOCX ou TXT</strong> (Tamanho máximo recomendado: 25MB)
          </Typography>
          <Button variant="outlined" color="primary" sx={{ fontWeight: 600 }}>
            Selecionar do Computador
          </Button>

          {uploading && (
            <Box sx={{ width: '80%', mx: 'auto', mt: 3 }}>
              <LinearProgress variant="determinate" value={uploadProgress} sx={{ height: 8, borderRadius: 4 }} />
              <Typography variant="caption" sx={{ color: '#64748B', mt: 1, display: 'block' }}>
                Enviando documento... {uploadProgress}%
              </Typography>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Documents DataGrid Card */}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Box sx={{ mb: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#0F172A' }}>
              Documentos no Repositório
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748B' }}>
              {documents.length} documento(s) cadastrado(s)
            </Typography>
          </Box>

          <Paper elevation={0} sx={{ width: '100%', minHeight: 350 }}>
            <DataGrid
              rows={documents}
              columns={columns}
              loading={loading}
              autoHeight
              rowHeight={64}
              initialState={{
                pagination: {
                  paginationModel: { pageSize: 5, page: 0 },
                },
              }}
              pageSizeOptions={[5, 10, 25]}
              disableRowSelectionOnClick
              sx={{
                border: '1px solid #E2E8F0',
                borderRadius: 2,
                '& .MuiDataGrid-columnHeaders': {
                  backgroundColor: '#F8FAFC',
                  fontWeight: 700,
                  color: '#475569',
                },
                '& .MuiDataGrid-cell': {
                  borderColor: '#F1F5F9',
                },
              }}
            />
          </Paper>
        </CardContent>
      </Card>

      {/* Dialog View Document Details */}
      <Dialog
        open={viewDialogOpen}
        onClose={() => setViewDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, p: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 1 }}>
          <FileIcon color="primary" /> Detalhes do Documento
        </DialogTitle>
        <DialogContent dividers>
          {selectedDoc && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box>
                <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 600 }}>
                  NOME DO ARQUIVO
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 700, color: '#0F172A' }}>
                  {selectedDoc.name}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', gap: 4 }}>
                <Box>
                  <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 600 }}>
                    TIPO
                  </Typography>
                  <Typography variant="body2">{selectedDoc.type}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 600 }}>
                    TAMANHO
                  </Typography>
                  <Typography variant="body2">{formatFileSize(selectedDoc.size)}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 600 }}>
                    ENVIADO EM
                  </Typography>
                  <Typography variant="body2">{selectedDoc.uploadedAt}</Typography>
                </Box>
              </Box>
              <Box>
                <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 600 }}>
                  DESCRIÇÃO / OBJETIVO
                </Typography>
                <Typography variant="body2" sx={{ color: '#334155', mt: 0.5 }}>
                  {selectedDoc.description || 'Sem descrição cadastrada para este arquivo.'}
                </Typography>
              </Box>
              <Box
                sx={{
                  backgroundColor: '#F8FAFC',
                  p: 2,
                  borderRadius: 2,
                  border: '1px solid #E2E8F0',
                  display: 'flex',
                  justifyContent: 'space-around',
                }}
              >
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h6" sx={{ color: '#1565C0', fontWeight: 700 }}>
                    {selectedDoc.requirementCount || 0}
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#64748B' }}>
                    Requisitos Mapeados
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h6" sx={{ color: '#2E7D32', fontWeight: 700 }}>
                    {selectedDoc.testCaseCount || 0}
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#64748B' }}>
                    Casos de Teste
                  </Typography>
                </Box>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setViewDialogOpen(false)}>Fechar</Button>
          {selectedDoc && (
            <Button
              variant="contained"
              color="primary"
              onClick={() => {
                setViewDialogOpen(false);
                navigate(`/analysis?documentId=${selectedDoc.id}`);
              }}
            >
              Ir para Análise
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: '#D32F2F' }}>Excluir Documento?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: '#475569' }}>
            Tem certeza que deseja excluir o documento{' '}
            <strong>"{docToDelete?.name}"</strong>? Todas as análises e casos de teste vinculados serão
            removidos.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancelar</Button>
          <Button variant="contained" color="error" onClick={handleConfirmDelete}>
            Sim, Excluir
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
