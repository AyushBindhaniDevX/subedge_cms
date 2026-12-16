import dotenv from 'dotenv';
import path from 'path';
import { Client } from '@notionhq/client';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const apiKey = process.env.NOTION_API_KEY;
if (!apiKey) {
  console.error('Error: NOTION_API_KEY is not set in server/.env or environment.');
  process.exit(1);
}

const notion = new Client({ auth: apiKey });

const DATABASES = [
  {
    key: 'clients',
    databaseId: process.env.NOTION_CLIENTS_DATABASE_ID || '09f62b7c-fd4b-832c-90c2-01d887f2f420',
    dataSourceId: '33b62b7c-fd4b-8373-9505-07b16a73d9e0',
  },
  {
    key: 'projects',
    databaseId: process.env.NOTION_PROJECTS_DATABASE_ID || 'c0062b7c-fd4b-8270-8418-81728c8f52d0',
    dataSourceId: 'd6b62b7c-fd4b-822d-89ae-8772f3893cde',
  },
  {
    key: 'tasks',
    databaseId: process.env.NOTION_TASKS_DATABASE_ID || '1f662b7c-fd4b-8213-b833-01130de59fe8',
    dataSourceId: 'eb662b7c-fd4b-826c-a182-87a26c6a4923',
  },
  {
    key: 'operations',
    databaseId: process.env.NOTION_OPERATIONS_DATABASE_ID || '43862b7c-fd4b-81e5-bca7-ecedd129ce8e',
    dataSourceId: '43862b7c-fd4b-811d-b6e8-000b8934071e',
  },
  {
    key: 'billing',
    databaseId: process.env.NOTION_BILLING_DATABASE_ID || 'a5362b7c-fd4b-826f-82fa-81ea132411b0',
    dataSourceId: '66a62b7c-fd4b-8285-8e89-8754e46693e6',
  },
];

async function inspectAll() {
  const me = await notion.users.me();
  console.log('Connected as Notion bot:', me.name || me.id);

  for (const db of DATABASES) {
    console.log(`\n=== ${db.key.toUpperCase()} ===`);
    try {
      const dbMeta = await notion.databases.retrieve({ database_id: db.databaseId });
      console.log('Database retrieved:', (dbMeta as { title?: Array<{ plain_text: string }> }).title?.map((t) => t.plain_text).join('') || db.databaseId);

      const dsId =
        (dbMeta as { data_sources?: Array<{ id: string; name: string }> }).data_sources?.[0]?.id ||
        db.dataSourceId;

      const ds = await notion.dataSources.retrieve({ data_source_id: dsId });
      console.log(`DataSource ID: ${dsId}`);
      const properties = (ds as { properties?: Record<string, any> }).properties || {};
      for (const [propName, propDef] of Object.entries(properties)) {
        const extra: Record<string, unknown> = {};
        if (propDef.type === 'select' && propDef.select?.options) {
          extra.options = propDef.select.options.map((o: any) => o.name);
        } else if (propDef.type === 'multi_select' && propDef.multi_select?.options) {
          extra.options = propDef.multi_select.options.map((o: any) => o.name);
        } else if (propDef.type === 'status' && propDef.status?.options) {
          extra.options = propDef.status.options.map((o: any) => o.name);
        } else if (propDef.type === 'relation') {
          extra.relation = propDef.relation;
        }
        console.log(`  - "${propName}" (${propDef.type})`, Object.keys(extra).length ? JSON.stringify(extra) : '');
      }

      const sample = await notion.dataSources.query({ data_source_id: dsId, page_size: 2 });
      console.log(`Sample record count returned: ${sample.results.length} (has_more: ${sample.has_more})`);
    } catch (err: any) {
      console.error(`Failed to inspect ${db.key}:`, err?.message || err);
    }
  }
}

inspectAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
