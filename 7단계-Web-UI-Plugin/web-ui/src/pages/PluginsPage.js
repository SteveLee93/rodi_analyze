// PluginsPage.js - 플러그인 관리 페이지
import React from 'react';
import { useQuery, useMutation } from '@apollo/client';
import {
  Paper,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Chip,
  Switch,
  FormControlLabel
} from '@mui/material';
import { Extension, GetApp, Settings } from '@mui/icons-material';

import { GET_PLUGINS } from '../graphql/queries';
import { ENABLE_PLUGIN, DISABLE_PLUGIN } from '../graphql/mutations';

function PluginsPage({ showNotification }) {
  const { data, loading, refetch } = useQuery(GET_PLUGINS);
  const [enablePlugin] = useMutation(ENABLE_PLUGIN);
  const [disablePlugin] = useMutation(DISABLE_PLUGIN);

  const handleTogglePlugin = async (pluginId, enabled) => {
    try {
      if (enabled) {
        await disablePlugin({ variables: { id: pluginId } });
        showNotification('플러그인이 비활성화되었습니다.', 'info');
      } else {
        await enablePlugin({ variables: { id: pluginId } });
        showNotification('플러그인이 활성화되었습니다.', 'success');
      }
      refetch();
    } catch (error) {
      showNotification(`플러그인 토글 실패: ${error.message}`, 'error');
    }
  };

  return (
    <Box>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h5" gutterBottom>
          🔌 플러그인 관리
        </Typography>
        <Typography variant="body1" color="text.secondary" paragraph>
          ASAR 기반 플러그인 시스템으로 RODI의 기능을 확장하세요.
        </Typography>

        <Grid container spacing={3}>
          {data?.plugins?.map((plugin) => (
            <Grid item xs={12} md={6} lg={4} key={plugin.id}>
              <Card>
                <CardContent>
                  <Box display="flex" alignItems="center" mb={2}>
                    <Extension color="primary" sx={{ mr: 1 }} />
                    <Typography variant="h6">
                      {plugin.name}
                    </Typography>
                    <Chip
                      label={plugin.version}
                      size="small"
                      variant="outlined"
                      sx={{ ml: 'auto' }}
                    />
                  </Box>

                  <Typography variant="body2" color="text.secondary" paragraph>
                    {plugin.description}
                  </Typography>

                  <Box display="flex" justifyContent="space-between" alignItems="center">
                    <FormControlLabel
                      control={
                        <Switch
                          checked={plugin.enabled}
                          onChange={() => handleTogglePlugin(plugin.id, plugin.enabled)}
                        />
                      }
                      label={plugin.enabled ? '활성화됨' : '비활성화됨'}
                    />
                    <Chip
                      label={plugin.enabled ? 'ACTIVE' : 'INACTIVE'}
                      color={plugin.enabled ? 'success' : 'default'}
                      size="small"
                    />
                  </Box>
                </CardContent>

                <CardActions>
                  <Button
                    size="small"
                    startIcon={<Settings />}
                    disabled={!plugin.enabled}
                  >
                    설정
                  </Button>
                  <Button
                    size="small"
                    startIcon={<GetApp />}
                  >
                    업데이트
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}

          {/* 새 플러그인 설치 카드 */}
          <Grid item xs={12} md={6} lg={4}>
            <Card sx={{ border: '2px dashed', borderColor: 'grey.300' }}>
              <CardContent sx={{ textAlign: 'center', py: 4 }}>
                <Extension sx={{ fontSize: 48, color: 'grey.400', mb: 2 }} />
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  새 플러그인 설치
                </Typography>
                <Typography variant="body2" color="text.secondary" paragraph>
                  ASAR 파일을 드래그하거나 클릭하여 새 플러그인을 설치하세요.
                </Typography>
                <Button variant="outlined" startIcon={<GetApp />}>
                  플러그인 선택
                </Button>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Paper>

      {/* 플러그인 개발 가이드 */}
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" gutterBottom>
          📖 플러그인 개발 가이드
        </Typography>
        <Typography variant="body2" paragraph>
          RODI 플러그인은 ASAR(Atom Shell Archive) 형식으로 패키징됩니다. 
          플러그인을 개발할 때 다음 구조를 따라주세요:
        </Typography>
        
        <Box
          component="pre"
          sx={{
            backgroundColor: 'grey.100',
            p: 2,
            borderRadius: 1,
            fontSize: '0.875rem',
            fontFamily: 'monospace',
            overflow: 'auto'
          }}
        >
{`plugin/
├── package.json      # 플러그인 메타데이터
├── index.js          # 플러그인 진입점
├── components/       # React 컴포넌트들
├── api/             # GraphQL 스키마 확장
└── assets/          # 정적 파일들`}
        </Box>

        <Typography variant="body2" sx={{ mt: 2 }}>
          자세한 개발 가이드는 RODI 문서를 참조하세요.
        </Typography>
      </Paper>
    </Box>
  );
}

export default PluginsPage;