import { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, CheckCircle2, Columns3, List, Pencil, Plus, Search } from 'lucide-react';
import { TaskFormModal } from '../components/forms/TaskFormModal';
import { Button, Card, ConfirmDialog, EmptyState, Input, Select, StatusBadge } from '../components/ui/primitives';
import { useClients, useProjects, useSchemas, useTasks, useUpdateTask } from '../hooks/useOpsData';
import { formatDate, isDateOverdue } from '../lib/utils';
import type { TaskRecord } from '../types/api';

type TaskViewMode = 'table' | 'kanban' | 'calendar' | 'my' | 'overdue';

export function TasksPage() {
  const [view, setView] = useState<TaskViewMode>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TaskRecord | null>(null);
  const [confirmComplete, setConfirmComplete] = useState<TaskRecord | null>(null);

  const { data: schemas } = useSchemas();
  const { data: clientsRes } = useClients();
  const { data: projectsRes } = useProjects();
  const { data: tasksRes, isLoading } = useTasks({
    search: search || undefined,
    status: statusFilter,
    projectId: projectFilter,
    overdue: view === 'overdue' ? true : undefined,
  });
  const updateTask = useUpdateTask();

  const statusOptions = schemas?.tasks?.properties?.['Status']?.options || ['Inbox', 'To-Do', 'In progress', 'Completed'];
  const projectMap = useMemo(
    () => new Map((projectsRes?.items || []).map((p) => [p.id, p.name])),
    [projectsRes],
  );
  const clientMap = useMemo(
    () => new Map((clientsRes?.items || []).map((c) => [c.id, c.clientName])),
    [clientsRes],
  );

  const tasks = tasksRes?.items || [];

  const handleConfirmComplete = async () => {
    if (!confirmComplete) return;
    await updateTask.mutateAsync({
      id: confirmComplete.id,
      data: { complete: true, status: 'Completed' },
    });
    setConfirmComplete(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Tasks</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Manage deliverables across Table, Kanban, Calendar, and Overdue views.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Task
        </Button>
      </div>

      {/* View Switcher + Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-white p-1">
          {[
            { id: 'table', label: 'Table', icon: List },
            { id: 'kanban', label: 'Kanban', icon: Columns3 },
            { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
            { id: 'my', label: 'My Tasks', icon: CheckCircle2 },
            { id: 'overdue', label: 'Overdue', icon: CheckCircle2 },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setView(tab.id as TaskViewMode)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  view === tab.id ? 'bg-sky-50 text-sky-700' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="pl-8"
            />
          </div>
          <div className="w-44">
            <Select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)}>
              <option value="all">All Projects</option>
              {(projectsRes?.items || []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="w-40">
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              {statusOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      {isLoading ? (
        <Card className="p-8 text-center text-sm text-[#6a6a6a]">Loading tasks...</Card>
      ) : tasks.length === 0 ? (
        <EmptyState
          title="No tasks match this view"
          description="Create a task or change your filters."
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> Add Task
            </Button>
          }
        />
      ) : view === 'kanban' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {statusOptions.map((colStatus) => {
            const colTasks = tasks.filter((t) => (t.status || 'Inbox') === colStatus);
            return (
              <div key={colStatus} className="rounded-xl border border-slate-200 bg-slate-100/60 p-3">
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-slate-700">{colStatus}</span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-500">
                    {colTasks.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {colTasks.map((task) => (
                    <Card key={task.id} className="p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-medium text-slate-900">{task.name}</div>
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(task);
                            setFormOpen(true);
                          }}
                          className="text-slate-400 hover:text-slate-700"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <StatusBadge value={task.priority} />
                        <span
                          className={`text-[11px] ${
                            !task.complete && isDateOverdue(task.dueDate) ? 'font-medium text-rose-600' : 'text-slate-500'
                          }`}
                        >
                          {formatDate(task.dueDate)}
                        </span>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : view === 'calendar' ? (
        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Tasks by Due Date</h2>
          <div className="divide-y divide-slate-100">
            {tasks
              .filter((t) => Boolean(t.dueDate))
              .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''))
              .map((t) => (
                <div key={t.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <div className="font-medium text-slate-900">{t.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {t.projectIds.map((pid) => projectMap.get(pid)).join(', ') || 'No project'}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge value={t.status} />
                    <span className="font-medium text-slate-700">{formatDate(t.dueDate)}</span>
                  </div>
                </div>
              ))}
          </div>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((task) => {
                  const overdue = !task.complete && isDateOverdue(task.dueDate);
                  return (
                    <tr key={task.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-medium text-slate-900">{task.name}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {task.projectIds.map((pid) => projectMap.get(pid) || 'Project').join(', ') || '—'}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {task.clientIds.map((cid) => clientMap.get(cid) || 'Client').join(', ') || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge value={task.status} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge value={task.priority} />
                      </td>
                      <td className={`px-4 py-3 text-xs ${overdue ? 'font-medium text-rose-600' : 'text-slate-600'}`}>
                        {formatDate(task.dueDate)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {!task.complete && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setConfirmComplete(task)}
                              title="Mark Completed"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setEditing(task);
                              setFormOpen(true);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <TaskFormModal open={formOpen} onClose={() => setFormOpen(false)} initial={editing} />
      <ConfirmDialog
        open={Boolean(confirmComplete)}
        onClose={() => setConfirmComplete(null)}
        onConfirm={handleConfirmComplete}
        loading={updateTask.isPending}
        title="Mark Task Completed"
        message={`Are you sure you want to mark "${confirmComplete?.name}" as Completed?`}
        confirmLabel="Mark Completed"
      />
    </div>
  );
}
