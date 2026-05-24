import { useState } from 'react';
import { Users, Plus, Pencil, Trash2, Check, X, Shield, Eye, Briefcase } from 'lucide-react';

type Role = 'Admin' | 'Prüfer' | 'Entscheider';

interface AppUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: 'aktiv' | 'inaktiv';
  lastLogin: string;
}

const ROLE_META: Record<Role, { icon: React.FC<{ className?: string }>; color: string; desc: string }> = {
  Admin:       { icon: Shield,   color: 'bg-[#1F2937] text-[#0A0F1E] border-primary-200', desc: 'Vollzugriff, Nutzerverwaltung, alle Einstellungen' },
  Prüfer:      { icon: Eye,      color: 'bg-[#1A1500] text-amber-700 border-amber-900/40',       desc: 'Dokumente hochladen und analysieren, keine Verwaltung' },
  Entscheider: { icon: Briefcase,color: 'bg-[#0A1A0F] text-emerald-700 border-emerald-900/40', desc: 'Lese-Zugriff, Freigaben erteilen, keine Analysen' },
};

const INITIAL_USERS: AppUser[] = [
  { id: '1', name: 'Dr. Anna Fischer',   email: 'a.fischer@firma.de',   role: 'Admin',       status: 'aktiv',   lastLogin: '2026-05-08T09:15:00Z' },
  { id: '2', name: 'Markus Bauer',       email: 'm.bauer@firma.de',     role: 'Prüfer',      status: 'aktiv',   lastLogin: '2026-05-07T14:30:00Z' },
  { id: '3', name: 'Sandra Müller',      email: 's.mueller@firma.de',   role: 'Entscheider', status: 'aktiv',   lastLogin: '2026-05-06T10:00:00Z' },
  { id: '4', name: 'Thomas Schneider',   email: 't.schneider@firma.de', role: 'Prüfer',      status: 'inaktiv', lastLogin: '2026-04-20T08:45:00Z' },
];

