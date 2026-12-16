import { Client } from '@notionhq/client';
import { env, type DatabaseKey } from './env';

export const notion = new Client({
  auth: env.notionApiKey,
  retry: {
    maxRetries: 3,
    initialRetryDelayMs: 1000,
    maxRetryDelayMs: 15000,
  },
});

export interface DataSourceQueryResult {
  pages: any[];
  hasMore: boolean;
  nextCursor: string | null;
}

const dataSourceIdCache = new Map<DatabaseKey, string>();

export async function resolveDataSourceId(key: DatabaseKey): Promise<string> {
  const cached = dataSourceIdCache.get(key);
  if (cached) return cached;

  const cfg = env.databases[key];
  try {
    const db = (await notion.databases.retrieve({ database_id: cfg.databaseId })) as any;
    const resolved = db?.data_sources?.[0]?.id || cfg.dataSourceId;
    dataSourceIdCache.set(key, resolved);
    return resolved;
  } catch {
    return cfg.dataSourceId;
  }
}

export async function queryAllPages(
  key: DatabaseKey,
  options?: {
    filter?: Record<string, unknown>;
    sorts?: Array<Record<string, unknown>>;
    pageSize?: number;
    maxPages?: number;
  },
): Promise<any[]> {
  const dataSourceId = await resolveDataSourceId(key);
  const results: any[] = [];
  let cursor: string | undefined;
  const pageSize = options?.pageSize ?? 100;
  const maxPages = options?.maxPages ?? 20;
  let pageCount = 0;

  do {
    const response = (await notion.dataSources.query({
      data_source_id: dataSourceId,
      page_size: pageSize,
      ...(cursor ? { start_cursor: cursor } : {}),
      ...(options?.filter ? { filter: options.filter as any } : {}),
      ...(options?.sorts ? { sorts: options.sorts as any } : {}),
    })) as any;

    results.push(...(response.results || []));
    cursor = response.has_more ? response.next_cursor : undefined;
    pageCount += 1;
  } while (cursor && pageCount < maxPages);

  return results;
}

export async function queryPagesPaginated(
  key: DatabaseKey,
  options?: {
    filter?: Record<string, unknown>;
    sorts?: Array<Record<string, unknown>>;
    pageSize?: number;
    cursor?: string;
  },
): Promise<DataSourceQueryResult> {
  const dataSourceId = await resolveDataSourceId(key);
  const response = (await notion.dataSources.query({
    data_source_id: dataSourceId,
    page_size: options?.pageSize ?? 50,
    ...(options?.cursor ? { start_cursor: options.cursor } : {}),
    ...(options?.filter ? { filter: options.filter as any } : {}),
    ...(options?.sorts ? { sorts: options.sorts as any } : {}),
  })) as any;

  return {
    pages: response.results || [],
    hasMore: Boolean(response.has_more),
    nextCursor: response.next_cursor ?? null,
  };
}
