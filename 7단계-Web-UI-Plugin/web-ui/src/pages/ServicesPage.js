// ServicesPage.js - 마이크로서비스 상태 모니터링 페이지
import React from 'react';
import { useQuery } from '@apollo/client';
import {
  Grid,
  Paper,
  Typography,
  Box,
  Chip,
  LinearProgress,
  Card,
  CardContent
} from '@mui/material';
import { CheckCircle, Error, Schedule } from '@mui/icons-material';

import { GET_SERVICE_STATUSES, GET_SYSTEM_INFO } from '../graphql/queries';

function ServicesPage({ showNotification }) {
  const { data: servicesData, loading: servicesLoading } = useQuery(GET_SERVICE_STATUSES, {
    pollInterval: 5000 // 5초마다 업데이트
  });

  const { data: systemData, loading: systemLoading } = useQuery(GET_SYSTEM_INFO, {
    pollInterval: 10000 // 10초마다 업데이트
  });

  const formatUptime = (milliseconds) => {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
      return `${hours}시간 ${minutes % 60}분`;
    } else if (minutes > 0) {
      return `${minutes}분 ${seconds % 60}초`;
    } else {
      return `${seconds}초`;
    }
  };

  return (
    <Box>
      {/* 시스템 정보 */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h5" gutterBottom>
          🖥️ 시스템 정보
        </Typography>
        {systemLoading ? (
          <LinearProgress />
        ) : (
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    RODI 버전
                  </Typography>
                  <Typography variant="h6">
                    {systemData?.systemInfo?.version}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Node.js 버전
                  </Typography>
                  <Typography variant="h6">
                    {systemData?.systemInfo?.nodeVersion}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    플랫폼
                  </Typography>
                  <Typography variant="h6">
                    {systemData?.systemInfo?.platform}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    업타임
                  </Typography>
                  <Typography variant="h6">
                    {systemData?.systemInfo?.uptime ? 
                      formatUptime(systemData.systemInfo.uptime) : 
                      '0초'
                    }
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )}
      </Paper>

      {/* 마이크로서비스 상태 */}
      <Paper sx={{ p: 3 }}>
        <Typography variant="h5" gutterBottom>
          🔧 마이크로서비스 상태
        </Typography>
        
        {servicesLoading ? (
          <LinearProgress />
        ) : (
          <Grid container spacing={3}>
            {servicesData?.serviceStatuses?.map((service) => (
              <Grid item xs={12} md={4} key={service.serviceName}>
                <Card>
                  <CardContent>
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                      <Typography variant="h6">
                        {service.serviceName}
                      </Typography>
                      <Chip
                        icon={service.isRunning ? <CheckCircle /> : <Error />}
                        label={service.isRunning ? '실행 중' : '중지됨'}
                        color={service.isRunning ? 'success' : 'error'}
                      />
                    </Box>

                    <Box mb={1}>
                      <Box display="flex" alignItems="center" mb={1}>
                        <Schedule sx={{ mr: 1, fontSize: 16 }} />
                        <Typography variant="body2">
                          업타임: {formatUptime(service.uptime)}
                        </Typography>
                      </Box>
                    </Box>

                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      메시지 통계
                    </Typography>
                    <Box>
                      <Typography variant="body2">
                        수신: {service.messageStats.received}
                      </Typography>
                      <Typography variant="body2">
                        처리: {service.messageStats.processed}
                      </Typography>
                      <Typography variant="body2" color="error">
                        오류: {service.messageStats.errors}
                      </Typography>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Paper>
    </Box>
  );
}

export default ServicesPage;