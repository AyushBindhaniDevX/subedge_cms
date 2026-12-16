import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, createIdempotencyKey, getErrorMessage } from '../lib/api';
import type {
  BillingRecord,
  CalendarEvent,
  ClientRecord,
  DashboardSummary,
  DatabaseSchemaSummary,
  NotionUserSummary,
  OperationRecord,
  PaginatedResponse,
  ProjectRecord,
  TaskRecord,
} from '../types/api';

const BG_REFETCH_MS = 60_000;

export function useHealth() {
  return useQuery({
    queryKey: ['health'],
    queryFn: async () => (await api.get('/health')).data,
    refetchInterval: BG_REFETCH_MS,
  });
}

export function useSchemas() {
  return useQuery({
    queryKey: ['schemas'],
    queryFn: async () =>
      (await api.get<{ schemas: Record<string, DatabaseSchemaSummary> }>('/schemas')).data.schemas,
    staleTime: 5 * 60_000,
  });
}

export function useWorkspaceUsers() {
  return useQuery({
    queryKey: ['workspace-users'],
    queryFn: async () => (await api.get<{ users: NotionUserSummary[] }>('/schemas/users')).data.users,
    staleTime: 5 * 60_000,
  });
}

export function useDashboardSummary() {
  return useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: async () => (await api.get<DashboardSummary>('/dashboard/summary')).data,
    refetchInterval: BG_REFETCH_MS,
  });
}

export function useClients(params?: { search?: string; status?: string }) {
  return useQuery({
    queryKey: ['clients', params],
    queryFn: async () =>
      (await api.get<PaginatedResponse<ClientRecord>>('/clients', { params: { pageSize: 100, ...params } })).data,
    refetchInterval: BG_REFETCH_MS,
  });
}

export function useClientDetail(id?: string) {
  return useQuery({
    queryKey: ['client-detail', id],
    enabled: Boolean(id),
    queryFn: async () =>
      (
        await api.get<{
          client: ClientRecord;
          projects: ProjectRecord[];
          tasks: TaskRecord[];
          billing: BillingRecord[];
          operations: OperationRecord[];
        }>(`/clients/${id}`)
      ).data,
  });
}

export function useProjects(params?: { clientId?: string; status?: string; search?: string }) {
  return useQuery({
    queryKey: ['projects', params],
    queryFn: async () =>
      (await api.get<PaginatedResponse<ProjectRecord>>('/projects', { params: { pageSize: 100, ...params } })).data,
    refetchInterval: BG_REFETCH_MS,
  });
}

export function useTasks(params?: {
  projectId?: string;
  clientId?: string;
  status?: string;
  priority?: string;
  overdue?: boolean;
  search?: string;
}) {
  return useQuery({
    queryKey: ['tasks', params],
    queryFn: async () =>
      (await api.get<PaginatedResponse<TaskRecord>>('/tasks', { params: { pageSize: 200, ...params } })).data,
    refetchInterval: BG_REFETCH_MS,
  });
}

export function useOperations(params?: {
  ticketsOnly?: boolean;
  updateType?: string;
  clientId?: string;
  projectId?: string;
  status?: string;
  priority?: string;
  search?: string;
}) {
  return useQuery({
    queryKey: ['operations', params],
    queryFn: async () =>
      (await api.get<PaginatedResponse<OperationRecord>>('/operations', { params: { pageSize: 150, ...params } })).data,
    refetchInterval: BG_REFETCH_MS,
  });
}

export function useBilling(params?: { clientId?: string; status?: string; cycle?: string; search?: string }) {
  return useQuery({
    queryKey: ['billing', params],
    queryFn: async () =>
      (await api.get<PaginatedResponse<BillingRecord>>('/billing', { params: { pageSize: 150, ...params } })).data,
    refetchInterval: BG_REFETCH_MS,
  });
}

export function useCalendarEvents() {
  return useQuery({
    queryKey: ['calendar'],
    queryFn: async () => (await api.get<{ items: CalendarEvent[] }>('/calendar')).data.items,
    refetchInterval: BG_REFETCH_MS,
  });
}

function useInvalidateAll() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['dashboard-summary'] });
    qc.invalidateQueries({ queryKey: ['calendar'] });
    qc.invalidateQueries({ queryKey: ['clients'] });
    qc.invalidateQueries({ queryKey: ['client-detail'] });
    qc.invalidateQueries({ queryKey: ['projects'] });
    qc.invalidateQueries({ queryKey: ['tasks'] });
    qc.invalidateQueries({ queryKey: ['operations'] });
    qc.invalidateQueries({ queryKey: ['billing'] });
  };
}

export function useCreateClient() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) =>
      (await api.post('/clients', payload, { headers: { 'x-idempotency-key': createIdempotencyKey() } })).data,
    onSuccess: () => {
      toast.success('Client saved');
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useUpdateClient() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      (await api.patch(`/clients/${id}`, data)).data,
    onSuccess: () => {
      toast.success('Client updated');
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useCreateProject() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) =>
      (await api.post('/projects', payload, { headers: { 'x-idempotency-key': createIdempotencyKey() } })).data,
    onSuccess: () => {
      toast.success('Project created');
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useUpdateProject() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      (await api.patch(`/projects/${id}`, data)).data,
    onSuccess: () => {
      toast.success('Project updated');
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useCreateTask() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) =>
      (await api.post('/tasks', payload, { headers: { 'x-idempotency-key': createIdempotencyKey() } })).data,
    onSuccess: () => {
      toast.success('Task created');
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useUpdateTask() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      (await api.patch(`/tasks/${id}`, data)).data,
    onSuccess: () => {
      toast.success('Task updated');
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useCreateOperation() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) =>
      (await api.post('/operations', payload, { headers: { 'x-idempotency-key': createIdempotencyKey() } })).data,
    onSuccess: () => {
      toast.success('Operations update recorded');
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useUpdateOperation() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      (await api.patch(`/operations/${id}`, data)).data,
    onSuccess: () => {
      toast.success('Update saved');
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useCreateBilling() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) =>
      (await api.post('/billing', payload, { headers: { 'x-idempotency-key': createIdempotencyKey() } })).data,
    onSuccess: () => {
      toast.success('Invoice recorded');
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useUpdateBilling() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      (await api.patch(`/billing/${id}`, data)).data,
    onSuccess: () => {
      toast.success('Billing record updated');
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}
