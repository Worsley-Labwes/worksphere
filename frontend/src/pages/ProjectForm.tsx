import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, ApiError } from '../api';
import Field from '../components/Field';
import type { Project, ProjectStatus } from '../types';

const fieldClass = 'mt-1 w-full rounded border border-slate-300 px-3 py-2 font-normal';

export default function ProjectForm() {
  const { id = '', projectId } = useParams();
  const editing = projectId !== undefined;
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('planning');
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing) return;

    api<{ data: Project }>(`/workspaces/${id}/projects/${projectId}`)
      .then(({ data }) => {
        setName(data.name);
        setDescription(data.description ?? '');
        setDeadline(data.deadline ?? '');
        setStatus(data.status);
      })
      .catch(() => setLoadError(true));
  }, [editing, id, projectId]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});

    const body = {
      name,
      description: description || null,
      deadline: deadline || null,
      ...(editing ? { status } : {}),
    };

    try {
      if (editing) {
        await api(`/workspaces/${id}/projects/${projectId}`, { method: 'PATCH', body });
        navigate(`/workspaces/${id}/projects/${projectId}`);
      } else {
        const res = await api<{ data: Project }>(`/workspaces/${id}/projects`, { method: 'POST', body });
        navigate(`/workspaces/${id}/projects/${res.data.id}`);
      }
    } catch (err) {
      setErrors(err instanceof ApiError ? { ...err.errors, form: [err.message] } : { form: ['Something went wrong'] });
    } finally {
      setBusy(false);
    }
  }

  if (loadError) return <p className="text-red-600">Project not found.</p>;

  const backTo = editing ? `/workspaces/${id}/projects/${projectId}` : `/workspaces/${id}`;

  return (
    <div className="max-w-md space-y-4">
      <Link to={backTo} className="text-sm text-indigo-600 underline">
        ← Back
      </Link>
      <h1 className="text-2xl font-bold">{editing ? 'Edit project' : 'New project'}</h1>

      <form onSubmit={submit} className="space-y-3 rounded-lg border bg-white p-4 shadow-sm">
        <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} required error={errors.name?.[0]} />

        <label className="block text-sm font-medium">
          Description
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            className={fieldClass}
          />
          {errors.description && <span className="block font-normal text-red-600">{errors.description[0]}</span>}
        </label>

        <Field
          label="Deadline"
          type="date"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
          error={errors.deadline?.[0]}
        />

        {editing && (
          <label className="block text-sm font-medium">
            Status
            <select value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)} className={fieldClass}>
              <option value="planning">Planning</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </select>
            {errors.status && <span className="block font-normal text-red-600">{errors.status[0]}</span>}
          </label>
        )}

        {errors.form && !errors.name && !errors.deadline && !errors.status && (
          <p className="text-sm text-red-600">{errors.form[0]}</p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="rounded bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {busy ? 'Saving…' : editing ? 'Save changes' : 'Create project'}
        </button>
      </form>
    </div>
  );
}