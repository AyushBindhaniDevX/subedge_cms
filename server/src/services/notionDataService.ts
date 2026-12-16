import { env, type DatabaseKey } from '../config/env';
import { notion, queryAllPages } from '../config/notion';
import {
  mapNotionBilling,
  mapNotionClient,
  mapNotionOperation,
  mapNotionProject,
  mapNotionTask,
} from './schemaMapper';
import type {
  BillingRecord,
  ClientRecord,
  NotionUserSummary,
  OperationRecord,
  ProjectRecord,
  TaskRecord,
} from '../types/domain';

export async function safeQueryAll<T>(
  key: DatabaseKey,
  mapper: (page: any) => T,
  options?: { filter?: Record<string, unknown>; sorts?: Array<Record<string, unknown>> },
): Promise<{ items: T[]; accessible: boolean; error?: string }> {
  try {
    const pages = await queryAllPages(key, options);
    return { items: pages.map(mapper), accessible: true };
  } catch (err: any) {
    return {
      items: [],
      accessible: false,
      error: err?.message || `Failed to query ${key}`,
    };
  }
}

export async function fetchAllClients() {
  return safeQueryAll<ClientRecord>('clients', mapNotionClient);
}

export async function fetchAllProjects() {
  return safeQueryAll<ProjectRecord>('projects', mapNotionProject);
}

export async function fetchAllTasks(projects?: ProjectRecord[]) {
  const projectClientMap = new Map<string, string[]>();
  if (projects) {
    for (const p of projects) {
      projectClientMap.set(p.id, p.clientIds);
    }
  }
  return safeQueryAll<TaskRecord>('tasks', (page) => mapNotionTask(page, projectClientMap));
}

export async function fetchAllOperations() {
  return safeQueryAll<OperationRecord>('operations', mapNotionOperation, {
    sorts: [{ timestamp: 'created_time', direction: 'descending' }],
  });
}

export async function fetchAllBilling() {
  return safeQueryAll<BillingRecord>('billing', mapNotionBilling);
}

let usersCache: { expiresAt: number; data: NotionUserSummary[] } | null = null;

export async function fetchWorkspaceUsers(forceRefresh = false): Promise<NotionUserSummary[]> {
  if (!forceRefresh && usersCache && usersCache.expiresAt > Date.now()) {
    return usersCache.data;
  }
  const response = await notion.users.list({ page_size: 100 });
  const users: NotionUserSummary[] = response.results
    .filter((u: any) => u.type === 'person')
    .map((u: any) => ({
      id: u.id,
      name: u.name || 'Unnamed Staff',
      email: u.person?.email ?? null,
      avatarUrl: u.avatar_url ?? null,
      type: u.type,
    }));

  usersCache = { expiresAt: Date.now() + 5 * 60 * 1000, data: users };
  return users;
}

export function buildPageBodyBlocks(lines: Array<{ label: string; value?: string | null }>) {
  const valid = lines.filter((l) => Boolean(l.value && l.value.trim()));
  if (valid.length === 0) return undefined;
  return valid.map((l) => ({
    object: 'block' as const,
    type: 'paragraph' as const,
    paragraph: {
      rich_text: [
        { type: 'text' as const, text: { content: `${l.label}: ` }, annotations: { bold: true } },
        { type: 'text' as const, text: { content: String(l.value).slice(0, 1900) } },
      ],
    },
  }));
}

export function getDatabaseParent(key: DatabaseKey) {
  return { database_id: env.databases[key].databaseId };
}
