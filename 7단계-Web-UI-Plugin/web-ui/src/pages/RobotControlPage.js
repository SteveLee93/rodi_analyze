// RobotControlPage.js - 로봇 제어 메인 페이지
// 7단계 완료 조건: "브라우저에서 버튼 클릭 → C++ 로봇 제어"

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@apollo/client';
import {
  Grid,
  Paper,
  Typography,
  Button,
  TextField,
  Box,
  Card,
  CardContent,
  CircularProgress,
  Chip,
  Divider,
  Alert,
  Slider
} from '@mui/material';
import {
  PlayArrow,
  Stop,
  Home,
  LocationOn,
  Speed,
  Settings
} from '@mui/icons-material';

// GraphQL 쿼리/뮤테이션
import { GET_ROBOT_STATUS, GET_ROBOT_POSITION } from '../graphql/queries';
import { 
  MOVE_ROBOT_TO_POSITION, 
  HOME_ROBOT, 
  STOP_ROBOT,
  EXECUTE_SCRIPT 
} from '../graphql/mutations';

function RobotControlPage({ showNotification }) {
  // 상태 관리
  const [position, setPosition] = useState({ x: 0, y: 0, z: 0 });
  const [speed, setSpeed] = useState(300);
  const [script, setScript] = useState(`// 로봇 제어 스크립트 예제
log("브라우저에서 로봇 제어 시작!");

// 현재 위치 확인
const currentPos = robot.getCurrentPosition();
log("현재 위치:", JSON.stringify(currentPos));

// 로봇을 지정된 위치로 이동
await robot.moveToPosition({x: 100, y: 150, z: 75}, 300);
log("로봇 이동 완료!");

// 최종 위치 확인
const finalPos = robot.getCurrentPosition();
log("최종 위치:", JSON.stringify(finalPos));

log("브라우저 → C++ 로봇 제어 완료! 🎉");`);

  // GraphQL 쿼리
  const { 
    data: robotStatusData, 
    loading: statusLoading, 
    refetch: refetchStatus 
  } = useQuery(GET_ROBOT_STATUS, {
    pollInterval: 2000 // 2초마다 상태 업데이트
  });

  const { 
    data: robotPositionData,
    loading: positionLoading,
    refetch: refetchPosition
  } = useQuery(GET_ROBOT_POSITION, {
    pollInterval: 1000 // 1초마다 위치 업데이트
  });

  // GraphQL 뮤테이션
  const [moveRobot, { loading: moveLoading }] = useMutation(MOVE_ROBOT_TO_POSITION);
  const [homeRobot, { loading: homeLoading }] = useMutation(HOME_ROBOT);
  const [stopRobot, { loading: stopLoading }] = useMutation(STOP_ROBOT);
  const [executeScript, { loading: scriptLoading }] = useMutation(EXECUTE_SCRIPT);

  // 위치 입력 핸들러
  const handlePositionChange = (axis, value) => {
    setPosition(prev => ({
      ...prev,
      [axis]: parseFloat(value) || 0
    }));
  };

  // 로봇 이동 핸들러 (7단계 완료 조건 핵심!)
  const handleMoveRobot = async () => {
    try {
      showNotification('로봇 이동 명령 전송 중...', 'info');
      
      const result = await moveRobot({
        variables: {
          position: {
            x: position.x,
            y: position.y,
            z: position.z
          },
          speed: speed
        }
      });

      if (result.data.moveRobotToPosition) {
        showNotification(
          `🎉 로봇 이동 성공! 위치: (${position.x}, ${position.y}, ${position.z})`,
          'success'
        );
        
        // 상태 새로고침
        refetchStatus();
        refetchPosition();
      }
    } catch (error) {
      showNotification(`로봇 이동 실패: ${error.message}`, 'error');
    }
  };

  // 홈 이동 핸들러
  const handleHomeRobot = async () => {
    try {
      showNotification('로봇 홈 이동 중...', 'info');
      
      const result = await homeRobot();
      
      if (result.data.homeRobot) {
        showNotification('🏠 로봇이 홈 위치로 이동했습니다!', 'success');
        setPosition({ x: 0, y: 0, z: 0 });
        refetchStatus();
        refetchPosition();
      }
    } catch (error) {
      showNotification(`홈 이동 실패: ${error.message}`, 'error');
    }
  };

  // 로봇 정지 핸들러
  const handleStopRobot = async () => {
    try {
      showNotification('로봇 정지 명령 전송 중...', 'info');
      
      const result = await stopRobot();
      
      if (result.data.stopRobot) {
        showNotification('⏹️ 로봇이 정지했습니다!', 'warning');
        refetchStatus();
      }
    } catch (error) {
      showNotification(`로봇 정지 실패: ${error.message}`, 'error');
    }
  };

  // 스크립트 실행 핸들러
  const handleExecuteScript = async () => {
    try {
      showNotification('스크립트 실행 중...', 'info');
      
      const result = await executeScript({
        variables: {
          script: script
        }
      });

      const executionResult = result.data.executeScript;
      
      if (executionResult.success) {
        showNotification(
          `✅ 스크립트 실행 성공! (${executionResult.executionTime}ms)`,
          'success'
        );
      } else {
        showNotification(
          `❌ 스크립트 실행 실패: ${executionResult.error}`,
          'error'
        );
      }
      
      refetchStatus();
      refetchPosition();
      
    } catch (error) {
      showNotification(`스크립트 실행 오류: ${error.message}`, 'error');
    }
  };

  const currentRobotStatus = robotStatusData?.robotStatus;
  const currentRobotPosition = robotPositionData?.robotPosition;

  return (
    <Box>
      {/* 완료 조건 표시 헤더 */}
      <Alert severity="success" sx={{ mb: 3 }}>
        <Typography variant="h6">
          🎯 7단계 완료 조건: "브라우저에서 버튼 클릭 → C++ 로봇 제어"
        </Typography>
        <Typography>
          아래 버튼들을 클릭하여 브라우저에서 직접 C++ Native Addon 기반 로봇을 제어해보세요!
        </Typography>
      </Alert>

      <Grid container spacing={3}>
        {/* 로봇 상태 모니터링 */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" gutterBottom>
              🤖 로봇 상태
            </Typography>
            
            {statusLoading ? (
              <Box display="flex" justifyContent="center">
                <CircularProgress />
              </Box>
            ) : (
              <Box>
                <Box display="flex" alignItems="center" mb={2}>
                  <Typography variant="body1" sx={{ mr: 2 }}>상태:</Typography>
                  <Chip 
                    label={currentRobotStatus?.status || 'UNKNOWN'}
                    color={currentRobotStatus?.status === 'IDLE' ? 'success' : 'warning'}
                    icon={<Settings />}
                  />
                </Box>
                
                <Box display="flex" alignItems="center" mb={2}>
                  <LocationOn color="primary" sx={{ mr: 1 }} />
                  <Typography variant="body1">
                    현재 위치: ({currentRobotPosition?.x || 0}, {currentRobotPosition?.y || 0}, {currentRobotPosition?.z || 0})
                  </Typography>
                </Box>
                
                <Box display="flex" alignItems="center" mb={2}>
                  <Speed color="primary" sx={{ mr: 1 }} />
                  <Typography variant="body1">
                    진행률: {currentRobotStatus?.progress || 0}%
                  </Typography>
                </Box>
                
                <Box display="flex" alignItems="center">
                  <Typography variant="body1" sx={{ mr: 2 }}>움직임:</Typography>
                  <Chip 
                    label={currentRobotStatus?.isMoving ? '이동 중' : '정지'}
                    color={currentRobotStatus?.isMoving ? 'warning' : 'default'}
                  />
                </Box>
              </Box>
            )}
          </Paper>
        </Grid>

        {/* 로봇 제어 패널 */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" gutterBottom>
              🎮 로봇 제어
            </Typography>
            
            {/* 위치 입력 */}
            <Box mb={3}>
              <Typography variant="subtitle2" gutterBottom>
                목표 위치 설정
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={4}>
                  <TextField
                    label="X"
                    type="number"
                    value={position.x}
                    onChange={(e) => handlePositionChange('x', e.target.value)}
                    size="small"
                    fullWidth
                  />
                </Grid>
                <Grid item xs={4}>
                  <TextField
                    label="Y"
                    type="number"
                    value={position.y}
                    onChange={(e) => handlePositionChange('y', e.target.value)}
                    size="small"
                    fullWidth
                  />
                </Grid>
                <Grid item xs={4}>
                  <TextField
                    label="Z"
                    type="number"
                    value={position.z}
                    onChange={(e) => handlePositionChange('z', e.target.value)}
                    size="small"
                    fullWidth
                  />
                </Grid>
              </Grid>
            </Box>

            {/* 속도 설정 */}
            <Box mb={3}>
              <Typography variant="subtitle2" gutterBottom>
                이동 속도: {speed}
              </Typography>
              <Slider
                value={speed}
                onChange={(e, newValue) => setSpeed(newValue)}
                min={100}
                max={1000}
                step={50}
                marks={[
                  { value: 100, label: '100' },
                  { value: 500, label: '500' },
                  { value: 1000, label: '1000' }
                ]}
              />
            </Box>

            {/* 제어 버튼들 (7단계 완료 조건 핵심!) */}
            <Box>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={4}>
                  <Button
                    variant="contained"
                    color="primary"
                    fullWidth
                    startIcon={<PlayArrow />}
                    onClick={handleMoveRobot}
                    disabled={moveLoading}
                  >
                    {moveLoading ? '이동 중...' : '이동'}
                  </Button>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Button
                    variant="contained"
                    color="secondary"
                    fullWidth
                    startIcon={<Home />}
                    onClick={handleHomeRobot}
                    disabled={homeLoading}
                  >
                    {homeLoading ? '홈 이동 중...' : '홈'}
                  </Button>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Button
                    variant="outlined"
                    color="error"
                    fullWidth
                    startIcon={<Stop />}
                    onClick={handleStopRobot}
                    disabled={stopLoading}
                  >
                    {stopLoading ? '정지 중...' : '정지'}
                  </Button>
                </Grid>
              </Grid>
            </Box>
          </Paper>
        </Grid>

        {/* 스크립트 실행 영역 */}
        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              📜 로봇 스크립트 실행
            </Typography>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              JavaScript로 로봇을 제어하는 스크립트를 작성하고 실행해보세요.
            </Typography>
            
            <TextField
              multiline
              rows={10}
              fullWidth
              value={script}
              onChange={(e) => setScript(e.target.value)}
              variant="outlined"
              sx={{ mb: 2, fontFamily: 'monospace' }}
            />
            
            <Button
              variant="contained"
              color="success"
              size="large"
              onClick={handleExecuteScript}
              disabled={scriptLoading}
              startIcon={<PlayArrow />}
            >
              {scriptLoading ? '스크립트 실행 중...' : '스크립트 실행'}
            </Button>
          </Paper>
        </Grid>

        {/* 완료 조건 달성 안내 */}
        <Grid item xs={12}>
          <Alert severity="info">
            <Typography variant="h6" gutterBottom>
              ✨ 7단계 완료 조건 달성 방법
            </Typography>
            <Typography component="div">
              1. 위의 <strong>"이동"</strong> 버튼을 클릭하여 로봇을 이동시키세요<br/>
              2. <strong>"홈"</strong> 버튼으로 로봇을 원점으로 이동시키세요<br/>
              3. <strong>"스크립트 실행"</strong> 버튼으로 JavaScript 스크립트를 실행하세요<br/>
              4. 모든 명령이 성공하면 <strong>"브라우저에서 버튼 클릭 → C++ 로봇 제어"</strong> 완료! 🎉
            </Typography>
          </Alert>
        </Grid>
      </Grid>
    </Box>
  );
}

export default RobotControlPage;