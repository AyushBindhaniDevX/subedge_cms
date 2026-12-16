import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  port: Number(process.env.PORT || 5000),
  notionApiKey: process.env.NOTION_API_KEY || '',
  authSecret: process.env.AUTH_SECRET || 'subedge-cms-dev-secret-change-in-prod',
  staffPasscode: process.env.STAFF_PORTAL_PASSCODE || 'subedge-staff-2026',
  clientDefaultPasscode: process.env.CLIENT_PORTAL_PASSCODE || 'subedge-client-2026',
  databases: {
    clients: {
      databaseId: process.env.NOTION_CLIENTS_DATABASE_ID || '09f62b7c-fd4b-832c-90c2-01d887f2f420',
      dataSourceId: process.env.NOTION_CLIENTS_DATA_SOURCE_ID || '33b62b7c-fd4b-8373-9505-07b16a73d9e0',
    },
    projects: {
      databaseId: process.env.NOTION_PROJECTS_DATABASE_ID || 'c0062b7c-fd4b-8270-8418-81728c8f52d0',
      dataSourceId: process.env.NOTION_PROJECTS_DATA_SOURCE_ID || 'd6b62b7c-fd4b-822d-89ae-8772f3893cde',
    },
    tasks: {
      databaseId: process.env.NOTION_TASKS_DATABASE_ID || '1f662b7c-fd4b-8213-b833-01130de59fe8',
      dataSourceId: process.env.NOTION_TASKS_DATA_SOURCE_ID || 'eb662b7c-fd4b-826c-a182-87a26c6a4923',
    },
    operations: {
      databaseId: process.env.NOTION_OPERATIONS_DATABASE_ID || '43862b7c-fd4b-81e5-bca7-ecedd129ce8e',
      dataSourceId: process.env.NOTION_OPERATIONS_DATA_SOURCE_ID || '43862b7c-fd4b-811d-b6e8-000b8934071e',
    },
    billing: {
      databaseId: process.env.NOTION_BILLING_DATABASE_ID || 'a5362b7c-fd4b-826f-82fa-81ea132411b0',
      dataSourceId: process.env.NOTION_BILLING_DATA_SOURCE_ID || '66a62b7c-fd4b-8285-8e89-8754e46693e6',
    },
  },
};

export type DatabaseKey = keyof typeof env.databases;
