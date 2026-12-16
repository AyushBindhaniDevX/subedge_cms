import { useMemo, useState } from 'react';
import { ExternalLink, Pencil, Plus, Search } from 'lucide-react';
import { ProjectFormModal } from '../components/forms/ProjectFormModal';
import { Button, Card, EmptyState, Input, Select, StatusBadge } from '../components/ui/primitives';
import { useClients, useOperations, useProjects, useSchemas, useTasks } from '../hooks/useOpsData';
import { formatDate } from '../lib/utils';
import type { ProjectRecord } from '../types/api';

export function ProjectsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [clientId, setClientId] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectRecord | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: schemas } = useSchemas();
  const { data: clientsRes } = useClients();
  const { data: projectsRes, isLoading } = useProjects({
    search: search || undefined,
    status,
    clientId,
  });
  const { data: tasksRes } = useTasks({ projectId: selectedId || undefined });
  const { data: opsRes } = useOperations({ projectId: selectedId || undefined });

  const statusOptions = schemas?.projects?.properties?.['Status']?.options || [];
  const clientMap = useMemo(
    () => new Map((clientsRes?.items || []).map((c) => [c.id, c.clientName])),
    [clientsRes],
  );
  const projects = projectsRes?.items || [];
  const selectedProject = projects.find((p) => p.id === selectedId) || null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Projects</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Track client deliverables, deadlines, and progress rollups.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Project
        </Button>
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              className="pl-9"
            />
          </div>
          <Select value={clientId} onChange={(e) => setClientId(e.target.value)}>
            <option value="all">All Clients</option>
            {(clientsRes?.items || []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.clientName}
              </option>
            ))}
          </Select>
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All Statuses</option>
            {statusOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {isLoading ? (
        <Card className="p-8 text-center text-sm text-[#6a6a6a]">Loading projects...</Card>
      ) : projects.length === 0 ? (
        <EmptyState
          title="No projects found"
          description="Create a project and link it to a client."
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> Add Project
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className={selectedProject ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Project</th>
                      <th className="px-4 py-3">Client</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Priority</th>
                      <th className="px-4 py-3">Timeline</th>
                      <th className="px-4 py-3">Progress</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {projects.map((p) => (
                      <tr
                        key={p.id}
                        onClick={() => setSelectedId(p.id)}
                        className={`cursor-pointer transition-colors hover:bg-slate-50/80 ${
                          selectedId === p.id ? 'bg-sky-50/60' : ''
                        }`}
                      >
                        <td className="px-4 py-3 font-medium text-slate-900">{p.name}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {p.clientIds.map((cid) => clientMap.get(cid) || 'Client').join(', ') || '—'}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge value={p.status} />
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge value={p.priority} />
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {p.startDate || p.endDate ? `${formatDate(p.startDate)} → ${formatDate(p.endDate)}` : '—'}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-sky-600"
                                style={{ width: `${Math.min(100, Math.max(0, p.progress ?? 0))}%` }}
                              />
                            </div>
                            <span className="text-xs text-slate-600">{p.progress ?? 0}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setEditing(p);
                                setFormOpen(true);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <a
                              href={p.url}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          {selectedProject && (
            <Card className="p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">{selectedProject.name}</h2>
                  <p className="text-xs text-slate-500">Related tasks & updates</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setSelectedId(null)}>
                  Close
                </Button>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Tasks ({tasksRes?.items?.length || 0})
                </h3>
                <div className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {(tasksRes?.items || []).length === 0 ? (
                    <p className="p-3 text-xs text-slate-400">No tasks linked</p>
                  ) : (
                    (tasksRes?.items || []).map((t) => (
                      <div key={t.id} className="flex items-center justify-between px-3 py-2 text-xs">
                        <span className="truncate font-medium text-slate-800">{t.name}</span>
                        <StatusBadge value={t.status} />
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Project Updates ({opsRes?.items?.length || 0})
                </h3>
                <div className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {(opsRes?.items || []).length === 0 ? (
                    <p className="p-3 text-xs text-slate-400">No updates yet</p>
                  ) : (
                    (opsRes?.items || []).map((o) => (
                      <div key={o.id} className="px-3 py-2 text-xs">
                        <div className="font-medium text-slate-800">{o.title}</div>
                        <div className="text-[11px] text-slate-400">
                          {o.updateType} · {formatDate(o.createdTime)}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      <ProjectFormModal open={formOpen} onClose={() => setFormOpen(false)} initial={editing} />
    </div>
  );
}
