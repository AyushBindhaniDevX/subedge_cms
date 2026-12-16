import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AppShell } from './components/layout/AppShell';
import { ClientPortalShell } from './components/layout/ClientPortalShell';
import { AuthProvider, useAuth } from './context/AuthContext';
import { BillingPage } from './pages/BillingPage';
import {
  ClientBillsView,
  ClientOverviewView,
  ClientProjectsView,
  ClientScheduleView,
  ClientTasksView,
  ClientTicketsView,
} from './pages/ClientPortalViews';
import { ClientsPage } from './pages/ClientsPage';
import { FollowUpsPage } from './pages/FollowUpsPage';
import { LoginPage } from './pages/LoginPage';
import { OperationsUpdatesPage } from './pages/OperationsUpdatesPage';
import { OverviewPage } from './pages/OverviewPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { RenewalCalendarPage } from './pages/RenewalCalendarPage';
import { ReportsPage } from './pages/ReportsPage';
import { ServicesCatalogPage } from './pages/ServicesCatalogPage';
import { SettingsPage } from './pages/SettingsPage';
import { SupportTicketsPage } from './pages/SupportTicketsPage';
import { TasksPage } from './pages/TasksPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: true,
    },
  },
});

function AppRoutes() {
  const { isAuthenticated, isClient, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-[14px] text-[#6a6a6a]">
        Verifying your SubEdge CMS session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  if (isClient) {
    return (
      <Routes>
        <Route element={<ClientPortalShell />}>
          <Route path="/" element={<ClientOverviewView />} />
          <Route path="/projects" element={<ClientProjectsView />} />
          <Route path="/tasks" element={<ClientTasksView />} />
          <Route path="/tickets" element={<ClientTicketsView />} />
          <Route path="/bills" element={<ClientBillsView />} />
          <Route path="/schedule" element={<ClientScheduleView />} />
          <Route path="/services" element={<ServicesCatalogPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/clients" element={<ClientsPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/tasks" element={<TasksPage />} />
        <Route path="/tickets" element={<SupportTicketsPage />} />
        <Route path="/operations" element={<OperationsUpdatesPage />} />
        <Route path="/billing" element={<BillingPage />} />
        <Route path="/renewals" element={<RenewalCalendarPage />} />
        <Route path="/follow-ups" element={<FollowUpsPage />} />
        <Route path="/services" element={<ServicesCatalogPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
        <Toaster position="bottom-right" richColors closeButton />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