function RoleBadge({ role }: { role: Role }) {
  const { icon: Icon, color } = ROLE_META[role];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-xs font-semibold ${color}`}>
      <Icon className="w-3 h-3" />
      {role}
    </span>
  );
}

export function UserManagement() {
  const [users, setUsers] = useState<AppUser[]>(INITIAL_USERS);
  const [editId, setEditId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState<Role>('Prüfer');
  const [showAdd, setShowAdd] = useState(false);
  const [newUser, setNewUser] = useState({ name: '', email: '', role: 'Prüfer' as Role });

  const startEdit = (u: AppUser) => { setEditId(u.id); setEditRole(u.role); };
  const saveEdit = () => {
    setUsers(prev => prev.map(u => u.id === editId ? { ...u, role: editRole } : u));
    setEditId(null);
  };

  const deleteUser = (id: string) => setUsers(prev => prev.filter(u => u.id !== id));

  const addUser = () => {
    if (!newUser.name || !newUser.email) return;
    setUsers(prev => [...prev, {
      id: Date.now().toString(),
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      status: 'aktiv',
      lastLogin: new Date().toISOString(),
    }]);
    setNewUser({ name: '', email: '', role: 'Prüfer' });
    setShowAdd(false);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-[#1F2937] rounded-md flex items-center justify-center">
            <Users className="w-5 h-5 text-[#0A0F1E]" />
          </div>
          <div>
            <p className="text-label mb-1">ComplianceIQ · Verwaltung</p>
            <h1 className="text-xl font-semibold text-[#F9FAFB]">Nutzerverwaltung</h1>
            <p className="text-sm text-[#9CA3AF] mt-0.5">Rollen und Zugriffsrechte für Compliance-Verantwortliche</p>
          </div>
        </div>
        <button onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary-950 text-white rounded-md text-sm font-semibold hover:bg-primary-800 transition-colors">
          <Plus className="w-4 h-4" />
          Nutzer anlegen
        </button>
      </div>

      {/* Role legend */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {(Object.entries(ROLE_META) as [Role, typeof ROLE_META[Role]][]).map(([role, meta]) => {
          const Icon = meta.icon;
          return (
            <div key={role} className="bg-[#111827] border border-[#1F2937] rounded p-4 flex items-start gap-3">
              <div className={`w-8 h-8 rounded-md flex items-center justify-center flex-shrink-0 ${meta.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#F9FAFB]">{role}</p>
                <p className="text-xs text-[#9CA3AF] mt-0.5 leading-relaxed">{meta.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add user form */}
      {showAdd && (
        <div className="bg-[#111827] border border-[#1F2937] rounded p-5">
          <p className="text-sm font-semibold text-[#F9FAFB] mb-4">Neuen Nutzer anlegen</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
            <input
              type="text" placeholder="Vollständiger Name"
              value={newUser.name} onChange={e => setNewUser(p => ({ ...p, name: e.target.value }))}
              className="px-3 py-2 border border-[#1F2937] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
            />
            <input
              type="email" placeholder="E-Mail-Adresse"
              value={newUser.email} onChange={e => setNewUser(p => ({ ...p, email: e.target.value }))}
              className="px-3 py-2 border border-[#1F2937] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
            />
            <select
              value={newUser.role} onChange={e => setNewUser(p => ({ ...p, role: e.target.value as Role }))}
              className="px-3 py-2 border border-[#1F2937] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-300">
              {(['Admin', 'Prüfer', 'Entscheider'] as Role[]).map(r => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div className="flex gap-2">
            <button onClick={addUser}
              className="px-4 py-2 bg-primary-950 text-white rounded-md text-sm font-semibold hover:bg-primary-800 transition-colors">
              Anlegen
            </button>
            <button onClick={() => setShowAdd(false)}
              className="px-4 py-2 border border-[#1F2937] text-[#9CA3AF] rounded-md text-sm hover:bg-[#1F2937]">
              Abbrechen
            </button>
          </div>
        </div>
      )}

      {/* User table */}
      <div className="bg-[#111827] border border-[#1F2937] rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#1F2937] bg-[#1F2937]">
                {['Name', 'E-Mail', 'Rolle', 'Status', 'Letzter Login', 'Aktionen'].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-xs font-medium text-[#6B7280] whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {users.map(user => (
                <tr key={user.id} className="hover:bg-[#1F2937] transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-bold text-[#0A0F1E]">{user.name[0]}</span>
                      </div>
                      <span className="font-semibold text-[#F9FAFB] text-sm">{user.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#9CA3AF]">{user.email}</td>
                  <td className="px-5 py-3.5">
                    {editId === user.id ? (
                      <select value={editRole} onChange={e => setEditRole(e.target.value as Role)}
                        className="px-2 py-1 border border-[#1F2937] rounded text-xs focus:outline-none focus:ring-2 focus:ring-primary-300">
                        {(['Admin', 'Prüfer', 'Entscheider'] as Role[]).map(r => <option key={r}>{r}</option>)}
                      </select>
                    ) : (
                      <RoleBadge role={user.role} />
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                      user.status === 'aktiv'
                        ? 'bg-[#0A1A0F] text-emerald-700 border-emerald-900/40'
                        : 'bg-[#1F2937] text-[#9CA3AF] border-[#1F2937]'
                    }`}>
                      {user.status === 'aktiv' ? 'Aktiv' : 'Inaktiv'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#6B7280] whitespace-nowrap">
                    {new Date(user.lastLogin).toLocaleDateString('de-DE', { dateStyle: 'medium' })}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-1">
                      {editId === user.id ? (
                        <>
                          <button onClick={saveEdit}
                            className="p-1.5 text-emerald-600 hover:bg-[#0A1A0F] rounded-md transition-colors">
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => setEditId(null)}
                            className="p-1.5 text-[#6B7280] hover:bg-[#1F2937] rounded-md transition-colors">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button onClick={() => startEdit(user)}
                            className="p-1.5 text-[#6B7280] hover:text-[#0A0F1E] hover:bg-[#1F2937] rounded-md transition-colors">
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => deleteUser(user.id)}
                            className="p-1.5 text-[#6B7280] hover:text-red-600 hover:bg-[#1F0A0A] rounded-md transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
