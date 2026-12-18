import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/Login';
import ProjectBoard from './pages/ProjectBoard';
import ProjectForm from './pages/ProjectForm';
import Register from './pages/Register';
import WorkspaceHome from './pages/WorkspaceHome';
import Workspaces from './pages/Workspaces';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<Layout />}>
        <Route path="/workspaces" element={<Workspaces />} />
        <Route path="/workspaces/:id" element={<WorkspaceHome />} />
        <Route path="/workspaces/:id/projects/new" element={<ProjectForm />} />
        <Route path="/workspaces/:id/projects/:projectId" element={<ProjectBoard />} />
        <Route path="/workspaces/:id/projects/:projectId/edit" element={<ProjectForm />} />
      </Route>
      <Route path="*" element={<Navigate to="/workspaces" replace />} />
    </Routes>
  );
}