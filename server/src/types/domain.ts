export type UserRole = 'admin' | 'hr_ops' | 'staff' | 'client';

export interface AuthContext {
  role: UserRole;
  userId?: string;
  clientId?: string;
}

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
