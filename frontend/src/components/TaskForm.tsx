import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../api';
import Field from './Field';
import type { Member, Priority, Task } from '../types';

interface Props {
  workspaceId: string;
  projectId: string;
  members: Member[];
  onCreated: (task: Task) => void;
}

const selectClass = 'mt-1 w-full rounded border border-slate-300 px-3 py-2 font-normal';

export default function TaskForm({ workspaceId, projectId, members, onCreated }: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [assignedTo, setAssignedTo] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const res = await api<{ data: Task }>(`/workspaces/${workspaceId}/projects/${projectId}/tasks`, {
        method: 'POST',
        body: {
          title,
          description: description || null,
          priority,
          assigned_to: assignedTo ? Number(assignedTo) : null,
          due_date: dueDate || null,
        },
      });
      onCreated(res.data);
      setTitle('');
      setDescription('');
      setPriority('medium');
      setAssignedTo('');
      setDueDate('');
    } catch (err) {
      setErrors(err instanceof ApiError ? err.errors : { title: ['Something went wrong'] });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border bg-white p-4 shadow-sm">
      <h2 className="font-semibold">Add a task</h2>
      <Field
        label="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
        error={errors.title?.[0] ?? errors.project?.[0]}
      />
      <label className="block text-sm font-medium">
        Description
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          className={selectClass}
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-sm font-medium">
          Priority
          <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)} className={selectClass}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
        <label className="block text-sm font-medium">
          Assign to
          <select value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} className={selectClass}>
            <option value="">Unassigned</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          {errors.assigned_to && <span className="block font-normal text-red-600">{errors.assigned_to[0]}</span>}
        </label>
        <Field
          label="Due date"
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          error={errors.due_date?.[0]}
        />
      </div>
      <button
        type="submit"
        disabled={busy}
        className="rounded bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
      >
        {busy ? 'Adding…' : 'Add task'}
      </button>
    </form>
  );
}