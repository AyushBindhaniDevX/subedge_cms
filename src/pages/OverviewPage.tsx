import {
  AlertTriangle,
  Briefcase,
  CalendarClock,
  CheckSquare,
  CreditCard,
  LifeBuoy,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, StatusBadge } from '../components/ui/primitives';
import { useDashboardSummary } from '../hooks/useOpsData';
import { formatCurrency, formatDate } from '../lib/utils';

const CHART_COLORS = ['#0d7377', '#1a1a2e', '#2dd4bf', '#64748b', '#0a5f62', '#94a3b8'];

export function OverviewPage() {
  const { data, isLoading, error } = useDashboardSummary();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-7 w-48 animate-pulse rounded bg-slate-200" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-7">
          {Array.from({ length: 7 }).map((_, idx) => (
            <div key={idx} className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="p-6 text-sm text-rose-600">
        Failed to load dashboard summary. Ensure the SubEdge CMS backend server is running on port 5000.
      </Card>
    );
  }

  const activeWarnings = Object.entries(data.warnings || {}).filter(([, msg]) => Boolean(msg));

  const kpiCards = [
    { label: 'Total Clients', value: data.kpis.totalClients, icon: Users, to: '/clients', accent: 'text-sky-600' },
    { label: 'Active Projects', value: data.kpis.activeProjects, icon: Briefcase, to: '/projects', accent: 'text-indigo-600' },
    { label: 'Open Tasks', value: data.kpis.openTasks, icon: CheckSquare, to: '/tasks', accent: 'text-sky-600' },
    {
      label: 'Open Tickets',
      value: data.kpis.openSupportTickets,
      icon: LifeBuoy,
      to: '/tickets',
      accent: 'text-amber-600',
    },
    {
      label: 'Overdue Tasks',
      value: data.kpis.overdueTasks,
      icon: AlertTriangle,
      to: '/tasks?view=overdue',
      accent: data.kpis.overdueTasks > 0 ? 'text-rose-600' : 'text-slate-600',
    },
    {
      label: 'Pending Payments',
      value: formatCurrency(data.kpis.pendingPaymentsAmount),
      sub: `${data.kpis.pendingPaymentsCount} invoice(s)`,
      icon: CreditCard,
      to: '/billing',
      accent: 'text-amber-600',
    },
    {
      label: 'Upcoming Renewals',
      value: data.kpis.upcomingRenewals,
      sub: 'Next 30 days',
      icon: CalendarClock,
      to: '/renewals',
      accent: 'text-emerald-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Operations Overview</h1>
        <p className="mt-0.5 text-sm text-[#6a6a6a]">
          Real-time operational metrics across your SubEdge CMS workspace.
        </p>
      </div>

      {activeWarnings.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
          <div className="font-semibold">Some workspace modules need access permissions:</div>
          <ul className="mt-1 list-disc pl-4 space-y-0.5">
            {activeWarnings.map(([key, msg]) => (
              <li key={key}>
                <span className="font-medium capitalize">{key}:</span> {msg}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-4 xl:grid-cols-7">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link key={kpi.label} to={kpi.to} className="block transition-transform hover:-translate-y-0.5">
              <Card className="h-full p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
                  <Icon className={`h-4 w-4 ${kpi.accent}`} />
                </div>
                <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{kpi.value}</div>
                {kpi.sub && <div className="mt-0.5 text-[11px] text-slate-500">{kpi.sub}</div>}
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900">Tasks by Status</h2>
          <div className="mt-4 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.tasksByStatus}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="status" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0d7377" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900">Tickets by Priority</h2>
          <div className="mt-4 h-60">
            {data.charts.ticketsByPriority.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                No support tickets recorded yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.charts.ticketsByPriority}
                    dataKey="count"
                    nameKey="priority"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label
                  >
                    {data.charts.ticketsByPriority.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900">Monthly Revenue</h2>
          <div className="mt-4 h-60">
            {data.charts.monthlyRevenue.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                No dated billing records yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.charts.monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip />
                  <Bar dataKey="revenue" fill="#1a1a2e" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900">Client-Wise Project Distribution</h2>
          <div className="mt-4 h-60">
            {data.charts.clientProjectDistribution.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                No projects linked to clients yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.charts.clientProjectDistribution} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis type="category" dataKey="client" width={120} tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0a5f62" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* Operational Lists */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Upcoming Deadlines</h2>
            <Link to="/renewals" className="text-xs font-medium text-sky-600 hover:underline">
              Calendar
            </Link>
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {data.lists.upcomingDeadlines.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No upcoming deadlines</p>
            ) : (
              data.lists.upcomingDeadlines.map((item) => (
                <div key={item.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div className="min-w-0 pr-2">
                    <div className="truncate font-medium text-slate-800">{item.title}</div>
                    <div className="text-[11px] capitalize text-slate-400">{item.type}</div>
                  </div>
                  <span className="shrink-0 text-slate-600">{formatDate(item.date)}</span>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Overdue Tasks</h2>
            <Link to="/tasks" className="text-xs font-medium text-sky-600 hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {data.lists.overdueTasks.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No overdue tasks</p>
            ) : (
              data.lists.overdueTasks.map((task) => (
                <div key={task.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div className="min-w-0 pr-2">
                    <div className="truncate font-medium text-slate-800">{task.name}</div>
                    <div className="text-[11px] text-rose-600">Due {formatDate(task.dueDate)}</div>
                  </div>
                  <StatusBadge value={task.priority} />
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Open Support Tickets</h2>
            <Link to="/tickets" className="text-xs font-medium text-sky-600 hover:underline">
              Board
            </Link>
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {data.lists.openTickets.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No open support tickets</p>
            ) : (
              data.lists.openTickets.map((t) => (
                <div key={t.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div className="min-w-0 pr-2">
                    <div className="truncate font-medium text-slate-800">{t.title}</div>
                    <div className="text-[11px] text-slate-400">{t.updateId || formatDate(t.createdTime)}</div>
                  </div>
                  <StatusBadge value={t.priority} />
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent Operations & Client Updates</h2>
            <Link to="/operations" className="text-xs font-medium text-sky-600 hover:underline">
              View log
            </Link>
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {data.lists.recentUpdates.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No recent updates</p>
            ) : (
              data.lists.recentUpdates.map((u) => (
                <div key={u.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div className="min-w-0 pr-3">
                    <div className="truncate font-medium text-slate-800">{u.title}</div>
                    <div className="text-[11px] text-slate-400">
                      {u.updateType} · {formatDate(u.createdTime)}
                    </div>
                  </div>
                  <StatusBadge value={u.currentStatus} />
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Billing Reminders</h2>
            <Link to="/billing" className="text-xs font-medium text-sky-600 hover:underline">
              Manage billing
            </Link>
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {data.lists.billingReminders.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No pending or overdue invoices</p>
            ) : (
              data.lists.billingReminders.map((b) => (
                <div key={b.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div className="min-w-0 pr-3">
                    <div className="truncate font-medium text-slate-800">
                      {b.invoiceNumber || b.name} — {formatCurrency(b.amount)}
                    </div>
                    <div className="text-[11px] text-slate-400">Due {formatDate(b.dueDate)}</div>
                  </div>
                  <StatusBadge value={b.paymentStatus} />
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
