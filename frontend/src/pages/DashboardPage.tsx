import React, { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Skeleton,
  Button,
  Avatar,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Description as DescriptionIcon,
  FactCheck as FactCheckIcon,
  BugReport as BugReportIcon,
  Timer as TimerIcon,
  TrendingUp as TrendingUpIcon,
  ArrowForward as ArrowForwardIcon,
  Refresh as RefreshIcon,
  CheckCircle as CheckCircleIcon,
} from '@mui/icons-material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { DashboardStats } from '../types';

interface StatCardProps {
  title: string;
  value: number | string;
  percentage: number;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  loading: boolean;
  suffix?: string;
}

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  percentage,
  icon,
  color,
  bgColor,
  loading,
  suffix = '',
}) => {
  return (
    <Card sx={{ height: '100%', position: 'relative', overflow: 'hidden' }}>
      <CardContent sx={{ p: 2.5 }}>
        {loading ? (
          <Box>
            <Skeleton variant="text" width="60%" height={24} />
            <Skeleton variant="rectangular" width="40%" height={40} sx={{ my: 1, borderRadius: 1 }} />
            <Skeleton variant="text" width="50%" height={20} />
          </Box>
        ) : (
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Typography variant="body2" sx={{ color: '#64748B', fontWeight: 600, mb: 1 }}>
                {title}
              </Typography>
              <Avatar
                sx={{
                  bgcolor: bgColor,
                  color: color,
                  width: 44,
                  height: 44,
                  borderRadius: 2.5,
                }}
              >
                {icon}
              </Avatar>
            </Box>

            <Typography variant="h4" sx={{ fontWeight: 800, color: '#0F172A', my: 0.5 }}>
              {value}
              {suffix}
            </Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mt: 1 }}>
              <Chip
                size="small"
                icon={<TrendingUpIcon style={{ fontSize: 14, color: '#2E7D32' }} />}
                label={`+${percentage}%`}
                sx={{
                  backgroundColor: '#E8F5E9',
                  color: '#2E7D32',
                  fontWeight: 700,
                  fontSize: '0.75rem',
                  height: 24,
                }}
              />
              <Typography variant="caption" sx={{ color: '#94A3B8' }}>
                vs mês anterior
              </Typography>
            </Box>
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const data = await api.getDashboardStats();
      setStats(data);
    } catch (err) {
      console.error('Erro ao carregar dados do dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Top Banner / Actions */}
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
            Visão Geral do Copilot
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748B', mt: 0.5 }}>
            Automação inteligente de análise de documentos e aceleração de testes de QA
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Tooltip title="Atualizar dados">
            <IconButton onClick={fetchStats} sx={{ bgcolor: '#FFFFFF', border: '1px solid #E2E8F0' }}>
              <RefreshIcon />
            </IconButton>
          </Tooltip>
          <Button
            variant="contained"
            color="primary"
            startIcon={<DescriptionIcon />}
            onClick={() => navigate('/documents')}
            sx={{ fontWeight: 600, px: 2.5 }}
          >
            Enviar Novo Documento
          </Button>
        </Box>
      </Box>

      {/* Row of 4 StatCards */}
      <Grid container spacing={2.5}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Documentos Analisados"
            value={stats?.documentsAnalyzed ?? 0}
            percentage={stats?.documentsChangePercent ?? 0}
            icon={<DescriptionIcon />}
            color="#1565C0"
            bgColor="#E3F2FD"
            loading={loading}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Requisitos Identificados"
            value={stats?.requirementsIdentified ?? 0}
            percentage={stats?.requirementsChangePercent ?? 0}
            icon={<FactCheckIcon />}
            color="#7B1FA2"
            bgColor="#F3E5F5"
            loading={loading}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Casos de Teste Gerados"
            value={stats?.testCasesGenerated ?? 0}
            percentage={stats?.testCasesChangePercent ?? 0}
            icon={<BugReportIcon />}
            color="#2E7D32"
            bgColor="#E8F5E9"
            loading={loading}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Horas Economizadas"
            value={stats?.hoursSaved ?? 0}
            percentage={stats?.hoursSavedChangePercent ?? 0}
            icon={<TimerIcon />}
            color="#E65100"
            bgColor="#FFF3E0"
            suffix=" h"
            loading={loading}
          />
        </Grid>
      </Grid>

      {/* Charts Row */}
      <Grid container spacing={2.5}>
        {/* Bar Chart: Documentos por Mês */}
        <Grid item xs={12} md={7}>
          <Card sx={{ height: '100%', p: 2 }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: '#0F172A' }}>
                    Documentos Analisados por Mês
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#64748B' }}>
                    Volume histórico de arquivos processados pela IA
                  </Typography>
                </Box>
                <Chip label="Últimos 6 meses" size="small" variant="outlined" />
              </Box>

              {loading ? (
                <Skeleton variant="rectangular" height={260} sx={{ borderRadius: 2 }} />
              ) : (
                <Box sx={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={stats?.documentsByMonth || []}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                      <XAxis dataKey="month" stroke="#94A3B8" fontSize={12} />
                      <YAxis stroke="#94A3B8" fontSize={12} />
                      <RechartsTooltip
                        contentStyle={{
                          backgroundColor: '#0F172A',
                          color: '#FFFFFF',
                          borderRadius: 8,
                          border: 'none',
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="quantidade" fill="#1565C0" radius={[6, 6, 0, 0]} name="Documentos" />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Pie Chart: Distribuição por Tipo de Teste */}
        <Grid item xs={12} md={5}>
          <Card sx={{ height: '100%', p: 2 }}>
            <CardContent>
              <Box sx={{ mb: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#0F172A' }}>
                  Distribuição por Tipo de Teste
                </Typography>
                <Typography variant="caption" sx={{ color: '#64748B' }}>
                  Casos gerados automaticamente por categoria
                </Typography>
              </Box>

              {loading ? (
                <Skeleton variant="rectangular" height={260} sx={{ borderRadius: 2 }} />
              ) : (
                <Box sx={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stats?.testTypeDistribution || []}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="45%"
                        innerRadius={50}
                        outerRadius={75}
                        paddingAngle={3}
                      >
                        {(stats?.testTypeDistribution || []).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip
                        contentStyle={{
                          backgroundColor: '#0F172A',
                          color: '#FFFFFF',
                          borderRadius: 8,
                          border: 'none',
                          fontSize: 12,
                        }}
                      />
                      <Legend
                        verticalAlign="bottom"
                        iconType="circle"
                        wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Row: Line Chart and Recent Analyses */}
      <Grid container spacing={2.5}>
        {/* Line Chart: Ganho de Produtividade */}
        <Grid item xs={12} md={5}>
          <Card sx={{ height: '100%', p: 2 }}>
            <CardContent>
              <Box sx={{ mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#0F172A' }}>
                  Ganho de Produtividade (%)
                </Typography>
                <Typography variant="caption" sx={{ color: '#64748B' }}>
                  Evolução semanal de aceleração da equipe de QA
                </Typography>
              </Box>

              {loading ? (
                <Skeleton variant="rectangular" height={250} sx={{ borderRadius: 2 }} />
              ) : (
                <Box sx={{ width: '100%', height: 250 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={stats?.productivityGainHistory || []}
                      margin={{ top: 10, right: 15, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                      <XAxis dataKey="date" stroke="#94A3B8" fontSize={12} />
                      <YAxis stroke="#94A3B8" fontSize={12} unit="%" />
                      <RechartsTooltip
                        contentStyle={{
                          backgroundColor: '#0F172A',
                          color: '#FFFFFF',
                          borderRadius: 8,
                          border: 'none',
                          fontSize: 12,
                        }}
                        formatter={(val: number) => [`${val}%`, 'Ganho']}
                      />
                      <Line
                        type="monotone"
                        dataKey="gain"
                        stroke="#2E7D32"
                        strokeWidth={3}
                        dot={{ r: 4, fill: '#2E7D32' }}
                        activeDot={{ r: 6 }}
                        name="Produtividade"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Table: Análises Recentes */}
        <Grid item xs={12} md={7}>
          <Card sx={{ height: '100%', p: 2 }}>
            <CardContent>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mb: 2,
                }}
              >
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: '#0F172A' }}>
                    Análises Recentes
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#64748B' }}>
                    Últimas execuções do motor de inteligência artificial
                  </Typography>
                </Box>
                <Button
                  size="small"
                  endIcon={<ArrowForwardIcon fontSize="small" />}
                  onClick={() => navigate('/analysis')}
                  sx={{ textTransform: 'none', fontWeight: 600 }}
                >
                  Ver todas
                </Button>
              </Box>

              {loading ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} variant="rectangular" height={44} sx={{ borderRadius: 1.5 }} />
                  ))}
                </Box>
              ) : (
                <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #F1F5F9' }}>
                  <Table size="small" aria-label="tabela análises recentes">
                    <TableHead sx={{ backgroundColor: '#F8FAFC' }}>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700, color: '#475569', py: 1.2 }}>
                          Documento
                        </TableCell>
                        <TableCell sx={{ fontWeight: 700, color: '#475569' }}>Tipo de Análise</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: '#475569' }}>Data</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 700, color: '#475569' }}>
                          Status
                        </TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {(stats?.recentAnalyses || []).map((row) => (
                        <TableRow
                          key={row.id}
                          hover
                          sx={{
                            cursor: 'pointer',
                            '&:last-child td, &:last-child th': { border: 0 },
                          }}
                          onClick={() => navigate(`/analysis?documentId=${row.id}`)}
                        >
                          <TableCell sx={{ fontWeight: 600, color: '#1E293B' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <DescriptionIcon fontSize="small" sx={{ color: '#1565C0' }} />
                              <Typography
                                variant="body2"
                                sx={{
                                  fontWeight: 600,
                                  maxWidth: 220,
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {row.documentName}
                              </Typography>
                            </Box>
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={row.type}
                              size="small"
                              sx={{
                                backgroundColor: '#EFF6FF',
                                color: '#1565C0',
                                fontWeight: 500,
                                fontSize: '0.75rem',
                              }}
                            />
                          </TableCell>
                          <TableCell sx={{ color: '#64748B', fontSize: '0.8rem' }}>{row.date}</TableCell>
                          <TableCell align="center">
                            <Chip
                              icon={<CheckCircleIcon style={{ fontSize: 13, color: '#2E7D32' }} />}
                              label={row.status}
                              size="small"
                              sx={{
                                backgroundColor: '#E8F5E9',
                                color: '#2E7D32',
                                fontWeight: 600,
                                fontSize: '0.72rem',
                              }}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};
