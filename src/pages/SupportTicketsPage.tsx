import { useMemo, useState } from 'react';
import { CheckCircle, Columns3, List, Pencil, Plus, Search } from 'lucide-react';
import { StaffUpdateFormModal } from '../components/forms/StaffUpdateFormModal';
import { Button, Card, ConfirmDialog, EmptyState, Input, Select, StatusBadge } from '../components/ui/primitives';
import { useClients, useOperations, useProjects, useSchemas, useUpdateOperation } from '../hooks/useOpsData';
import { formatDate } from '../lib/utils';
import type { OperationRecord } from '../types/api';

export function SupportTicketsPage() {
  const [view, setView] = useState<'table' | 'board'>('table');
  const [search, setSearch] = useState('');
  const [clientId, setClientId] = useState('all');
  const [projectId, setProjectId] = useState('all');
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<OperationRecord | null>(null);
  const [confirmResolve, setConfirmResolve] = useState<OperationRecord | null>(null);

  const { data: schemas } = useSchemas();
  const { data: clientsRes } = useClients();
  const { data: projectsRes } = useProjects();
  const { data: opsRes, isLoading } = useOperations({
    ticketsOnly: true,
    search: search || undefined,
    clientId,
    projectId,
    status,
    priority,
  });
  const updateOp = useUpdateOperation();

  const statusOptions = schemas?.operations?.properties?.['Current Status']?.options || [
    'Open',
    'In Progress',
    'Waiting on Client',
    'Resolved',
    'Closed',
  ];
  const priorityOptions = schemas?.operations?.properties?.['Priority']?.options || ['Low', 'Medium', 'High', 'Urgent'];

  const clientMap = useMemo(
    () => new Map((clientsRes?.items || []).map((c) => [c.id, c.clientName])),
    [clientsRes],
  );
  const projectMap = useMemo(
    () => new Map((projectsRes?.items || []).map((p) => [p.id, p.name])),
    [projectsRes],
  );

  const tickets = opsRes?.items || [];

  const handleResolve = async () => {
    if (!confirmResolve) return;
    await updateOp.mutateAsync({
      id: confirmResolve.id,
      data: { currentStatus: 'Resolved' },
    });
    setConfirmResolve(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Support Tickets</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Client issues and support requests tracked in SubEdge CMS.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setView('table')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                view === 'table' ? 'bg-sky-50 text-sky-700' : 'text-slate-600'
              }`}
            >
              <List className="h-3.5 w-3.5" /> Table
            </button>
            <button
              type="button"
              onClick={() => setView('board')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                view === 'board' ? 'bg-sky-50 text-sky-700' : 'text-slate-600'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" /> Board
            </button>
          </div>
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            New Ticket
          </Button>
        </div>
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tickets..."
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
          <Select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="all">All Projects</option>
            {(projectsRes?.items || []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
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
          <Select value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option value="all">All Priorities</option>
            {priorityOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {isLoading ? (
        <Card className="p-8 text-center text-sm text-slate-500">Loading support tickets...</Card>
      ) : tickets.length === 0 ? (
        <EmptyState
          title="No support tickets found"
          description="Create a new support ticket or adjust your filters."
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> Create Ticket
            </Button>
          }
        />
      ) : view === 'board' ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {statusOptions.map((col) => {
            const colItems = tickets.filter((t) => (t.currentStatus || 'Open') === col);
            return (
              <div key={col} className="rounded-xl border border-slate-200 bg-slate-100/60 p-3">
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-slate-700">{col}</span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-500">
                    {colItems.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {colItems.map((ticket) => (
                    <Card key={ticket.id} className="p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          {ticket.updateId && (
                            <span className="text-[10px] font-medium text-slate-400">{ticket.updateId}</span>
                          )}
                          <div className="text-xs font-medium text-slate-900">{ticket.title}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(ticket);
                            setFormOpen(true);
                          }}
                          className="text-slate-400 hover:text-slate-700"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <StatusBadge value={ticket.priority} />
                        <span className="text-[11px] text-slate-500">{formatDate(ticket.followUpDate)}</span>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Ticket</th>
                  <th className="px-4 py-3">Client / Project</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Follow-up</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tickets.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 text-xs font-mono text-slate-500">{t.updateId || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{t.title}</div>
                      {t.nextAction && <div className="text-xs text-slate-500">Next: {t.nextAction}</div>}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div>{t.clientIds.map((cid) => clientMap.get(cid)).join(', ') || '—'}</div>
                      <div className="text-[11px] text-slate-400">
                        {t.projectIds.map((pid) => projectMap.get(pid)).join(', ')}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={t.currentStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={t.priority} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{formatDate(t.followUpDate)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        {t.currentStatus !== 'Resolved' && t.currentStatus !== 'Closed' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmResolve(t)}
                            title="Resolve Ticket"
                          >
                            <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditing(t);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <StaffUpdateFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        initial={editing}
        defaultUpdateType="Issue / Support Ticket"
      />
      <ConfirmDialog
        open={Boolean(confirmResolve)}
        onClose={() => setConfirmResolve(null)}
        onConfirm={handleResolve}
        loading={updateOp.isPending}
        title="Resolve Support Ticket"
        message={`Mark ticket "${confirmResolve?.title}" as Resolved?`}
        confirmLabel="Resolve Ticket"
      />
    </div>
  );
}
