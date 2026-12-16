import { useState } from 'react';
import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  BarChart3,
  Briefcase,
  CalendarClock,
  CheckSquare,
  CreditCard,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Repeat,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useHealth } from '../../hooks/useOpsData';
import { cn } from '../../lib/utils';
import { StaffUpdateFormModal } from '../forms/StaffUpdateFormModal';
import { Button } from '../ui/primitives';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/clients', label: 'Clients', icon: Users },
  { to: '/projects', label: 'Projects', icon: Briefcase },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/tickets', label: 'Support Tickets', icon: LifeBuoy },
  { to: '/operations', label: 'Operations Updates', icon: Activity },
  { to: '/billing', label: 'Billing & Invoices', icon: CreditCard },
  { to: '/renewals', label: 'Renewal Calendar', icon: CalendarClock },
  { to: '/follow-ups', label: 'Follow-ups', icon: Repeat },
  { to: '/services', label: 'Subedge Services', icon: Layers },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickUpdateOpen, setQuickUpdateOpen] = useState(false);
  const { user, logout } = useAuth();
  const qc = useQueryClient();
  const isFetching = useIsFetching();
  const { data: health } = useHealth();

  const handleRefresh = () => {
    qc.invalidateQueries();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-20 items-center justify-between border-b border-[#e2e8f0] px-5">
        <div className="flex items-center gap-2.5 min-w-0">
          <img src="/subedge-logo.png" alt="Subedge" className="h-5 w-auto shrink-0 object-contain" />
          <div className="border-l border-[#e2e8f0] pl-2.5 whitespace-nowrap">
            <div className="text-[13px] font-semibold leading-tight tracking-tight text-[#1a1a2e]">SubEdge CMS</div>
            <div className="text-[11px] leading-tight text-[#64748b]">Operations</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-full p-1.5 text-[#64748b] hover:bg-[#f0f7f7] md:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-[8px] px-3 py-2 text-[13px] font-medium whitespace-nowrap transition-colors',
                  isActive
                    ? 'bg-[#f0f7f7] text-[#0d7377] font-semibold'
                    : 'text-[#3f3f3f] hover:bg-[#f8fafc] hover:text-[#1a1a2e]',
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-[#e2e8f0] p-4 space-y-2.5">
        <div className="flex items-center justify-between rounded-[8px] bg-[#f0f7f7] px-3 py-2 text-[12px]">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                health?.status === 'ok'
                  ? 'bg-[#0d7377]'
                  : health?.notion?.connected
                    ? 'bg-amber-500'
                    : 'bg-[#c13515]',
              )}
            />
            <span className="font-medium text-[#1a1a2e]">
              {health?.notion?.connected ? 'Workspace Synced' : 'Connecting...'}
            </span>
          </div>
          {health?.status === 'degraded' && <span className="text-[11px] text-[#c13515]">Partial</span>}
        </div>
        <div className="flex items-center justify-between px-1 text-[12px]">
          <div className="truncate pr-2">
            <div className="font-semibold text-[#1a1a2e] truncate">{user?.name}</div>
            <div className="text-[11px] uppercase text-[#64748b]">{user?.role}</div>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Sign out"
            className="rounded-full p-2 text-[#64748b] hover:bg-[#f0f7f7] hover:text-[#0d7377] cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-white text-[#1a1a2e]">
      <aside className="hidden w-64 shrink-0 border-r border-[#e2e8f0] bg-white md:sticky md:top-0 md:block md:h-screen">
        {navContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-[#1a1a2e]/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 h-full w-64 bg-white shadow-xl">{navContent}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-[#e2e8f0] bg-white/95 px-4 backdrop-blur-sm sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-full p-2 text-[#1a1a2e] hover:bg-[#f0f7f7] md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden text-[13px] text-[#64748b] sm:block">
              <span className="font-semibold text-[#1a1a2e]">SubEdge CMS</span> · Company Operations Portal
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Button variant="secondary" size="sm" pill onClick={handleRefresh} disabled={isFetching > 0}>
              <RefreshCw className={cn('h-3.5 w-3.5', isFetching > 0 && 'animate-spin')} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button size="sm" pill onClick={() => setQuickUpdateOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Staff Update</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 bg-[#f8fafc] p-4 sm:p-8">
          <div className="mx-auto max-w-[1280px]">
            <Outlet />
          </div>
        </main>
      </div>

      <StaffUpdateFormModal open={quickUpdateOpen} onClose={() => setQuickUpdateOpen(false)} />
    </div>
  );
}
