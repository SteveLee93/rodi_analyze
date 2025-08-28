// ProgramsPage.js - 프로그램 관리 페이지
import React, { useState } from 'react';
import { useQuery, useMutation } from '@apollo/client';
import {
  Grid,
  Paper,
  Typography,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Box
} from '@mui/material';
import { Add, Edit, Delete, PlayArrow } from '@mui/icons-material';

import { GET_PROGRAMS } from '../graphql/queries';
import { SAVE_PROGRAM, DELETE_PROGRAM, EXECUTE_SCRIPT } from '../graphql/mutations';

function ProgramsPage({ showNotification }) {
  const [open, setOpen] = useState(false);
  const [programName, setProgramName] = useState('');
  const [programScript, setProgramScript] = useState('');

  const { data, loading, refetch } = useQuery(GET_PROGRAMS);
  const [saveProgram] = useMutation(SAVE_PROGRAM);
  const [deleteProgram] = useMutation(DELETE_PROGRAM);
  const [executeScript] = useMutation(EXECUTE_SCRIPT);

  const handleSaveProgram = async () => {
    try {
      await saveProgram({
        variables: {
          program: {
            name: programName,
            script: programScript
          }
        }
      });
      
      showNotification('프로그램이 저장되었습니다!', 'success');
      setOpen(false);
      setProgramName('');
      setProgramScript('');
      refetch();
    } catch (error) {
      showNotification(`저장 실패: ${error.message}`, 'error');
    }
  };

  const handleExecuteProgram = async (script) => {
    try {
      await executeScript({
        variables: { script }
      });
      showNotification('프로그램이 실행되었습니다!', 'success');
    } catch (error) {
      showNotification(`실행 실패: ${error.message}`, 'error');
    }
  };

  return (
    <Box>
      <Paper sx={{ p: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h5">저장된 프로그램</Typography>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setOpen(true)}
          >
            새 프로그램
          </Button>
        </Box>

        {data?.programs?.length > 0 ? (
          <List>
            {data.programs.map((program) => (
              <ListItem key={program.id} divider>
                <ListItemText
                  primary={program.name}
                  secondary={`생성: ${new Date(program.createdAt).toLocaleString()}`}
                />
                <ListItemSecondaryAction>
                  <IconButton
                    edge="end"
                    onClick={() => handleExecuteProgram(program.script)}
                  >
                    <PlayArrow />
                  </IconButton>
                </ListItemSecondaryAction>
              </ListItem>
            ))}
          </List>
        ) : (
          <Typography color="text.secondary">
            저장된 프로그램이 없습니다. 새 프로그램을 만들어보세요!
          </Typography>
        )}
      </Paper>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>새 프로그램 생성</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="프로그램 이름"
            fullWidth
            value={programName}
            onChange={(e) => setProgramName(e.target.value)}
            sx={{ mb: 2 }}
          />
          <TextField
            margin="dense"
            label="스크립트"
            multiline
            rows={10}
            fullWidth
            value={programScript}
            onChange={(e) => setProgramScript(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>취소</Button>
          <Button onClick={handleSaveProgram} variant="contained">저장</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default ProgramsPage;