export type UserRole = 'admin' | 'hr_ops' | 'staff' | 'client';

export interface NotionUserSummary {
  id: string;
  name: string;
  email: string | null;
  avatarUrl: string | null;
  type: string;
}

export interface ClientRecord {
  id: string;
  url: string;
  createdTime: string;
  lastEditedTime: string;
  clientName: string;
  companyName: string | null;
  contactPerson: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  processStatus: string | null;
  paymentStatus: string | null;
  billingCycle: string | null;
  amount: number | null;
  clientSince: string | null;
  lastContact: string | null;
  nextMeeting: string | null;
  nextRenewalDate: string | null;
  projectIds: string[];
  incomeIds: string[];
  meetingIds: string[];
  notes: string | null;
}

export interface ProjectRecord {
  id: string;
  url: string;
  createdTime: string;
  lastEditedTime: string;
  name: string;
  status: string | null;
  priority: string | null;
  startDate: string | null;
  endDate: string | null;
  progress: number | null;
  clientIds: string[];
  taskIds: string[];
  noteIds: string[];
  collaborationIds: string[];
  resourceIds: string[];
  description: string | null;
}

export interface TaskRecord {
  id: string;
  url: string;
  createdTime: string;
  lastEditedTime: string;
  name: string;
  status: string | null;
  priority: string | null;
  dueDate: string | null;
  complete: boolean;
  projectIds: string[];
  clientIds: string[];
  subItemIds: string[];
  parentItemIds: string[];
  collaborationIds: string[];
  description: string | null;
  internalNotes: string | null;
}

export interface OperationRecord {
  id: string;
  url: string;
  createdTime: string;
  lastEditedTime: string;
  updateId: string | null;
  title: string;
  updateType: string | null;
  currentStatus: string | null;
  priority: string | null;
  details: string | null;
  nextAction: string | null;
  followUpDate: string | null;
  clientIds: string[];
  projectIds: string[];
  relatedTaskIds: string[];
  staffMembers: Array<{ id: string; name: string; avatarUrl: string | null }>;
  attachments: Array<{ name: string; url: string }>;
  internalNotes?: string | null;
}

export interface BillingRecord {
  id: string;
  url: string;
  createdTime: string;
  lastEditedTime: string;
  name: string;
  invoiceNumber: string | null;
  billingPeriod: string | null;
  billingCycle: string | null;
  amount: number | null;
  paymentStatus: string | null;
  invoiceDate: string | null;
  dueDate: string | null;
  nextRenewalDate: string | null;
  clientIds: string[];
  projectIds: string[];
  monthIds: string[];
  notes: string | null;
}

export interface SchemaPropertyMeta {
  name: string;
  type: string;
  options?: string[];
}

export interface DatabaseSchemaSummary {
  key: string;
  databaseId: string;
  dataSourceId: string;
  title: string;
  accessible: boolean;
  error?: string;
  properties: Record<string, SchemaPropertyMeta>;
}

export interface CalendarEvent {
  id: string;
  sourceId: string;
  category: 'task_deadline' | 'project_deadline' | 'ticket_followup' | 'invoice_due' | 'client_renewal';
  title: string;
  date: string;
  status: string | null;
  clientIds: string[];
  projectIds: string[];
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  accessible?: boolean;
  warning?: string;
}

export interface DashboardSummary {
  kpis: {
    totalClients: number;
    activeProjects: number;
    openTasks: number;
    openSupportTickets: number;
    overdueTasks: number;
    pendingPaymentsCount: number;
    pendingPaymentsAmount: number;
    upcomingRenewals: number;
  };
  charts: {
    tasksByStatus: Array<{ status: string; count: number }>;
    ticketsByPriority: Array<{ priority: string; count: number }>;
    monthlyRevenue: Array<{ month: string; revenue: number }>;
    clientProjectDistribution: Array<{ client: string; count: number }>;
  };
  lists: {
    upcomingDeadlines: Array<{ id: string; type: 'project' | 'task'; title: string; date: string; status: string | null }>;
    overdueTasks: TaskRecord[];
    openTickets: OperationRecord[];
    recentUpdates: OperationRecord[];
    billingReminders: BillingRecord[];
    upcomingRenewals: Array<{ id: string; source: 'client' | 'billing'; title: string; date: string; amount: number | null }>;
  };
  warnings: Record<string, string | undefined>;
}
