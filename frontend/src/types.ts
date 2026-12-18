export type Role = 'owner' | 'admin' | 'member';
export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type Priority = 'low' | 'medium' | 'high';
export type ProjectStatus = 'planning' | 'active' | 'completed' | 'archived';

export interface User {
  id: number;
  name: string;
  email: string;
}

export interface Workspace {
  id: number;
  name: string;
  role: Role;
  created_at: string;
}

export interface Member {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface Invitation {
  id: number;
  email: string;
  role: Role;
  status: string;
  expires_at: string;
  workspace?: { id: number; name: string };
  token?: string;
}

export interface Task {
  id: number;
  project_id: number;
  title: string;
  description: string | null;
  priority: Priority;
  status: TaskStatus;
  due_date: string | null;
  overdue: boolean;
  assigned_to: number | null;
  assignee?: User | null;
  created_by: number;
  created_at: string;
}

export interface Project {
  id: number;
  workspace_id: number;
  name: string;
  description: string | null;
  status: ProjectStatus;
  deadline: string | null;
  tasks_count?: number;
  done_tasks_count?: number;
  progress?: number;
}

export interface ProjectDetail extends Project {
  tasks: Task[];
}

export interface Stats {
  projects: { total: number; by_status: Record<string, number> };
  tasks: {
    total: number;
    by_status: Record<TaskStatus, number>;
    completion: number;
    overdue: number;
    mine: number;
  };
  team: { id: number; name: string; assigned: number; done: number }[];
}

export interface Activity {
  id: number;
  action: string;
  description: string;
  user: { id: number; name: string } | null;
  created_at: string;
}