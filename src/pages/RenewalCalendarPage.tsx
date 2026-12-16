import { useMemo, useState } from 'react';
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, Card, StatusBadge } from '../components/ui/primitives';
import { useCalendarEvents } from '../hooks/useOpsData';
import { formatDate } from '../lib/utils';
import type { CalendarEvent } from '../types/api';

type CalendarMode = 'month' | 'week' | 'agenda';

const CATEGORY_META: Record<CalendarEvent['category'], { label: string; pill: string }> = {
  task_deadline: { label: 'Task Deadline', pill: 'bg-sky-50 text-sky-700 border-sky-200' },
  project_deadline: { label: 'Project Deadline', pill: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  ticket_followup: { label: 'Ticket Follow-up', pill: 'bg-amber-50 text-amber-700 border-amber-200' },
  invoice_due: { label: 'Invoice Due', pill: 'bg-rose-50 text-rose-700 border-rose-200' },
  client_renewal: { label: 'Client Renewal', pill: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

export function RenewalCalendarPage() {
  const [mode, setMode] = useState<CalendarMode>('month');
  const [cursor, setCursor] = useState(new Date());
  const [activeCategories, setActiveCategories] = useState<Set<CalendarEvent['category']>>(
    new Set(['task_deadline', 'project_deadline', 'ticket_followup', 'invoice_due', 'client_renewal']),
  );

  const { data: events = [], isLoading } = useCalendarEvents();

  const filteredEvents = useMemo(
    () => events.filter((e) => activeCategories.has(e.category)),
    [events, activeCategories],
  );

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of filteredEvents) {
      const key = ev.date.slice(0, 10);
      const list = map.get(key) || [];
      list.push(ev);
      map.set(key, list);
    }
    return map;
  }, [filteredEvents]);

  const toggleCategory = (cat: CalendarEvent['category']) => {
    setActiveCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const monthDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor));
    const end = endOfWeek(endOfMonth(cursor));
    const days: Date[] = [];
    let d = start;
    while (d <= end) {
      days.push(d);
      d = addDays(d, 1);
    }
    return days;
  }, [cursor]);

  const weekDays = useMemo(() => {
    const start = startOfWeek(cursor);
    return Array.from({ length: 7 }).map((_, i) => addDays(start, i));
  }, [cursor]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Unified Operations & Renewal Calendar</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Task deadlines, project milestones, ticket follow-ups, invoice due dates, and client renewals.
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
          {(['month', 'week', 'agenda'] as CalendarMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ${
                mode === m ? 'bg-sky-50 text-sky-700' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(CATEGORY_META) as CalendarEvent['category'][]).map((cat) => {
          const active = activeCategories.has(cat);
          return (
            <button
              key={cat}
              type="button"
              onClick={() => toggleCategory(cat)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-opacity ${
                CATEGORY_META[cat].pill
              } ${active ? 'opacity-100' : 'opacity-40'}`}
            >
              {CATEGORY_META[cat].label}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <Card className="p-8 text-center text-sm text-[#6a6a6a]">Loading calendar...</Card>
      ) : mode === 'agenda' ? (
        <Card className="divide-y divide-slate-100">
          {filteredEvents.length === 0 ? (
            <p className="p-8 text-center text-xs text-slate-400">No dated events match your filters</p>
          ) : (
            filteredEvents.map((ev) => (
              <div key={ev.id} className="flex items-center justify-between px-4 py-3 text-xs">
                <div className="flex items-center gap-3">
                  <span className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${CATEGORY_META[ev.category].pill}`}>
                    {CATEGORY_META[ev.category].label}
                  </span>
                  <span className="font-medium text-slate-900">{ev.title}</span>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge value={ev.status} />
                  <span className="font-medium text-slate-700">{formatDate(ev.date)}</span>
                </div>
              </div>
            ))
          )}
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <div className="text-sm font-semibold text-slate-900">
              {mode === 'month' ? format(cursor, 'MMMM yyyy') : `Week of ${format(startOfWeek(cursor), 'MMM d, yyyy')}`}
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setCursor((d) => (mode === 'month' ? subMonths(d, 1) : addDays(d, -7)))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setCursor(new Date())}>
                Today
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setCursor((d) => (mode === 'month' ? addMonths(d, 1) : addDays(d, 7)))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-medium text-slate-500">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-2">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
            {(mode === 'month' ? monthDays : weekDays).map((day) => {
              const key = format(day, 'yyyy-MM-dd');
              const dayEvents = eventsByDate.get(key) || [];
              const inMonth = isSameMonth(day, cursor);
              return (
                <div
                  key={key}
                  className={`min-h-[110px] p-2 ${!inMonth && mode === 'month' ? 'bg-slate-50/60 text-slate-400' : 'bg-white'}`}
                >
                  <div className="mb-1 text-right text-xs font-medium">{format(day, 'd')}</div>
                  <div className="space-y-1">
                    {dayEvents.slice(0, 3).map((ev) => (
                      <div
                        key={ev.id}
                        className={`truncate rounded border px-1.5 py-0.5 text-[11px] font-medium ${CATEGORY_META[ev.category].pill}`}
                        title={ev.title}
                      >
                        {ev.title}
                      </div>
                    ))}
                    {dayEvents.length > 3 && (
                      <div className="text-[10px] font-medium text-slate-400">+{dayEvents.length - 3} more</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
