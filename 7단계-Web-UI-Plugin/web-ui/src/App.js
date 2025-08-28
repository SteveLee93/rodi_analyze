// App.js - 메인 React 애플리케이션 컴포넌트
import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Container,
  Tabs,
  Tab,
  Box,
  Alert,
  Snackbar
} from '@mui/material';

// 페이지 컴포넌트들
import RobotControlPage from './pages/RobotControlPage';
import ProgramsPage from './pages/ProgramsPage';
import ServicesPage from './pages/ServicesPage';
import PluginsPage from './pages/PluginsPage';

function TabPanel({ children, value, index, ...other }) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`simple-tabpanel-${index}`}
      aria-labelledby={`simple-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

function App() {
  const [tabValue, setTabValue] = useState(0);
  const [notification, setNotification] = useState({
    open: false,
    message: '',
    severity: 'info'
  });

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const showNotification = (message, severity = 'info') => {
    setNotification({
      open: true,
      message,
      severity
    });
  };

  const handleNotificationClose = () => {
    setNotification({
      ...notification,
      open: false
    });
  };

  return (
    <div className="App">
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            RODI 로봇 제어 시스템 v7.0
          </Typography>
          <Typography variant="body2">
            Web UI + Plugin System + GraphQL
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ mt: 2 }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={tabValue} onChange={handleTabChange} aria-label="RODI 메뉴">
            <Tab label="로봇 제어" />
            <Tab label="프로그램" />
            <Tab label="서비스" />
            <Tab label="플러그인" />
          </Tabs>
        </Box>

        <TabPanel value={tabValue} index={0}>
          <RobotControlPage showNotification={showNotification} />
        </TabPanel>
        <TabPanel value={tabValue} index={1}>
          <ProgramsPage showNotification={showNotification} />
        </TabPanel>
        <TabPanel value={tabValue} index={2}>
          <ServicesPage showNotification={showNotification} />
        </TabPanel>
        <TabPanel value={tabValue} index={3}>
          <PluginsPage showNotification={showNotification} />
        </TabPanel>
      </Container>

      <Snackbar
        open={notification.open}
        autoHideDuration={4000}
        onClose={handleNotificationClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={handleNotificationClose}
          severity={notification.severity}
          sx={{ width: '100%' }}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </div>
  );
}

export default App;