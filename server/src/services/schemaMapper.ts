import { env, type DatabaseKey } from '../config/env';
import { notion, resolveDataSourceId } from '../config/notion';
import type {
  BillingRecord,
  ClientRecord,
  DatabaseSchemaSummary,
  OperationRecord,
  ProjectRecord,
  SchemaPropertyMeta,
  TaskRecord,
} from '../types/domain';

const schemaCache = new Map<DatabaseKey, { expiresAt: number; data: DatabaseSchemaSummary }>();
const SCHEMA_TTL_MS = 5 * 60 * 1000;

function readTitle(prop: any): string {
  if (!prop || prop.type !== 'title') return '';
  return (prop.title || []).map((t: any) => t.plain_text || '').join('');
}

function readRichText(prop: any): string | null {
  if (!prop || prop.type !== 'rich_text') return null;
  const text = (prop.rich_text || []).map((t: any) => t.plain_text || '').join('');
  return text || null;
}

function readSelect(prop: any): string | null {
  if (!prop) return null;
  if (prop.type === 'select') return prop.select?.name ?? null;
  if (prop.type === 'status') return prop.status?.name ?? null;
  return null;
}

function readDate(prop: any): { start: string | null; end: string | null } {
  if (!prop || prop.type !== 'date' || !prop.date) return { start: null, end: null };
  return { start: prop.date.start ?? null, end: prop.date.end ?? null };
}

function readRelationIds(prop: any): string[] {
  if (!prop || prop.type !== 'relation') return [];
  return (prop.relation || []).map((r: any) => r.id).filter(Boolean);
}

function readNumber(prop: any): number | null {
  if (!prop || prop.type !== 'number') return null;
  return typeof prop.number === 'number' ? prop.number : null;
}

function readRollupProgress(prop: any): number | null {
  if (!prop || prop.type !== 'rollup' || !prop.rollup) return null;
  if (prop.rollup.type === 'number' && typeof prop.rollup.number === 'number') {
    const val = prop.rollup.number;
    return val <= 1 && val >= 0 ? Math.round(val * 100) : Math.round(val);
  }
  return null;
}

function readUniqueId(prop: any): string | null {
  if (!prop || prop.type !== 'unique_id' || !prop.unique_id) return null;
  const { prefix, number } = prop.unique_id;
  if (number == null) return null;
  return prefix ? `${prefix}-${number}` : String(number);
}

function readPeople(prop: any): Array<{ id: string; name: string; avatarUrl: string | null }> {
  if (!prop || prop.type !== 'people') return [];
  return (prop.people || []).map((p: any) => ({
    id: p.id,
    name: p.name || 'Staff Member',
    avatarUrl: p.avatar_url || null,
  }));
}

function readFiles(prop: any): Array<{ name: string; url: string }> {
  if (!prop || prop.type !== 'files') return [];
  return (prop.files || [])
    .map((f: any) => ({
      name: f.name || 'Attachment',
      url: f.type === 'external' ? f.external?.url : f.file?.url,
    }))
    .filter((f: any) => Boolean(f.url));
}

export function toRichText(value?: string | null) {
  if (!value) return { rich_text: [] };
  return {
    rich_text: [{ type: 'text' as const, text: { content: value.slice(0, 2000) } }],
  };
}

export function toTitle(value: string) {
  return {
    title: [{ type: 'text' as const, text: { content: value.slice(0, 2000) } }],
  };
}

export async function inspectDatabaseSchema(key: DatabaseKey, forceRefresh = false): Promise<DatabaseSchemaSummary> {
  const cached = schemaCache.get(key);
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const cfg = env.databases[key];
  const dataSourceId = await resolveDataSourceId(key);

  try {
    const dbMeta = (await notion.databases.retrieve({ database_id: cfg.databaseId })) as any;
    const title = (dbMeta.title || []).map((t: any) => t.plain_text || '').join('').trim() || key;
    const ds = (await notion.dataSources.retrieve({ data_source_id: dataSourceId })) as any;
    const rawProps = ds.properties || {};

    const properties: Record<string, SchemaPropertyMeta> = {};
    for (const [name, def] of Object.entries<any>(rawProps)) {
      const meta: SchemaPropertyMeta = { name, type: def.type };
      if (def.type === 'select' && def.select?.options) {
        meta.options = def.select.options.map((o: any) => o.name);
      } else if (def.type === 'multi_select' && def.multi_select?.options) {
        meta.options = def.multi_select.options.map((o: any) => o.name);
      } else if (def.type === 'status' && def.status?.options) {
        meta.options = def.status.options.map((o: any) => o.name);
      }
      properties[name] = meta;
    }

    // Verify query access as well
    let accessible = true;
    let error: string | undefined;
    try {
      await notion.dataSources.query({ data_source_id: dataSourceId, page_size: 1 });
    } catch (qErr: any) {
      accessible = false;
      error = qErr?.message || 'Database query not accessible to integration';
    }

    const summary: DatabaseSchemaSummary = {
      key,
      databaseId: cfg.databaseId,
      dataSourceId,
      title,
      accessible,
      ...(error ? { error } : {}),
      properties,
    };

    schemaCache.set(key, { expiresAt: Date.now() + SCHEMA_TTL_MS, data: summary });
    return summary;
  } catch (err: any) {
    const summary: DatabaseSchemaSummary = {
      key,
      databaseId: cfg.databaseId,
      dataSourceId,
      title: key,
      accessible: false,
      error: err?.message || 'Unable to retrieve database schema',
      properties: {},
    };
    return summary;
  }
}

