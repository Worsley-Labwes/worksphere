import { useEffect, useState, type DragEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError } from '../api';
import { useAuth } from '../auth';
import TaskForm from '../components/TaskForm';
import { useFetch } from '../useFetch';
import type { Member, Priority, ProjectDetail, Task, TaskStatus, Workspace } from '../types';

const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: 'todo', label: 'To do' },
  { status: 'in_progress', label: 'In progress' },
  { status: 'done', label: 'Done' },
];

const PRIORITY_STYLE: Record<Priority, string> = {
  high: 'bg-red-100 text-red-700',
  medium: 'bg-amber-100 text-amber-700',
  low: 'bg-green-100 text-green-700',
};

// Today's date in the browser's own timezone, as YYYY-MM-DD.
const todayLocal = () => new Date().toLocaleDateString('en-CA');

export default function ProjectBoard() {
  const { id = '', projectId = '' } = useParams();
  const { user } = useAuth();
  const workspace = useFetch<{ data: Workspace }>(`/workspaces/${id}`);
  const project = useFetch<{ data: ProjectDetail }>(`/workspaces/${id}/projects/${projectId}`);
  const members = useFetch<{ data: Member[] }>(`/workspaces/${id}/members`);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null);

  useEffect(() => {
    if (project.data) setTasks(project.data.data.tasks ?? []);
  }, [project.data]);

  if (project.error || workspace.error) {
    return (
      <div className="space-y-2">
        <p className="text-red-600">Project not found.</p>
        <Link to={`/workspaces/${id}`} className="text-indigo-600 underline">
          Back to the workspace
        </Link>
      </div>
    );
  }
  if (!project.data || !workspace.data) return <p className="text-slate-500">Loading…</p>;

  const p = project.data.data;
  const isManager = workspace.data.data.role !== 'member';
  const me = user?.id;
  const closed = p.status === 'archived' || p.status === 'completed';

  const canMove = (t: Task) => isManager || t.assigned_to === me || t.created_by === me;
  const canDelete = (t: Task) => isManager || t.created_by === me;

  const total = tasks.length;
  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const pct = total ? Math.round((doneCount / total) * 100) : 0;

  async function move(task: Task, status: TaskStatus) {
    if (task.status === status) return;
    const previous = tasks;
    setMessage(null);
    setTasks((list) => list.map((t) => (t.id === task.id ? { ...t, status } : t)));
    try {
      await api(`/workspaces/${id}/tasks/${task.id}/status`, { method: 'PATCH', body: { status } });
    } catch (err) {
      setTasks(previous);
      setMessage(err instanceof ApiError ? err.message : 'Could not move the task.');
    }
  }

  async function remove(task: Task) {
    if (!window.confirm(`Delete “${task.title}”?`)) return;
    setMessage(null);
    try {
      await api(`/workspaces/${id}/tasks/${task.id}`, { method: 'DELETE' });
      setTasks((list) => list.filter((t) => t.id !== task.id));
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : 'Could not delete the task.');
    }
  }

  function onDrop(e: DragEvent, status: TaskStatus) {
    e.preventDefault();
    setDragOver(null);
    const task = tasks.find((t) => t.id === Number(e.dataTransfer.getData('text/plain')));
    if (!task) return;
    if (canMove(task)) move(task, status);
    else setMessage('You can only move tasks assigned to you or created by you.');
  }

  return (
    <div className="space-y-6">
      <div>
        <Link to={`/workspaces/${id}`} className="text-sm text-indigo-600 underline">
          ← {workspace.data.data.name}
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">{p.name}</h1>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">{p.status}</span>
          {isManager && (
            <Link to={`/workspaces/${id}/projects/${p.id}/edit`} className="text-sm text-indigo-600 underline">
              Edit project
            </Link>
          )}
        </div>
        {p.description && <p className="mt-2 whitespace-pre-line text-slate-700">{p.description}</p>}
        <p className="mt-1 text-sm text-slate-500">Deadline: {p.deadline ?? 'not set'}</p>
        <div className="mt-3 h-2 rounded bg-slate-200">
          <div className="h-2 rounded bg-indigo-600" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1 text-xs text-slate-500">
          {doneCount} of {total} tasks done ({pct}%)
        </p>
      </div>

      {message && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{message}</p>}

      {closed ? (
        <p className="rounded border bg-slate-100 px-3 py-2 text-sm">
          This project is {p.status}, so new tasks can&apos;t be added.
        </p>
      ) : (
        <TaskForm
          workspaceId={id}
          projectId={projectId}
          members={members.data?.data ?? []}
          onCreated={(task) => setTasks((list) => [...list, task])}
        />
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {COLUMNS.map((col) => (
          <div
            key={col.status}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(col.status);
            }}
            onDragLeave={() => setDragOver(null)}
            onDrop={(e) => onDrop(e, col.status)}
            className={`min-h-40 rounded-lg bg-slate-100 p-3 ${dragOver === col.status ? 'ring-2 ring-indigo-400' : ''}`}
          >
            <h2 className="mb-3 font-semibold">
              {col.label}{' '}
              <span className="text-sm font-normal text-slate-500">
                ({tasks.filter((t) => t.status === col.status).length})
              </span>
            </h2>

            <div className="space-y-2">
              {tasks
                .filter((t) => t.status === col.status)
                .map((t) => {
                  const overdue = t.due_date !== null && t.status !== 'done' && t.due_date < todayLocal();
                  return (
                    <div
                      key={t.id}
                      draggable={canMove(t)}
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', String(t.id))}
                      className={`rounded border bg-white p-3 shadow-sm ${canMove(t) ? 'cursor-grab' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-medium">{t.title}</span>
                        <span className={`rounded-full px-2 py-0.5 text-xs ${PRIORITY_STYLE[t.priority]}`}>
                          {t.priority}
                        </span>
                      </div>
                      {t.description && <p className="mt-1 text-sm text-slate-600">{t.description}</p>}
                      <p className="mt-2 text-xs text-slate-500">
                        {t.assignee ? `Assigned to ${t.assignee.name}` : 'Unassigned'}
                        {t.due_date && (
                          <span className={overdue ? 'ml-2 font-semibold text-red-600' : 'ml-2'}>
                            Due {t.due_date}
                            {overdue ? ' (overdue)' : ''}
                          </span>
                        )}
                      </p>

                      <div className="mt-2 flex flex-wrap gap-1">
                        {canMove(t) &&
                          COLUMNS.filter((c) => c.status !== t.status).map((c) => (
                            <button
                              key={c.status}
                              onClick={() => move(t, c.status)}
                              className="rounded border px-2 py-0.5 text-xs hover:bg-slate-100"
                            >
                              → {c.label}
                            </button>
                          ))}
                        {canDelete(t) && (
                          <button
                            onClick={() => remove(t)}
                            className="rounded border px-2 py-0.5 text-xs text-red-600 hover:bg-red-50"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}