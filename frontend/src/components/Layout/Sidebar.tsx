import React from 'react';
import {
  Box,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Divider,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Description as DescriptionIcon,
  Analytics as AnalyticsIcon,
  BugReport as BugReportIcon,
  Compare as CompareIcon,
  AccountTree as AccountTreeIcon,
  AutoAwesome as AutoAwesomeIcon,
  TrendingUp as TrendingUpIcon,
  Assessment as AssessmentIcon,
  Psychology as PsychologyIcon,
} from '@mui/icons-material';
import { useLocation, useNavigate } from 'react-router-dom';

interface SidebarProps {
  mobileOpen: boolean;
  onMobileClose: () => void;
  drawerWidth?: number;
}

const navItems = [
  { label: 'Dashboard', path: '/', icon: <DashboardIcon /> },
  { label: 'Documentos', path: '/documents', icon: <DescriptionIcon /> },
  { label: 'Análise', path: '/analysis', icon: <AnalyticsIcon /> },
  { label: 'Casos de Teste', path: '/test-cases', icon: <BugReportIcon /> },
  { label: 'Comparação', path: '/comparison', icon: <CompareIcon /> },
  { label: 'Rastreabilidade', path: '/traceability', icon: <AccountTreeIcon /> },
  { label: 'Meta Copilot', path: '/evidence', icon: <AutoAwesomeIcon /> },
  { label: 'ROI da IA', path: '/roi', icon: <TrendingUpIcon /> },
  { label: 'Relatórios', path: '/reports', icon: <AssessmentIcon /> },
];

export const Sidebar: React.FC<SidebarProps> = ({
  mobileOpen,
  onMobileClose,
  drawerWidth = 260,
}) => {
  const theme = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  const drawerContent = (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: '#FFFFFF',
      }}
    >
      {/* Brand Header */}
      <Box
        sx={{
          p: 2.5,
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          borderBottom: '1px solid rgba(0,0,0,0.06)',
        }}
      >
        <Box
          sx={{
            width: 42,
            height: 42,
            borderRadius: 2.5,
            backgroundColor: theme.palette.primary.main,
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(21, 101, 192, 0.35)',
          }}
        >
          <PsychologyIcon fontSize="medium" />
        </Box>
        <Box>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 800,
              fontSize: '1.15rem',
              color: '#0F172A',
              lineHeight: 1.2,
            }}
          >
            QA Copilot
          </Typography>
          <Typography
            variant="caption"
            sx={{
              color: theme.palette.primary.main,
              fontWeight: 700,
              letterSpacing: 0.5,
              textTransform: 'uppercase',
              fontSize: '0.68rem',
            }}
          >
            AI Document Analyzer
          </Typography>
        </Box>
      </Box>

      {/* Navigation Links */}
      <Box sx={{ flexGrow: 1, py: 2, px: 1.5, overflowY: 'auto' }}>
        <List disablePadding>
          {navItems.map((item) => {
            const active = isActive(item.path);
            return (
              <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
                <ListItemButton
                  onClick={() => {
                    navigate(item.path);
                    if (isMobile) {
                      onMobileClose();
                    }
                  }}
                  sx={{
                    borderRadius: 2,
                    py: 1,
                    px: 1.5,
                    backgroundColor: active ? 'rgba(21, 101, 192, 0.09)' : 'transparent',
                    color: active ? theme.palette.primary.main : '#475569',
                    '&:hover': {
                      backgroundColor: active
                        ? 'rgba(21, 101, 192, 0.14)'
                        : 'rgba(0, 0, 0, 0.04)',
                    },
                    transition: 'all 0.2s ease-in-out',
                  }}
                >
                  <ListItemIcon
                    sx={{
                      minWidth: 38,
                      color: active ? theme.palette.primary.main : '#64748B',
                      '& svg': {
                        fontSize: 22,
                        transition: 'transform 0.2s ease',
                      },
                    }}
                  >
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{
                      fontSize: '0.9rem',
                      fontWeight: active ? 600 : 500,
                    }}
                  />
                  {item.path === '/evidence' && (
                    <Box
                      sx={{
                        fontSize: '0.65rem',
                        fontWeight: 700,
                        backgroundColor: '#E8F5E9',
                        color: '#2E7D32',
                        px: 0.8,
                        py: 0.2,
                        borderRadius: 1,
                        textTransform: 'uppercase',
                      }}
                    >
                      Meta
                    </Box>
                  )}
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      </Box>

      <Divider sx={{ my: 1 }} />

      {/* Footer Info */}
      <Box sx={{ p: 2, textAlign: 'center' }}>
        <Typography variant="caption" sx={{ color: '#94A3B8', display: 'block', fontWeight: 500 }}>
          QA Copilot Analyzer v1.0.0
        </Typography>
        <Typography variant="caption" sx={{ color: '#CBD5E1', fontSize: '0.65rem' }}>
          Inteligência Artificial para QA
        </Typography>
      </Box>
    </Box>
  );

  return (
    <Box
      component="nav"
      sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
      aria-label="menu lateral"
    >
      {/* Mobile Drawer */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onMobileClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: drawerWidth,
            boxShadow: '4px 0 20px rgba(0,0,0,0.15)',
          },
        }}
      >
        {drawerContent}
      </Drawer>

      {/* Desktop Permanent Drawer */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', md: 'block' },
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: drawerWidth,
            borderRight: '1px solid rgba(0, 0, 0, 0.08)',
          },
        }}
        open
      >
        {drawerContent}
      </Drawer>
    </Box>
  );
};