export async function inspectAllSchemas(forceRefresh = false): Promise<Record<DatabaseKey, DatabaseSchemaSummary>> {
  const keys: DatabaseKey[] = ['clients', 'projects', 'tasks', 'operations', 'billing'];
  const entries = await Promise.all(keys.map(async (k) => [k, await inspectDatabaseSchema(k, forceRefresh)] as const));
  return Object.fromEntries(entries) as Record<DatabaseKey, DatabaseSchemaSummary>;
}

export function mapNotionClient(page: any): ClientRecord {
  const p = page.properties || {};
  return {
    id: page.id,
    url: page.url,
    createdTime: page.created_time,
    lastEditedTime: page.last_edited_time,
    clientName: readTitle(p['Client Name']),
    companyName: readRichText(p['Company Name']),
    contactPerson: readRichText(p['Contact Person']),
    email: p['Email']?.email ?? null,
    phone: p['Phone']?.phone_number ?? null,
    address: readRichText(p['Address']),
    processStatus: readSelect(p['Process Status']),
    paymentStatus: readSelect(p['Payment Status ']),
    billingCycle: readSelect(p['Billing Cycle']),
    amount: readNumber(p['Amount']),
    clientSince: readDate(p['Client Since']).start,
    lastContact: readDate(p['Last Contact']).start,
    nextMeeting: readDate(p['Next Meeting ']).start,
    nextRenewalDate: readDate(p['Next Renewal Date']).start,
    projectIds: readRelationIds(p['Project ']),
    incomeIds: readRelationIds(p['Incomes']),
    meetingIds: readRelationIds(p['Meeting  ']),
    notes: readRichText(p['Notes']),
  };
}

export function mapNotionProject(page: any): ProjectRecord {
  const p = page.properties || {};
  const dates = readDate(p['Start | End Date ']);
  return {
    id: page.id,
    url: page.url,
    createdTime: page.created_time,
    lastEditedTime: page.last_edited_time,
    name: readTitle(p['Name']),
    status: readSelect(p['Status']),
    priority: readSelect(p['Priority ']),
    startDate: dates.start,
    endDate: dates.end,
    progress: readRollupProgress(p['Progress']),
    clientIds: readRelationIds(p['Clients ']),
    taskIds: readRelationIds(p['Tasks  ']),
    noteIds: readRelationIds(p['Notes']),
    collaborationIds: readRelationIds(p['collaboration ']),
    resourceIds: readRelationIds(p['Resources ']),
    description: readRichText(p['Description']),
  };
}

export function mapNotionTask(page: any, projectClientMap?: Map<string, string[]>): TaskRecord {
  const p = page.properties || {};
  const projectIds = readRelationIds(p['Project ']);
  const derivedClientIds = new Set<string>();
  if (projectClientMap) {
    for (const pid of projectIds) {
      for (const cid of projectClientMap.get(pid) || []) {
        derivedClientIds.add(cid);
      }
    }
  }
  const status = readSelect(p['Status']);
  const complete = Boolean(p['Complete ']?.checkbox) || status === 'Completed';

  return {
    id: page.id,
    url: page.url,
    createdTime: page.created_time,
    lastEditedTime: page.last_edited_time,
    name: readTitle(p['Name']),
    status,
    priority: readSelect(p['Priority ']),
    dueDate: readDate(p['Due Date ']).start,
    complete,
    projectIds,
    clientIds: Array.from(derivedClientIds),
    subItemIds: readRelationIds(p['Sub-item']),
    parentItemIds: readRelationIds(p['Parent item']),
    collaborationIds: readRelationIds(p['collaboration ']),
    description: readRichText(p['Description']),
    internalNotes: readRichText(p['Internal Notes']),
  };
}

export function mapNotionOperation(page: any): OperationRecord {
  const p = page.properties || {};
  return {
    id: page.id,
    url: page.url,
    createdTime: p['Created At']?.created_time || page.created_time,
    lastEditedTime: page.last_edited_time,
    updateId: readUniqueId(p['Update ID']),
    title: readTitle(p['Update']),
    updateType: readSelect(p['Update Type']),
    currentStatus: readSelect(p['Current Status']),
    priority: readSelect(p['Priority']),
    details: readRichText(p['Details']),
    nextAction: readRichText(p['Next Action']),
    followUpDate: readDate(p['Follow-up Date']).start,
    clientIds: readRelationIds(p['Client']),
    projectIds: readRelationIds(p['Project']),
    relatedTaskIds: readRelationIds(p['Related Task']),
    staffMembers: readPeople(p['Staff Member']),
    attachments: readFiles(p['Attachments']),
  };
}

export function mapNotionBilling(page: any): BillingRecord {
  const p = page.properties || {};
  return {
    id: page.id,
    url: page.url,
    createdTime: page.created_time,
    lastEditedTime: page.last_edited_time,
    name: readTitle(p['Name']),
    invoiceNumber: readRichText(p['Invoice Number']),
    billingPeriod: readRichText(p['Billing Period']),
    billingCycle: readSelect(p['Billing Cycle']),
    amount: readNumber(p['Amount']),
    paymentStatus: readSelect(p['Payment Status']),
    invoiceDate: readDate(p['Date']).start,
    dueDate: readDate(p['Due Date']).start,
    nextRenewalDate: readDate(p['Next Renewal Date']).start,
    clientIds: readRelationIds(p['Clients ']),
    projectIds: readRelationIds(p['Project Link']),
    monthIds: readRelationIds(p['Months']),
    notes: readRichText(p['Notes']),
  };
}
