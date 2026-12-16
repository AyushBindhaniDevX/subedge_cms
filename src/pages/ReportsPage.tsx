import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Button, Card, Select } from '../components/ui/primitives';
import { useBilling, useClients, useOperations, useProjects, useTasks } from '../hooks/useOpsData';
import { formatCurrency } from '../lib/utils';

export function ReportsPage() {
  const [selectedClientId, setSelectedClientId] = useState('all');
  const { data: clientsRes } = useClients();
  const { data: projectsRes } = useProjects();
  const { data: tasksRes } = useTasks();
  const { data: opsRes } = useOperations();
  const { data: billingRes } = useBilling();

  const clients = clientsRes?.items || [];
  const projects = projectsRes?.items || [];
  const tasks = tasksRes?.items || [];
  const operations = opsRes?.items || [];
  const billing = billingRes?.items || [];

  const rows = useMemo(() => {
    const targetClients = selectedClientId === 'all' ? clients : clients.filter((c) => c.id === selectedClientId);
    return targetClients.map((client) => {
      const cProjects = projects.filter((p) => p.clientIds.includes(client.id));
      const cTasks = tasks.filter((t) => t.clientIds.includes(client.id));
      const cTickets = operations.filter(
        (o) => o.clientIds.includes(client.id) && o.updateType === 'Issue / Support Ticket',
      );
      const cBilling = billing.filter((b) => b.clientIds.includes(client.id));

      const totalBilled = cBilling.reduce((sum, b) => sum + (b.amount || 0), 0);
      const paidBilled = cBilling
        .filter((b) => b.paymentStatus === 'Paid')
        .reduce((sum, b) => sum + (b.amount || 0), 0);
      const openTasks = cTasks.filter((t) => !t.complete).length;
      const openTickets = cTickets.filter(
        (t) => t.currentStatus !== 'Resolved' && t.currentStatus !== 'Closed',
      ).length;

      return {
        id: client.id,
        clientName: client.clientName,
        projectsCount: cProjects.length,
        openTasks,
        completedTasks: cTasks.length - openTasks,
        openTickets,
        totalTickets: cTickets.length,
        totalBilled,
        paidBilled,
        outstanding: totalBilled - paidBilled,
      };
    });
  }, [clients, projects, tasks, operations, billing, selectedClientId]);

  const exportCsv = () => {
    const header = [
      'Client',
      'Projects',
      'Open Tasks',
      'Completed Tasks',
      'Open Tickets',
      'Total Tickets',
      'Total Billed',
      'Paid',
      'Outstanding',
    ];
    const lines = [
      header.join(','),
      ...rows.map((r) =>
        [
          `"${r.clientName.replace(/"/g, '""')}"`,
          r.projectsCount,
          r.openTasks,
          r.completedTasks,
          r.openTickets,
          r.totalTickets,
          r.totalBilled,
          r.paidBilled,
          r.outstanding,
        ].join(','),
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `client-operations-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Client-Wise Reports</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Operational delivery, support volume, and billing rollup per client.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-56">
            <Select value={selectedClientId} onChange={(e) => setSelectedClientId(e.target.value)}>
              <option value="all">All Clients</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.clientName}
                </option>
              ))}
            </Select>
          </div>
          <Button variant="secondary" onClick={exportCsv} disabled={rows.length === 0}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Projects</th>
                <th className="px-4 py-3">Tasks (Open / Done)</th>
                <th className="px-4 py-3">Tickets (Open / Total)</th>
                <th className="px-4 py-3">Total Billed</th>
                <th className="px-4 py-3">Paid</th>
                <th className="px-4 py-3">Outstanding</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-400">
                    No client records available for reporting.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-medium text-slate-900">{r.clientName}</td>
                    <td className="px-4 py-3 text-xs text-slate-700">{r.projectsCount}</td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {r.openTasks} / {r.completedTasks}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {r.openTickets} / {r.totalTickets}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-900">{formatCurrency(r.totalBilled)}</td>
                    <td className="px-4 py-3 text-xs font-medium text-emerald-600">{formatCurrency(r.paidBilled)}</td>
                    <td className="px-4 py-3 text-xs font-medium text-amber-600">{formatCurrency(r.outstanding)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
