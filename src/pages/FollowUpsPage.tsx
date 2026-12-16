import { useMemo, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { StaffUpdateFormModal } from '../components/forms/StaffUpdateFormModal';
import { Button, Card, EmptyState, StatusBadge } from '../components/ui/primitives';
import { useClients, useOperations } from '../hooks/useOpsData';
import { formatDate, isDateOverdue } from '../lib/utils';
import type { OperationRecord } from '../types/api';

export function FollowUpsPage() {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<OperationRecord | null>(null);
  const { data: opsRes, isLoading } = useOperations();
  const { data: clientsRes } = useClients();

  const clientMap = useMemo(
    () => new Map((clientsRes?.items || []).map((c) => [c.id, c.clientName])),
    [clientsRes],
  );

  const followUps = useMemo(() => {
    return (opsRes?.items || [])
      .filter((o) => Boolean(o.followUpDate || o.nextAction))
      .sort((a, b) => (a.followUpDate || '9999').localeCompare(b.followUpDate || '9999'));
  }, [opsRes]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Follow-ups</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Scheduled client follow-ups and next actions across projects and tickets.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Schedule Follow-up
        </Button>
      </div>

      {isLoading ? (
        <Card className="p-8 text-center text-sm text-slate-500">Loading follow-ups...</Card>
      ) : followUps.length === 0 ? (
        <EmptyState
          title="No follow-ups scheduled"
          description="Any operations update or ticket with a Follow-up Date or Next Action appears here."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Next Action</th>
                  <th className="px-4 py-3">Follow-up Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {followUps.map((f) => {
                  const overdue = isDateOverdue(f.followUpDate) && f.currentStatus !== 'Resolved' && f.currentStatus !== 'Closed';
                  return (
                    <tr key={f.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-medium text-slate-900">{f.title}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {f.clientIds.map((id) => clientMap.get(id)).join(', ') || '—'}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{f.nextAction || '—'}</td>
                      <td className={`px-4 py-3 text-xs ${overdue ? 'font-medium text-rose-600' : 'text-slate-600'}`}>
                        {formatDate(f.followUpDate)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge value={f.currentStatus} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditing(f);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <StaffUpdateFormModal open={formOpen} onClose={() => setFormOpen(false)} initial={editing} />
    </div>
  );
}
