import React, { useState } from 'react';
import {
  AppBar,
  Toolbar,
  IconButton,
  Typography,
  Box,
  Breadcrumbs,
  Link,
  Avatar,
  Badge,
  Menu,
  MenuItem,
  ListItemIcon,
  Divider,
  Tooltip,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Notifications as NotificationsIcon,
  NavigateNext as NavigateNextIcon,
  CheckCircle as CheckCircleIcon,
  Info as InfoIcon,
  Logout as LogoutIcon,
  Settings as SettingsIcon,
  Person as PersonIcon,
} from '@mui/icons-material';
import { useLocation, Link as RouterLink } from 'react-router-dom';

interface HeaderProps {
  onMobileDrawerToggle: () => void;
  drawerWidth?: number;
}

const routeTitles: Record<string, string> = {
  '': 'Dashboard',
  documents: 'Documentos',
  analysis: 'Análise de Documentos',
  'test-cases': 'Casos de Teste',
  comparison: 'Comparação de Versões',
  traceability: 'Matriz de Rastreabilidade',
  evidence: 'Meta Copilot - Evidências',
  roi: 'ROI da IA',
  reports: 'Relatórios Executivos',
};

export const Header: React.FC<HeaderProps> = ({
  onMobileDrawerToggle,
  drawerWidth = 260,
}) => {
  const location = useLocation();
  const pathSegments = location.pathname.split('/').filter(Boolean);
  const currentKey = pathSegments[0] || '';
  const currentTitle = routeTitles[currentKey] || 'Visão Geral';

  const [notificationAnchor, setNotificationAnchor] = useState<null | HTMLElement>(null);
  const [profileAnchor, setProfileAnchor] = useState<null | HTMLElement>(null);

  const handleOpenNotifications = (event: React.MouseEvent<HTMLElement>) => {
    setNotificationAnchor(event.currentTarget);
  };
  const handleCloseNotifications = () => {
    setNotificationAnchor(null);
  };

  const handleOpenProfile = (event: React.MouseEvent<HTMLElement>) => {
    setProfileAnchor(event.currentTarget);
  };
  const handleCloseProfile = () => {
    setProfileAnchor(null);
  };

  return (
    <AppBar
      position="fixed"
      elevation={0}
      sx={{
        width: { md: `calc(100% - ${drawerWidth}px)` },
        ml: { md: `${drawerWidth}px` },
        backgroundColor: '#FFFFFF',
        color: '#1E293B',
        borderBottom: '1px solid rgba(0, 0, 0, 0.08)',
        backdropFilter: 'blur(8px)',
      }}
    >
      <Toolbar sx={{ minHeight: 64, px: { xs: 2, sm: 3 } }}>
        {/* Toggle mobile sidebar */}
        <IconButton
          color="inherit"
          aria-label="abrir menu"
          edge="start"
          onClick={onMobileDrawerToggle}
          sx={{ mr: 2, display: { md: 'none' } }}
        >
          <MenuIcon />
        </IconButton>

        {/* Breadcrumb Navigation */}
        <Box sx={{ flexGrow: 1 }}>
          <Breadcrumbs
            separator={<NavigateNextIcon fontSize="small" sx={{ color: '#94A3B8' }} />}
            aria-label="caminho de navegação"
          >
            <Link
              component={RouterLink}
              underline="hover"
              color="inherit"
              to="/"
              sx={{
                fontSize: '0.85rem',
                color: '#64748B',
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
              }}
            >
              QA Copilot
            </Link>
            <Typography
              color="text.primary"
              sx={{
                fontSize: '0.9rem',
                fontWeight: 600,
                color: '#0F172A',
              }}
            >
              {currentTitle}
            </Typography>
          </Breadcrumbs>
        </Box>

        {/* Right side actions */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          {/* Notifications Button */}
          <Tooltip title="Notificações">
            <IconButton
              size="medium"
              color="inherit"
              onClick={handleOpenNotifications}
              sx={{
                backgroundColor: 'rgba(0, 0, 0, 0.03)',
                '&:hover': { backgroundColor: 'rgba(0, 0, 0, 0.06)' },
              }}
            >
              <Badge badgeContent={3} color="primary">
                <NotificationsIcon sx={{ color: '#475569' }} />
              </Badge>
            </IconButton>
          </Tooltip>

          {/* User profile widget */}
          <Box
            onClick={handleOpenProfile}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.2,
              cursor: 'pointer',
              p: 0.6,
              px: 1.2,
              borderRadius: 3,
              '&:hover': { backgroundColor: 'rgba(0, 0, 0, 0.04)' },
              transition: 'background-color 0.2s',
            }}
          >
            <Avatar
              sx={{
                width: 36,
                height: 36,
                bgcolor: '#1565C0',
                fontSize: '0.9rem',
                fontWeight: 600,
              }}
            >
              QA
            </Avatar>
            <Box sx={{ display: { xs: 'none', sm: 'block' }, textAlign: 'left' }}>
              <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.2, color: '#0F172A' }}>
                Admin QA
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748B', fontSize: '0.72rem' }}>
                Especialista em Qualidade
              </Typography>
            </Box>
          </Box>
        </Box>

        {/* Notifications Dropdown Menu */}
        <Menu
          anchorEl={notificationAnchor}
          open={Boolean(notificationAnchor)}
          onClose={handleCloseNotifications}
          PaperProps={{
            sx: { width: 340, maxHeight: 400, borderRadius: 2, mt: 1.5, p: 1 },
          }}
          transformOrigin={{ horizontal: 'right', vertical: 'top' }}
          anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        >
          <Box sx={{ px: 2, py: 1 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              Notificações do Copilot
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Atualizações recentes de análise
            </Typography>
          </Box>
          <Divider sx={{ my: 1 }} />
          <MenuItem onClick={handleCloseNotifications} sx={{ borderRadius: 1.5, py: 1 }}>
            <ListItemIcon>
              <CheckCircleIcon color="success" fontSize="small" />
            </ListItemIcon>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                Análise concluída
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Especificação_Pix_Cobrança_v2.pdf analisado com 98% de confiança.
              </Typography>
            </Box>
          </MenuItem>
          <MenuItem onClick={handleCloseNotifications} sx={{ borderRadius: 1.5, py: 1 }}>
            <ListItemIcon>
              <InfoIcon color="primary" fontSize="small" />
            </ListItemIcon>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                68 novos casos de teste
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Gerados automaticamente com rastreabilidade completa.
              </Typography>
            </Box>
          </MenuItem>
          <MenuItem onClick={handleCloseNotifications} sx={{ borderRadius: 1.5, py: 1 }}>
            <ListItemIcon>
              <CheckCircleIcon color="success" fontSize="small" />
            </ListItemIcon>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                Relatório consolidado pronto
              </Typography>
              <Typography variant="caption" color="text.secondary">
                PDF executivo de ROI e evidências disponível.
              </Typography>
            </Box>
          </MenuItem>
        </Menu>

        {/* Profile Dropdown Menu */}
        <Menu
          anchorEl={profileAnchor}
          open={Boolean(profileAnchor)}
          onClose={handleCloseProfile}
          PaperProps={{
            sx: { width: 220, borderRadius: 2, mt: 1.5 },
          }}
          transformOrigin={{ horizontal: 'right', vertical: 'top' }}
          anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        >
          <MenuItem onClick={handleCloseProfile}>
            <ListItemIcon>
              <PersonIcon fontSize="small" />
            </ListItemIcon>
            Perfil
          </MenuItem>
          <MenuItem onClick={handleCloseProfile}>
            <ListItemIcon>
              <SettingsIcon fontSize="small" />
            </ListItemIcon>
            Configurações
          </MenuItem>
          <Divider />
          <MenuItem onClick={handleCloseProfile} sx={{ color: 'error.main' }}>
            <ListItemIcon>
              <LogoutIcon fontSize="small" color="error" />
            </ListItemIcon>
            Sair
          </MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
};
