import { useAuth } from '../context/AuthContext';
import { useCalendarEvents, useDashboardSummary, useOperations, useProjects, useTasks } from '../hooks/useOpsData';
import { formatDate } from '../lib/utils';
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
