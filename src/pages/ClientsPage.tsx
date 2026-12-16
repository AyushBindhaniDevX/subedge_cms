import { useState } from 'react';
import { Link2, Mail, Pencil, Phone, Plus, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { ClientFormModal } from '../components/forms/ClientFormModal';
import { Button, Card, EmptyState, Input, Select, StatusBadge } from '../components/ui/primitives';
import { useClientDetail, useClients, useSchemas } from '../hooks/useOpsData';
import { api, getErrorMessage } from '../lib/api';
import { formatCurrency, formatDate } from '../lib/utils';
import type { ClientRecord } from '../types/api';

export function ClientsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ClientRecord | null>(null);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);

  const { data: schemas } = useSchemas();
  const { data, isLoading } = useClients({ search: search || undefined, status });
  const { data: detail, isLoading: detailLoading } = useClientDetail(selectedClientId || undefined);

  const statusOptions = schemas?.clients?.properties?.['Process Status']?.options || [];
  const clients = data?.items || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Clients</h1>
          <p className="mt-0.5 text-sm text-[#6a6a6a]">
            Manage client accounts, portal access, and linked operations.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Client
        </Button>
      </div>

      {data?.warning && (
        <div className="rounded-[14px] border border-[#f3c6bc] bg-[#fff8f6] px-4 py-3 text-xs text-[#c13515]">
          <strong>Directory Notice:</strong> {data.warning}
        </div>
      )}

      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search clients by name, email, phone, or address..."
              className="pl-9"
            />
          </div>
          <div className="w-full sm:w-52">
            <Select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All Statuses</option>
              {statusOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </Card>

      {isLoading ? (
        <Card className="p-8 text-center text-sm text-[#6a6a6a]">Loading clients...</Card>
      ) : clients.length === 0 ? (
        <EmptyState
          title="No clients found"
          description={
            data?.warning
              ? 'Client directory access is currently restricted in your workspace settings.'
              : 'Create your first client or adjust your search filters.'
          }
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> Add New Client
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Billing Cycle</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Next Renewal</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clients.map((client) => (
                  <tr
                    key={client.id}
                    onClick={() => setSelectedClientId(client.id)}
                    className="cursor-pointer transition-colors hover:bg-slate-50/80"
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{client.clientName}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        {client.email && (
                          <span className="inline-flex items-center gap-1">
                            <Mail className="h-3 w-3" /> {client.email}
                          </span>
                        )}
                        {client.phone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3 w-3" /> {client.phone}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={client.processStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={client.paymentStatus} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{client.billingCycle || '—'}</td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-800">
                      {formatCurrency(client.amount)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{formatDate(client.nextRenewalDate)}</td>
                    <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditing(client);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          title="Copy Client Portal Invite Link"
                          onClick={async () => {
                            try {
                              const res = await api.post<{ portalToken: string }>('/auth/client-invite', {
                                clientId: client.id,
                                clientName: client.clientName,
                                email: client.email,
                              });
                              const url = `${window.location.origin}/?portalToken=${res.data.portalToken}`;
                              await navigator.clipboard.writeText(url);
                              toast.success(`Portal invite link copied for ${client.clientName}`);
                            } catch (err) {
                              toast.error(getErrorMessage(err));
                            }
                          }}
                        >
                          <Link2 className="h-3.5 w-3.5 text-[#ff385c]" />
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

      {/* Client Profile Drawer */}
      {selectedClientId && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/30">
          <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {detail?.client.clientName || 'Client Profile'}
                </h2>
                <p className="text-xs text-slate-500">Associated projects, billing, tickets, and updates</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedClientId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              {detailLoading || !detail ? (
                <p className="text-sm text-slate-500">Loading client profile...</p>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-xs sm:grid-cols-3">
                    <div>
                      <div className="text-slate-400">Status</div>
                      <div className="mt-1">
                        <StatusBadge value={detail.client.processStatus} />
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Payment</div>
                      <div className="mt-1">
                        <StatusBadge value={detail.client.paymentStatus} />
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Billing Cycle</div>
                      <div className="mt-1 font-medium text-slate-800">{detail.client.billingCycle || '—'}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Email</div>
                      <div className="mt-1 font-medium text-slate-800">{detail.client.email || '—'}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Phone</div>
                      <div className="mt-1 font-medium text-slate-800">{detail.client.phone || '—'}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Next Renewal</div>
                      <div className="mt-1 font-medium text-slate-800">
                        {formatDate(detail.client.nextRenewalDate)}
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Projects ({detail.projects.length})
                    </h3>
                    <div className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
                      {detail.projects.length === 0 ? (
                        <p className="p-4 text-xs text-slate-400">No linked projects</p>
                      ) : (
                        detail.projects.map((p) => (
                          <div key={p.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                            <span className="font-medium text-slate-800">{p.name}</span>
                            <StatusBadge value={p.status} />
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Billing ({detail.billing.length})
                    </h3>
                    <div className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
                      {detail.billing.length === 0 ? (
                        <p className="p-4 text-xs text-slate-400">No billing records</p>
                      ) : (
                        detail.billing.map((b) => (
                          <div key={b.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                            <div>
                              <span className="font-medium text-slate-800">{b.invoiceNumber || b.name}</span>
                              <span className="ml-2 text-slate-500">{formatCurrency(b.amount)}</span>
                            </div>
                            <StatusBadge value={b.paymentStatus} />
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Tickets & Updates ({detail.operations.length})
                    </h3>
                    <div className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
                      {detail.operations.length === 0 ? (
                        <p className="p-4 text-xs text-slate-400">No support tickets or updates</p>
                      ) : (
                        detail.operations.map((o) => (
                          <div key={o.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                            <div>
                              <div className="font-medium text-slate-800">{o.title}</div>
                              <div className="text-[11px] text-slate-400">
                                {o.updateType} · {formatDate(o.createdTime)}
                              </div>
                            </div>
                            <StatusBadge value={o.currentStatus} />
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <ClientFormModal open={formOpen} onClose={() => setFormOpen(false)} initial={editing} />
    </div>
  );
}
