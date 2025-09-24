import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Chip,
  Box,
  Alert,
  CircularProgress,
  AppBar,
  Toolbar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Input
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Download as DownloadIcon,
  Upload as UploadIcon,
  Logout as LogoutIcon
} from '@mui/icons-material';
import { taskAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import TaskForm from './TaskForm';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const TaskList = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const { user, logout } = useAuth();

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const response = await taskAPI.getTasks();
      setTasks(response.data.results || response.data);
      setError('');
    } catch (error) {
      setError('Failed to fetch tasks');
      console.error('Error fetching tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = () => {
    setSelectedTask(null);
    setFormOpen(true);
  };

  const handleEditTask = (task) => {
    setSelectedTask(task);
    setFormOpen(true);
  };

  const handleDeleteTask = async (taskId) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      try {
        await taskAPI.deleteTask(taskId);
        toast.success('Task deleted successfully!');
        fetchTasks();
      } catch (error) {
        toast.error('Failed to delete task');
        console.error('Error deleting task:', error);
      }
    }
  };

  const handleExportTasks = async () => {
    try {
      const response = await taskAPI.exportTasks();
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `tasks_${new Date().toISOString().split('T')[0]}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Tasks exported successfully!');
    } catch (error) {
      toast.error('Failed to export tasks');
      console.error('Error exporting tasks:', error);
    }
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setUploadFile(file);
    }
  };

  const handleUploadTasks = async () => {
    if (!uploadFile) {
      toast.error('Please select a file');
      return;
    }

    try {
      setUploading(true);
      const response = await taskAPI.uploadTasks(uploadFile);
      toast.success(`Successfully uploaded ${response.data.created_tasks} tasks!`);

      if (response.data.errors && response.data.errors.length > 0) {
        response.data.errors.forEach((errorMsg, index) => {
          toast.error(`Error: ${errorMsg}`, {
            autoClose: 8000,
            pauseOnHover: true,
            closeOnClick: true,
          });
        });
      }

      setUploadOpen(false);
      setUploadFile(null);
      fetchTasks();
    } catch (error) {
      if (error.response && error.response.data) {
        const backendError = error.response.data;

        // 1. If it's a single error message (like missing columns)
        if (backendError.error) {
          toast.error(backendError.error);
        }

        // 2. If it's a list of row-level errors (optional, if your backend ever returns that)
        if (Array.isArray(backendError.errors)) {
          backendError.errors.forEach((msg) => toast.error(`Error: ${msg}`));
        }
      } else {
        // Fallback
        toast.error('Failed to upload tasks. Please try again.');
      }
    } finally {
      setUploading(false);
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'error';
      case 'medium': return 'warning';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'success';
      case 'in_progress': return 'info';
      case 'pending': return 'default';
      default: return 'default';
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Task Management - Welcome, {user?.first_name}!
          </Typography>
          <Button color="inherit" onClick={logout} startIcon={<LogoutIcon />}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4" component="h1">
            My Tasks
          </Typography>

          <Box>
            <Button
              variant="outlined"
              onClick={() => setUploadOpen(true)}
              startIcon={<UploadIcon />}
              sx={{ mr: 1 }}
            >
              Upload Tasks
            </Button>

            <Button
              variant="outlined"
              onClick={handleExportTasks}
              startIcon={<DownloadIcon />}
              sx={{ mr: 1 }}
            >
              Export to Excel
            </Button>

            <Button
              variant="contained"
              onClick={handleCreateTask}
              startIcon={<AddIcon />}
            >
              Add Task
            </Button>
          </Box>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Title</TableCell>
                <TableCell>Description</TableCell>
                <TableCell>Effort (Days)</TableCell>
                <TableCell>Due Date</TableCell>
                <TableCell>Priority</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {tasks.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    <Typography variant="body1" color="textSecondary">
                      No tasks found. Create your first task!
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                tasks.map((task) => (
                  <TableRow key={task.id}>
                    <TableCell>
                      <Typography variant="subtitle2">{task.title}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" noWrap sx={{ maxWidth: 200 }}>
                        {task.description || 'No description'}
                      </Typography>
                    </TableCell>
                    <TableCell>{task.effort_to_complete}</TableCell>
                    <TableCell>{task.due_date}</TableCell>
                    <TableCell>
                      <Chip
                        label={task.priority}
                        color={getPriorityColor(task.priority)}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={task.status.replace('_', ' ')}
                        color={getStatusColor(task.status)}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <IconButton
                        onClick={() => handleEditTask(task)}
                        color="primary"
                        size="small"
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton
                        onClick={() => handleDeleteTask(task.id)}
                        color="error"
                        size="small"
                      >
                        <DeleteIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Task Form Dialog */}
        <TaskForm
          open={formOpen}
          onClose={() => setFormOpen(false)}
          task={selectedTask}
          onSuccess={() => {
            fetchTasks();
            toast.success(selectedTask ? 'Task updated successfully!' : 'Task created successfully!');
          }}
        />

        {/* Upload Dialog */}
        <Dialog open={uploadOpen} onClose={() => setUploadOpen(false)}>
          <DialogTitle>Upload Tasks from File</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="textSecondary" gutterBottom>
              Upload a CSV or Excel file with columns: title, description, effort_to_complete, due_date
            </Typography>
            <Input
              type="file"
              onChange={handleFileUpload}
              accept=".csv,.xlsx,.xls"
              fullWidth
              sx={{ mt: 2 }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setUploadOpen(false)}>Cancel</Button>
            <Button onClick={handleUploadTasks} disabled={uploading || !uploadFile}>
              {uploading ? <CircularProgress size={20} /> : 'Upload'}
            </Button>
          </DialogActions>
        </Dialog>

        <ToastContainer position="bottom-right" />
      </Container>
    </>
  );
};

export default TaskList;