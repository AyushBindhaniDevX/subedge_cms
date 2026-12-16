import { useMemo, useState } from 'react';
import { CheckCircle2, Pencil, Plus, Search } from 'lucide-react';
import { BillingFormModal } from '../components/forms/BillingFormModal';
import { Button, Card, ConfirmDialog, EmptyState, Input, Select, StatusBadge } from '../components/ui/primitives';
import { useBilling, useClients, useProjects, useSchemas, useUpdateBilling } from '../hooks/useOpsData';
import { formatCurrency, formatDate } from '../lib/utils';
import type { BillingRecord } from '../types/api';

export function BillingPage() {
  const [search, setSearch] = useState('');
  const [clientId, setClientId] = useState('all');
  const [status, setStatus] = useState('all');
  const [cycle, setCycle] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<BillingRecord | null>(null);
  const [confirmPaid, setConfirmPaid] = useState<BillingRecord | null>(null);

  const { data: schemas } = useSchemas();
  const { data: clientsRes } = useClients();
  const { data: projectsRes } = useProjects();
  const { data: billingRes, isLoading } = useBilling({
    search: search || undefined,
    clientId,
    status,
    cycle,
  });
  const updateBilling = useUpdateBilling();

  const statusOptions = schemas?.billing?.properties?.['Payment Status']?.options || [];
  const cycleOptions = schemas?.billing?.properties?.['Billing Cycle']?.options || [];

  const clientMap = useMemo(
    () => new Map((clientsRes?.items || []).map((c) => [c.id, c.clientName])),
    [clientsRes],
  );
  const projectMap = useMemo(
    () => new Map((projectsRes?.items || []).map((p) => [p.id, p.name])),
    [projectsRes],
  );

  const items = billingRes?.items || [];

  const summary = useMemo(() => {
    let totalRevenue = 0;
    let paid = 0;
    let pending = 0;
    let overdue = 0;
    for (const b of items) {
      const amt = b.amount || 0;
      totalRevenue += amt;
      if (b.paymentStatus === 'Paid') paid += amt;
      else if (b.paymentStatus === 'Overdue') overdue += amt;
      else if (b.paymentStatus === 'Pending' || b.paymentStatus === 'Partially Paid') pending += amt;
    }
    return { totalRevenue, paid, pending, overdue };
  }, [items]);

  const handleMarkPaid = async () => {
    if (!confirmPaid) return;
    await updateBilling.mutateAsync({
      id: confirmPaid.id,
      data: { paymentStatus: 'Paid' },
    });
    setConfirmPaid(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Billing & Invoices</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Track invoices, payment statuses, and billing cycles in SubEdge CMS.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Invoice
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Card className="p-4">
          <div className="text-xs font-medium text-slate-500">Total Billed</div>
          <div className="mt-1.5 text-2xl font-semibold text-slate-900">{formatCurrency(summary.totalRevenue)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-slate-500">Paid</div>
          <div className="mt-1.5 text-2xl font-semibold text-emerald-600">{formatCurrency(summary.paid)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-slate-500">Pending</div>
          <div className="mt-1.5 text-2xl font-semibold text-amber-600">{formatCurrency(summary.pending)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-slate-500">Overdue</div>
          <div className="mt-1.5 text-2xl font-semibold text-rose-600">{formatCurrency(summary.overdue)}</div>
        </Card>
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoice # or period..."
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
            <option value="all">All Payment Statuses</option>
            {statusOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </Select>
          <Select value={cycle} onChange={(e) => setCycle(e.target.value)}>
            <option value="all">All Billing Cycles</option>
            {cycleOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {isLoading ? (
        <Card className="p-8 text-center text-sm text-slate-500">Loading billing records...</Card>
      ) : items.length === 0 ? (
        <EmptyState
          title="No invoices recorded yet"
          description="Create an invoice to track billing, due dates, and renewals."
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> Create Invoice
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-4 py-3">Invoice</th>
                  <th className="px-4 py-3">Client / Project</th>
                  <th className="px-4 py-3">Cycle & Period</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3">Next Billing Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-medium text-slate-900">{b.invoiceNumber || b.name}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div>{b.clientIds.map((id) => clientMap.get(id)).join(', ') || '—'}</div>
                      <div className="text-[11px] text-slate-400">
                        {b.projectIds.map((id) => projectMap.get(id)).join(', ')}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div>{b.billingCycle || '—'}</div>
                      {b.billingPeriod && <div className="text-[11px] text-slate-400">{b.billingPeriod}</div>}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-900">{formatCurrency(b.amount)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge value={b.paymentStatus} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{formatDate(b.dueDate)}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{formatDate(b.nextRenewalDate)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        {b.paymentStatus !== 'Paid' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmPaid(b)}
                            title="Mark Paid"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditing(b);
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

      <BillingFormModal open={formOpen} onClose={() => setFormOpen(false)} initial={editing} />
      <ConfirmDialog
        open={Boolean(confirmPaid)}
        onClose={() => setConfirmPaid(null)}
        onConfirm={handleMarkPaid}
        loading={updateBilling.isPending}
        title="Confirm Payment"
        message={`Mark invoice "${confirmPaid?.invoiceNumber || confirmPaid?.name}" as Paid?`}
        confirmLabel="Mark Paid"
      />
    </div>
  );
}
