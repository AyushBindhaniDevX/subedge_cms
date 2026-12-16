import { useMemo, useState } from 'react';
import { Pencil, Plus, Search } from 'lucide-react';
import { StaffUpdateFormModal } from '../components/forms/StaffUpdateFormModal';
import { Button, Card, EmptyState, Input, Select, StatusBadge } from '../components/ui/primitives';
import { useClients, useOperations, useProjects, useSchemas } from '../hooks/useOpsData';
import { formatDate } from '../lib/utils';
import type { OperationRecord } from '../types/api';

export function OperationsUpdatesPage() {
  const [search, setSearch] = useState('');
  const [updateType, setUpdateType] = useState('all');
  const [clientId, setClientId] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<OperationRecord | null>(null);

  const { data: schemas } = useSchemas();
  const { data: clientsRes } = useClients();
  const { data: projectsRes } = useProjects();
  const { data: opsRes, isLoading } = useOperations({
    search: search || undefined,
    updateType,
    clientId,
  });

  const typeOptions = schemas?.operations?.properties?.['Update Type']?.options || [];
  const clientMap = useMemo(
    () => new Map((clientsRes?.items || []).map((c) => [c.id, c.clientName])),
    [clientsRes],
  );
  const projectMap = useMemo(
    () => new Map((projectsRes?.items || []).map((p) => [p.id, p.name])),
    [projectsRes],
  );

  const items = opsRes?.items || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Operations Updates</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Unified log of task progress, delivery updates, support tickets, and internal notes.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Log Update
        </Button>
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search updates..."
              className="pl-9"
            />
          </div>
          <Select value={updateType} onChange={(e) => setUpdateType(e.target.value)}>
            <option value="all">All Update Types</option>
            {typeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </Select>
          <Select value={clientId} onChange={(e) => setClientId(e.target.value)}>
            <option value="all">All Clients</option>
            {(clientsRes?.items || []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.clientName}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {isLoading ? (
        <Card className="p-8 text-center text-sm text-slate-500">Loading operations log...</Card>
      ) : items.length === 0 ? (
        <EmptyState
          title="No operations updates found"
          description="Use the unified Staff Update form to log progress, issues, or delivery notes."
        />
      ) : (
        <Card className="divide-y divide-slate-100">
          {items.map((item) => (
            <div key={item.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {item.updateId && <span className="font-mono text-xs text-slate-400">{item.updateId}</span>}
                  <span className="text-sm font-semibold text-slate-900">{item.title}</span>
                  <StatusBadge value={item.updateType} />
                  <StatusBadge value={item.currentStatus} />
                  <StatusBadge value={item.priority} />
                </div>
                {item.details && <p className="text-xs text-slate-600">{item.details}</p>}
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                  <span>Created {formatDate(item.createdTime)}</span>
                  {item.clientIds.length > 0 && (
                    <span>Client: {item.clientIds.map((id) => clientMap.get(id)).join(', ')}</span>
                  )}
                  {item.projectIds.length > 0 && (
                    <span>Project: {item.projectIds.map((id) => projectMap.get(id)).join(', ')}</span>
                  )}
                  {item.followUpDate && <span>Follow-up: {formatDate(item.followUpDate)}</span>}
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setEditing(item);
                  setFormOpen(true);
                }}
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Button>
            </div>
          ))}
        </Card>
      )}

      <StaffUpdateFormModal open={formOpen} onClose={() => setFormOpen(false)} initial={editing} />
    </div>
  );
}
