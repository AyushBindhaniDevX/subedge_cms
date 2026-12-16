import { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  useBilling,
  useCalendarEvents,
  useDashboardSummary,
  useOperations,
  useProjects,
  useTasks,
} from '../hooks/useOpsData';
import { formatCurrency, formatDate } from '../lib/utils';
import { Card, EmptyState, StatusBadge } from '../components/ui/primitives';

export function ClientOverviewView() {
  const { user } = useAuth();
  const { data, isLoading } = useDashboardSummary();

  if (isLoading || !data) {
    return <Card className="p-8 text-center text-[14px] text-[#6a6a6a]">Loading your workspace...</Card>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[28px] font-bold tracking-tight text-[#222222]">
          Welcome back, {user?.clientName || user?.name}
        </h1>
        <p className="mt-1 text-[14px] text-[#6a6a6a]">
          Live overview of your active projects, deliverables, and support requests.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card className="p-5">
          <div className="text-[13px] font-medium text-[#6a6a6a]">Active Projects</div>
          <div className="mt-2 text-[28px] font-bold text-[#222222]">{data.kpis.activeProjects}</div>
        </Card>
        <Card className="p-5">
          <div className="text-[13px] font-medium text-[#6a6a6a]">Open Deliverables</div>
          <div className="mt-2 text-[28px] font-bold text-[#222222]">{data.kpis.openTasks}</div>
        </Card>
        <Card className="p-5">
          <div className="text-[13px] font-medium text-[#6a6a6a]">Open Tickets</div>
          <div className="mt-2 text-[28px] font-bold text-[#0d7377]">{data.kpis.openSupportTickets}</div>
        </Card>
        <Card className="p-5">
          <div className="text-[13px] font-medium text-[#6a6a6a]">Upcoming Milestones</div>
          <div className="mt-2 text-[28px] font-bold text-[#222222]">{data.lists.upcomingDeadlines.length}</div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-[16px] font-semibold text-[#222222]">Recent Updates</h2>
          <div className="mt-4 divide-y divide-[#ebebeb]">
            {data.lists.recentUpdates.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-[#6a6a6a]">No recent updates</p>
            ) : (
              data.lists.recentUpdates.map((u) => (
                <div key={u.id} className="flex items-center justify-between py-3 text-[13px]">
                  <div className="min-w-0 pr-3">
                    <div className="truncate font-medium text-[#222222]">{u.title}</div>
                    <div className="text-[12px] text-[#6a6a6a]">
                      {u.updateType} · {formatDate(u.createdTime)}
                    </div>
                  </div>
                  <StatusBadge value={u.currentStatus} />
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-[16px] font-semibold text-[#222222]">Upcoming Deadlines</h2>
          <div className="mt-4 divide-y divide-[#ebebeb]">
            {data.lists.upcomingDeadlines.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-[#6a6a6a]">No upcoming deadlines</p>
            ) : (
              data.lists.upcomingDeadlines.map((d) => (
                <div key={d.id} className="flex items-center justify-between py-3 text-[13px]">
                  <div className="min-w-0 pr-3">
                    <div className="truncate font-medium text-[#222222]">{d.title}</div>
                    <div className="text-[12px] capitalize text-[#6a6a6a]">{d.type}</div>
                  </div>
                  <span className="font-medium text-[#222222]">{formatDate(d.date)}</span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function ClientProjectsView() {
  const { data, isLoading } = useProjects();
  const items = data?.items || [];

  if (isLoading) return <Card className="p-8 text-center text-[14px] text-[#6a6a6a]">Loading projects...</Card>;
  if (items.length === 0) {
    return <EmptyState title="No projects yet" description="Your assigned projects will appear here." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold text-[#222222]">Your Projects</h1>
        <p className="mt-0.5 text-[14px] text-[#6a6a6a]">Progress and timelines across your active engagements.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {items.map((p) => (
          <Card key={p.id} className="p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="text-[16px] font-semibold text-[#222222]">{p.name}</div>
              <StatusBadge value={p.status} />
            </div>
            <div className="text-[13px] text-[#6a6a6a]">
              Timeline: {p.startDate || p.endDate ? `${formatDate(p.startDate)} → ${formatDate(p.endDate)}` : 'TBD'}
            </div>
            <div>
              <div className="mb-1.5 flex justify-between text-[12px] font-medium text-[#6a6a6a]">
                <span>Completion</span>
                <span className="text-[#222222]">{p.progress ?? 0}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#f2f2f2]">
                <div
                  className="h-full rounded-full bg-[#0d7377]"
                  style={{ width: `${Math.min(100, Math.max(0, p.progress ?? 0))}%` }}
                />
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ClientTasksView() {
  const { data, isLoading } = useTasks();
  const items = data?.items || [];

  if (isLoading) return <Card className="p-8 text-center text-[14px] text-[#6a6a6a]">Loading deliverables...</Card>;
  if (items.length === 0) {
    return <EmptyState title="No deliverables yet" description="Tasks for your projects will appear here." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold text-[#222222]">Deliverables & Tasks</h1>
        <p className="mt-0.5 text-[14px] text-[#6a6a6a]">Track milestone status and target dates.</p>
      </div>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14px]">
            <thead className="border-b border-[#ebebeb] bg-[#f7f7f7] text-[12px] font-semibold text-[#6a6a6a]">
              <tr>
                <th className="px-5 py-3.5">Deliverable</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Priority</th>
                <th className="px-5 py-3.5">Due Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ebebeb]">
              {items.map((t) => (
                <tr key={t.id}>
                  <td className="px-5 py-3.5 font-medium text-[#222222]">{t.name}</td>
                  <td className="px-5 py-3.5">
                    <StatusBadge value={t.status} />
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge value={t.priority} />
                  </td>
                  <td className="px-5 py-3.5 text-[13px] text-[#6a6a6a]">{formatDate(t.dueDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

export function ClientTicketsView() {
  const { data, isLoading } = useOperations();
  const items = data?.items || [];

  if (isLoading) return <Card className="p-8 text-center text-[14px] text-[#6a6a6a]">Loading updates...</Card>;
  if (items.length === 0) {
    return (
      <EmptyState
        title="No support tickets or updates"
        description="Use the New Ticket button above to reach our team anytime."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold text-[#222222]">Support & Project Updates</h1>
        <p className="mt-0.5 text-[14px] text-[#6a6a6a]">All client-visible progress updates and support requests.</p>
      </div>
      <Card className="divide-y divide-[#ebebeb]">
        {items.map((item) => (
          <div key={item.id} className="p-5 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {item.updateId && <span className="font-mono text-[12px] text-[#6a6a6a]">{item.updateId}</span>}
                <span className="text-[15px] font-semibold text-[#222222]">{item.title}</span>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge value={item.priority} />
                <StatusBadge value={item.currentStatus} />
              </div>
            </div>
            {item.details && <p className="text-[13px] text-[#3f3f3f]">{item.details}</p>}
            {item.nextAction && (
              <p className="text-[12px] text-[#6a6a6a]">
                <strong className="text-[#222222]">Next step:</strong> {item.nextAction}
              </p>
            )}
          </div>
        ))}
      </Card>
    </div>
  );
}

export function ClientScheduleView() {
  const { data: events = [], isLoading } = useCalendarEvents();

  if (isLoading) return <Card className="p-8 text-center text-[14px] text-[#6a6a6a]">Loading schedule...</Card>;
  if (events.length === 0) {
    return <EmptyState title="No scheduled dates" description="Upcoming deadlines and renewals will appear here." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold text-[#222222]">Schedule & Milestones</h1>
        <p className="mt-0.5 text-[14px] text-[#6a6a6a]">Upcoming deliverables, follow-ups, and renewal dates.</p>
      </div>
      <Card className="divide-y divide-[#ebebeb]">
        {events.map((ev) => (
          <div key={ev.id} className="flex items-center justify-between px-5 py-3.5 text-[14px]">
            <div>
              <div className="font-medium text-[#222222]">{ev.title}</div>
              <div className="text-[12px] capitalize text-[#6a6a6a]">{ev.category.replace('_', ' ')}</div>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge value={ev.status} />
              <span className="text-[13px] font-semibold text-[#222222]">{formatDate(ev.date)}</span>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

export function ClientBillsView() {
  const [filter, setFilter] = useState<'all' | 'due' | 'paid'>('all');
  const { data: billingRes, isLoading } = useBilling();
  const items = billingRes?.items || [];

  const summary = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    let toBePaid = 0;
    let toBePaidCount = 0;
    let paid = 0;
    let paidCount = 0;
    let overdue = 0;
    const upcomingDates: string[] = [];

    for (const b of items) {
      const amt = b.amount || 0;
      if (b.paymentStatus === 'Paid' || b.paymentStatus === 'Waived') {
        paid += amt;
        paidCount += 1;
      } else {
        toBePaid += amt;
        toBePaidCount += 1;
        if (b.paymentStatus === 'Overdue' || (b.dueDate && b.dueDate < today)) {
          overdue += amt;
        }
        if (b.dueDate && b.dueDate >= today) upcomingDates.push(b.dueDate);
      }
      if (b.nextRenewalDate && b.nextRenewalDate >= today) {
        upcomingDates.push(b.nextRenewalDate);
      }
    }

    upcomingDates.sort((a, b) => a.localeCompare(b));
    return {
      toBePaid,
      toBePaidCount,
      paid,
      paidCount,
      overdue,
      nextBillingDate: upcomingDates[0] || null,
    };
  }, [items]);

  const filtered = useMemo(() => {
    if (filter === 'paid') return items.filter((b) => b.paymentStatus === 'Paid' || b.paymentStatus === 'Waived');
    if (filter === 'due') return items.filter((b) => b.paymentStatus !== 'Paid' && b.paymentStatus !== 'Waived');
    return items;
  }, [items, filter]);

  if (isLoading) return <Card className="p-8 text-center text-[14px] text-[#64748b]">Loading bills...</Card>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold text-[#1a1a2e]">Bills & Invoices</h1>
          <p className="mt-0.5 text-[14px] text-[#64748b]">
            Track paid invoices, bills to be paid, due dates, and upcoming billing dates.
          </p>
        </div>

        <div className="inline-flex rounded-full border border-[#e2e8f0] bg-white p-1">
          {[
            { id: 'all', label: 'All Bills' },
            { id: 'due', label: 'To Be Paid' },
            { id: 'paid', label: 'Paid' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as 'all' | 'due' | 'paid')}
              className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer ${
                filter === tab.id ? 'bg-[#0d7377] text-white' : 'text-[#64748b] hover:text-[#1a1a2e]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-5">
          <div className="text-[12px] font-medium text-[#64748b]">To Be Paid</div>
          <div className="mt-1.5 text-[24px] font-bold text-[#0d7377]">{formatCurrency(summary.toBePaid)}</div>
          <div className="mt-0.5 text-[11px] text-[#64748b]">{summary.toBePaidCount} open bill(s)</div>
        </Card>
        <Card className="p-5">
          <div className="text-[12px] font-medium text-[#64748b]">Overdue</div>
          <div className="mt-1.5 text-[24px] font-bold text-[#c13515]">{formatCurrency(summary.overdue)}</div>
        </Card>
        <Card className="p-5">
          <div className="text-[12px] font-medium text-[#64748b]">Total Paid</div>
          <div className="mt-1.5 text-[24px] font-bold text-[#1a1a2e]">{formatCurrency(summary.paid)}</div>
          <div className="mt-0.5 text-[11px] text-[#64748b]">{summary.paidCount} paid invoice(s)</div>
        </Card>
        <Card className="p-5">
          <div className="text-[12px] font-medium text-[#64748b]">Next Billing Date</div>
          <div className="mt-1.5 text-[20px] font-bold text-[#1a1a2e]">{formatDate(summary.nextBillingDate)}</div>
        </Card>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No bills in this view"
          description="Your invoices, payment statuses, due dates, and next billing dates will appear here."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[14px]">
              <thead className="border-b border-[#e2e8f0] bg-[#f8fafc] text-[12px] font-semibold text-[#64748b]">
                <tr>
                  <th className="px-5 py-3.5">Invoice / Bill</th>
                  <th className="px-5 py-3.5">Cycle & Period</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Due Date</th>
                  <th className="px-5 py-3.5">Next Billing Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-[#f8fafc]">
                    <td className="px-5 py-3.5 font-medium text-[#1a1a2e]">{b.invoiceNumber || b.name}</td>
                    <td className="px-5 py-3.5 text-[13px] text-[#64748b]">
                      <div>{b.billingCycle || '—'}</div>
                      {b.billingPeriod && <div className="text-[11px] text-[#94a3b8]">{b.billingPeriod}</div>}
                    </td>
                    <td className="px-5 py-3.5 text-[13px] font-semibold text-[#1a1a2e]">
                      {formatCurrency(b.amount)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge value={b.paymentStatus} />
                    </td>
                    <td className="px-5 py-3.5 text-[13px] text-[#64748b]">{formatDate(b.dueDate)}</td>
                    <td className="px-5 py-3.5 text-[13px] font-medium text-[#0d7377]">
                      {formatDate(b.nextRenewalDate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
