import { useState } from 'react';
import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import {
  Briefcase,
  CalendarClock,
  CheckSquare,
  CreditCard,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCreateOperation, useProjects, useSchemas } from '../../hooks/useOpsData';
import { cn } from '../../lib/utils';
import { Button, Field, Input, Modal, Select, Textarea } from '../ui/primitives';

const CLIENT_TABS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/projects', label: 'Projects', icon: Briefcase },
  { to: '/tasks', label: 'Deliverables', icon: CheckSquare },
  { to: '/tickets', label: 'Support & Updates', icon: LifeBuoy },
  { to: '/bills', label: 'Bills', icon: CreditCard },
  { to: '/schedule', label: 'Schedule', icon: CalendarClock },
  { to: '/services', label: 'Services', icon: Layers },
];

export function ClientPortalShell() {
  const { user, logout } = useAuth();
  const qc = useQueryClient();
  const isFetching = useIsFetching();
  const [ticketModalOpen, setTicketModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [projectId, setProjectId] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [details, setDetails] = useState('');

  const { data: projectsRes } = useProjects();
  const { data: schemas } = useSchemas();
  const createOp = useCreateOperation();

  const priorityOptions = schemas?.operations?.properties?.['Priority']?.options || ['Low', 'Medium', 'High', 'Urgent'];

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await createOp.mutateAsync({
      title: title.trim(),
      updateType: 'Issue / Support Ticket',
      projectId: projectId || null,
      priority,
      details: details.trim() || null,
      currentStatus: 'Open',
    });
    setTitle('');
    setProjectId('');
    setDetails('');
    setTicketModalOpen(false);
  };

  return (
    <div className="min-h-screen bg-white text-[#1a1a2e] flex flex-col">
      <header className="sticky top-0 z-30 h-20 border-b border-[#e2e8f0] bg-white px-4 sm:px-8">
        <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <img src="/subedge-logo.png" alt="Subedge" className="h-6 w-auto shrink-0 object-contain" />
            <div className="hidden sm:block border-l border-[#e2e8f0] pl-3 whitespace-nowrap">
              <div className="text-[13px] font-semibold leading-tight text-[#1a1a2e]">Client Portal</div>
              <div className="text-[11px] font-medium leading-tight text-[#0d7377] max-w-[160px] truncate">
                {user?.clientName || 'Client Workspace'}
              </div>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-6 shrink-0">
            {CLIENT_TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  end={tab.end}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex items-center gap-1.5 border-b-2 py-6 text-[13px] font-semibold whitespace-nowrap transition-colors',
                      isActive
                        ? 'border-[#0d7377] text-[#0d7377]'
                        : 'border-transparent text-[#64748b] hover:text-[#1a1a2e]',
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{tab.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              pill
              onClick={() => qc.invalidateQueries()}
              disabled={isFetching > 0}
              title="Refresh"
            >
              <RefreshCw className={cn('h-4 w-4', isFetching > 0 && 'animate-spin')} />
            </Button>
            <Button size="sm" pill onClick={() => setTicketModalOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>New Ticket</span>
            </Button>
            <Button variant="secondary" size="sm" pill onClick={logout}>
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="flex overflow-x-auto border-b border-[#e2e8f0] bg-white px-4 py-2 gap-2 lg:hidden">
        {CLIENT_TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              cn(
                'rounded-full px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap',
                isActive ? 'bg-[#0d7377] text-white' : 'bg-[#f8fafc] text-[#64748b]',
              )
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </div>

      <main className="flex-1 bg-[#f8fafc] px-4 py-8 sm:px-8">
        <div className="mx-auto max-w-[1280px]">
          <Outlet />
        </div>
      </main>

      <Modal
        open={ticketModalOpen}
        onClose={() => setTicketModalOpen(false)}
        title="Submit Support Request"
        description="Your request is routed directly to your dedicated Subedge delivery team."
      >
        <form onSubmit={handleSubmitTicket} className="space-y-4">
          <Field label="Subject" required>
            <Input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Briefly describe your request or issue..."
            />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Related Project">
              <Select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                <option value="">General inquiry</option>
                {(projectsRes?.items || []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Priority">
              <Select value={priority} onChange={(e) => setPriority(e.target.value)}>
                {priorityOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Details">
            <Textarea
              rows={4}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Share any context, links, or steps to reproduce..."
            />
          </Field>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="secondary" onClick={() => setTicketModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createOp.isPending}>
              {createOp.isPending ? 'Submitting...' : 'Submit Ticket'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
