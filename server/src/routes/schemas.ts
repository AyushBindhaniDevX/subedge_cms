import { Router } from 'express';
import { inspectAllSchemas } from '../services/schemaMapper';
import { fetchWorkspaceUsers } from '../services/notionDataService';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const force = req.query.refresh === 'true';
    const schemas = await inspectAllSchemas(force);
    res.json({ schemas });
  } catch (err) {
    next(err);
  }
});

router.get('/users', async (req, res, next) => {
  try {
    const force = req.query.refresh === 'true';
    const users = await fetchWorkspaceUsers(force);
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

export default router;
