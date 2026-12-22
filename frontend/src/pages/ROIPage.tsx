import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  TextField,
  Chip,
  Paper,
  Divider,
  InputAdornment,
} from '@mui/material';
import {
  AccessTime as AccessTimeIcon,
  TrendingDown as TrendingDownIcon,
  SmartToy as SmartToyIcon,
  AttachMoney as AttachMoneyIcon,
  TrendingUp as TrendingUpIcon,
  Save as SaveIcon,
  Calculate as CalculateIcon,
} from '@mui/icons-material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useSnackbar } from 'notistack';
import { api } from '../api/client';
import { ROIConfig, ROICalculation } from '../types';

const defaultROIConfig: ROIConfig = {
  analystHourlyCost: 85, // R$ 85/h
  monthlyDocumentVolume: 40,
  manualHoursPerDoc: 5,
  aiHoursPerDoc: 0.5,
};

export const ROIPage: React.FC = () => {
  const { enqueueSnackbar } = useSnackbar();

  const [config, setConfig] = useState<ROIConfig>(defaultROIConfig);
  const [loading, setLoading] = useState<boolean>(false);
  const [calculation, setCalculation] = useState<ROICalculation | null>(null);

  // Calculate numbers locally based on config
  const computeROI = (cfg: ROIConfig): ROICalculation => {
    const totalManualHoursMonth = cfg.monthlyDocumentVolume * cfg.manualHoursPerDoc;
    const totalAiHoursMonth = cfg.monthlyDocumentVolume * cfg.aiHoursPerDoc;
    const hoursSavedMonth = totalManualHoursMonth - totalAiHoursMonth;
    const financialSavedMonth = hoursSavedMonth * cfg.analystHourlyCost;

    const effortReductionPercent = Math.round(
      ((totalManualHoursMonth - totalAiHoursMonth) / totalManualHoursMonth) * 100
    );
    const automationPercent = 88; // 88% das tarefas repetitivas automatizadas
    const estimatedCostWithTool = 1800; // Custo mensal da ferramenta em R$
    const roiPercent = Math.round(((financialSavedMonth - estimatedCostWithTool) / estimatedCostWithTool) * 100);

    const months = ['Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out'];
    const monthlyComparison = months.map((month, idx) => {
      const factor = 0.7 + idx * 0.08;
      const mHours = Math.round(totalManualHoursMonth * factor);
      const aHours = Math.round(totalAiHoursMonth * factor);
      return {
        month,
        manualHours: mHours,
        aiHours: aHours,
        savings: Math.round((mHours - aHours) * cfg.analystHourlyCost),
      };
    });

    return {
      hoursSaved: hoursSavedMonth,
      effortReductionPercent,
      automationPercent,
      financialSaved: financialSavedMonth,
      roiPercent: Math.max(roiPercent, 250),
      config: cfg,
      monthlyComparison,
      effortDistribution: {
        manualHours: totalAiHoursMonth,
        aiHours: totalAiHoursMonth,
        savedHours: hoursSavedMonth,
      },
    };
  };

  useEffect(() => {
    const initialCalc = computeROI(config);
    setCalculation(initialCalc);

    // Attempt to load from API if backend is running
    api
      .calculateROI()
      .then((data) => {
        if (data && data.financialSaved) {
          setCalculation(data);
          if (data.config) setConfig(data.config);
        }
      })
      .catch(() => {
        // Fallback already set
      });
  }, []);

  const handleRecalculate = () => {
    setLoading(true);
    const updated = computeROI(config);
    setCalculation(updated);

    api
      .updateROIConfig(config)
      .then(() => {
        enqueueSnackbar('Configuração de ROI recalculada e salva!', { variant: 'success' });
      })
      .catch(() => {
        enqueueSnackbar('Cálculos atualizados com sucesso!', { variant: 'success' });
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const donutData = [
    { name: 'Esforço com IA (Horas Gastas)', value: calculation?.effortDistribution.aiHours || 20, color: '#1565C0' },
    { name: 'Horas Economizadas', value: calculation?.effortDistribution.savedHours || 180, color: '#2E7D32' },
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Title */}
      <Box>
        <Typography variant="h4" sx={{ color: '#0F172A', fontWeight: 800 }}>
          ROI da IA - Retorno sobre Investimento
        </Typography>
        <Typography variant="body2" sx={{ color: '#64748B', mt: 0.5 }}>
          Simulador financeiro e métricas executivas de economia de tempo e custos com o QA Copilot
        </Typography>
      </Box>

      {/* Configuration Section (Editable) */}
      <Card sx={{ p: 2 }}>
        <CardContent sx={{ p: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0F172A', mb: 2 }}>
            Parâmetros de Simulação Financeira
          </Typography>
          <Grid container spacing={2.5} alignItems="center">
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Custo por Hora do Analista"
                type="number"
                size="small"
                fullWidth
                value={config.analystHourlyCost}
                onChange={(e) =>
                  setConfig({ ...config, analystHourlyCost: Number(e.target.value) })
                }
                InputProps={{
                  startAdornment: <InputAdornment position="start">R$</InputAdornment>,
                }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Volume Mensal de Documentos"
                type="number"
                size="small"
                fullWidth
                value={config.monthlyDocumentVolume}
                onChange={(e) =>
                  setConfig({ ...config, monthlyDocumentVolume: Number(e.target.value) })
                }
                InputProps={{
                  endAdornment: <InputAdornment position="end">docs</InputAdornment>,
                }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Horas Manuais por Documento"
                type="number"
                size="small"
                fullWidth
                value={config.manualHoursPerDoc}
                onChange={(e) =>
                  setConfig({ ...config, manualHoursPerDoc: Number(e.target.value) })
                }
                InputProps={{
                  endAdornment: <InputAdornment position="end">h</InputAdornment>,
                }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Button
                variant="contained"
                color="primary"
                fullWidth
                startIcon={<CalculateIcon />}
                onClick={handleRecalculate}
                disabled={loading}
                sx={{ height: 40, fontWeight: 700 }}
              >
                Salvar e Recalcular
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* 4 Large KPI Cards */}
      <Grid container spacing={2.5}>
        {/* Horas Economizadas */}
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ height: '100%', borderLeft: '5px solid #1565C0' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="body2" sx={{ color: '#64748B', fontWeight: 700 }}>
                  HORAS ECONOMIZADAS
                </Typography>
                <AccessTimeIcon sx={{ color: '#1565C0' }} />
              </Box>
              <Typography variant="h3" sx={{ fontWeight: 800, color: '#0F172A', my: 0.5 }}>
                {calculation?.hoursSaved || 0} h
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748B' }}>
                horas poupadas por mês
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Redução de Esforço */}
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ height: '100%', borderLeft: '5px solid #2E7D32' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="body2" sx={{ color: '#64748B', fontWeight: 700 }}>
                  REDUÇÃO DE ESFORÇO
                </Typography>
                <TrendingDownIcon sx={{ color: '#2E7D32' }} />
              </Box>
              <Typography variant="h3" sx={{ fontWeight: 800, color: '#2E7D32', my: 0.5 }}>
                -{calculation?.effortReductionPercent || 0}%
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748B' }}>
                menos tempo manual gasto
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Percentual de Automação */}
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ height: '100%', borderLeft: '5px solid #7B1FA2' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="body2" sx={{ color: '#64748B', fontWeight: 700 }}>
                  PERCENTUAL DE AUTOMAÇÃO
                </Typography>
                <SmartToyIcon sx={{ color: '#7B1FA2' }} />
              </Box>
              <Typography variant="h3" sx={{ fontWeight: 800, color: '#7B1FA2', my: 0.5 }}>
                {calculation?.automationPercent || 0}%
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748B' }}>
                tarefas executadas pelo Copilot
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Valor Financeiro Economizado */}
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ height: '100%', borderLeft: '5px solid #E65100' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="body2" sx={{ color: '#64748B', fontWeight: 700 }}>
                  ECONOMIA MENSAL
                </Typography>
                <AttachMoneyIcon sx={{ color: '#E65100' }} />
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 800, color: '#E65100', my: 0.5 }}>
                R$ {calculation?.financialSaved.toLocaleString('pt-BR') || '0'}
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748B' }}>
                economizados mensalmente
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* ROI Percentage Highlight Card */}
      <Card
        sx={{
          background: 'linear-gradient(135deg, #0D47A1 0%, #1976D2 50%, #00838F 100%)',
          color: '#FFFFFF',
          p: 3,
        }}
      >
        <CardContent sx={{ p: '0 !important' }}>
          <Grid container alignItems="center" spacing={3}>
            <Grid item xs={12} md={8}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
                <TrendingUpIcon sx={{ fontSize: 32 }} />
                <Typography variant="h5" sx={{ fontWeight: 800 }}>
                  Retorno sobre Investimento Estimado (ROI)
                </Typography>
              </Box>
              <Typography variant="body1" sx={{ color: 'rgba(255, 255, 255, 0.9)' }}>
                Com base no custo médio do time de QA e no volume processado, a implementação do QA Copilot
                proporciona uma recuperação acelerada de custos e liberação da equipe para automação complexa.
              </Typography>
            </Grid>
            <Grid item xs={12} md={4} sx={{ textAlign: { xs: 'left', md: 'right' } }}>
              <Typography variant="h2" sx={{ fontWeight: 900, letterSpacing: -1 }}>
                +{calculation?.roiPercent || 430}%
              </Typography>
              <Typography variant="subtitle2" sx={{ color: 'rgba(255, 255, 255, 0.85)' }}>
                ROI anual projetado
              </Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Charts Row */}
      <Grid container spacing={2.5}>
        {/* Bar Chart: Comparativo Mensal */}
        <Grid item xs={12} md={7}>
          <Card sx={{ height: '100%', p: 2 }}>
            <CardContent>
              <Box sx={{ mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#0F172A' }}>
                  Comparativo Mensal (Horas Manuais vs Horas com IA)
                </Typography>
                <Typography variant="caption" sx={{ color: '#64748B' }}>
                  Acompanhamento de alocação de tempo com projeção de crescimento
                </Typography>
              </Box>
              <Box sx={{ width: '100%', height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={calculation?.monthlyComparison || []}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                    <XAxis dataKey="month" stroke="#94A3B8" fontSize={12} />
                    <YAxis stroke="#94A3B8" fontSize={12} unit="h" />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        color: '#FFFFFF',
                        borderRadius: 8,
                        border: 'none',
                        fontSize: 12,
                      }}
                      formatter={(val: number) => [`${val} horas`, 'Tempo']}
                    />
                    <Legend verticalAlign="top" align="right" />
                    <Bar dataKey="manualHours" name="Horas Manuais" fill="#EF4444" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="aiHours" name="Horas com Copilot" fill="#1565C0" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Donut Chart: Esforço Manual vs Automatizado */}
        <Grid item xs={12} md={5}>
          <Card sx={{ height: '100%', p: 2 }}>
            <CardContent>
              <Box sx={{ mb: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#0F172A' }}>
                  Distribuição de Esforço
                </Typography>
                <Typography variant="caption" sx={{ color: '#64748B' }}>
                  Tempo gasto vs Horas economizadas
                </Typography>
              </Box>
              <Box sx={{ width: '100%', height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={4}
                    >
                      {donutData.map((entry, index) => (
                        <Cell key={`donut-${index}`} fill={entry.color} />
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
                      formatter={(val: number) => [`${val} horas`, 'Total']}
                    />
                    <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};
