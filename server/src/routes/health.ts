import { Router } from 'express';
import { notion } from '../config/notion';
import { inspectAllSchemas } from '../services/schemaMapper';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const bot = await notion.users.me();
    const schemas = await inspectAllSchemas();

    const databases = Object.fromEntries(
      Object.entries(schemas).map(([key, schema]) => [
        key,
        {
          title: schema.title,
          databaseId: schema.databaseId,
          dataSourceId: schema.dataSourceId,
          accessible: schema.accessible,
          propertyCount: Object.keys(schema.properties).length,
          ...(schema.error ? { error: schema.error } : {}),
        },
      ]),
    );

    const allAccessible = Object.values(schemas).every((s) => s.accessible);

    res.json({
      status: allAccessible ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      notion: {
        connected: true,
        botName: bot.name || bot.id,
      },
      databases,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
