import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../api';
import { useFetch } from '../useFetch';
import Field from './Field';
import type { Invitation, Role } from '../types';

interface Props {
  workspaceId: string;
  myRole: Role;
  onInvited: () => void;
}

export default function InvitePanel({ workspaceId, myRole, onInvited }: Props) {
  const pending = useFetch<{ data: Invitation[] }>(`/workspaces/${workspaceId}/invitations`);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'member' | 'admin'>('member');
  const [error, setError] = useState<string | undefined>();
  const [notice, setNotice] = useState<string | undefined>();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    setNotice(undefined);
    try {
      await api(`/workspaces/${workspaceId}/invitations`, { method: 'POST', body: { email, role } });
      setNotice(
        `Invitation created for ${email}. They can accept it on their Workspaces page after logging in with that email.`,
      );
      setEmail('');
      setRole('member');
      pending.reload();
      onInvited();
    } catch (err) {
      setError(
        err instanceof ApiError ? (err.errors.email?.[0] ?? err.errors.role?.[0] ?? err.message) : 'Something went wrong',
      );
    }
  }

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Invite someone</h2>
      <form onSubmit={submit} className="max-w-sm space-y-3 rounded-lg border bg-white p-4 shadow-sm">
        <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required error={error} />
        {myRole === 'owner' && (
          <label className="block text-sm font-medium">
            Role
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as 'member' | 'admin')}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 font-normal"
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </label>
        )}
        <button type="submit" className="rounded bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700">
          Create invitation
        </button>
        {notice && <p className="text-sm text-green-700">{notice}</p>}
      </form>

      {pending.data && pending.data.data.length > 0 && (
        <div>
          <h3 className="mb-1 text-sm font-semibold">Pending invitations</h3>
          <ul className="space-y-1 text-sm">
            {pending.data.data.map((inv) => (
              <li key={inv.id} className="rounded border bg-white px-3 py-2">
                {inv.email} as {inv.role}
                <span className="ml-2 text-xs text-slate-500">
                  expires {new Date(inv.expires_at).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}