import { Router } from 'express';
import { z } from 'zod';
import { notion } from '../config/notion';
import { requireStaffRole } from '../middleware/auth';
import { getIdempotentResult, setIdempotentResult } from '../services/idempotency';
import {
  buildPageBodyBlocks,
  fetchAllProjects,
  fetchAllTasks,
  getDatabaseParent,
} from '../services/notionDataService';
import { mapNotionTask, toTitle } from '../services/schemaMapper';

const router = Router();

const taskPayloadSchema = z.object({
  name: z.string().min(1, 'Task Name is required'),
  projectId: z.string().optional().nullable(),
  status: z.string().optional().nullable(),
  priority: z.string().optional().nullable(),
  dueDate: z.string().optional().nullable(),
  complete: z.boolean().optional(),
  description: z.string().optional().nullable(),
  internalNotes: z.string().optional().nullable(),
  assignedStaff: z.string().optional().nullable(),
});

router.get('/', async (req, res, next) => {
  try {
    const projectsRes = await fetchAllProjects();
    const tasksRes = await fetchAllTasks(projectsRes.items);
    let items = tasksRes.items;

    if (req.auth.role === 'client') {
      items = items.filter((t) => t.clientIds.includes(req.auth.clientId!));
      items = items.map(({ internalNotes: _hidden, ...rest }) => ({ ...rest, internalNotes: null }));
    }

    const projectId = String(req.query.projectId || '').trim();
    const clientId = String(req.query.clientId || '').trim();
    const status = String(req.query.status || '').trim();
    const priority = String(req.query.priority || '').trim();
    const overdue = req.query.overdue === 'true';
    const search = String(req.query.search || '').trim().toLowerCase();
    const page = Math.max(1, Number(req.query.page || 1));
    const pageSize = Math.min(200, Math.max(1, Number(req.query.pageSize || 100)));

    if (projectId && projectId !== 'all') {
      items = items.filter((t) => t.projectIds.includes(projectId));
    }
    if (clientId && clientId !== 'all') {
      items = items.filter((t) => t.clientIds.includes(clientId));
    }
    if (status && status !== 'all') {
      items = items.filter((t) => t.status === status);
    }
    if (priority && priority !== 'all') {
      items = items.filter((t) => t.priority === priority);
    }
    if (overdue) {
      const today = new Date().toISOString().slice(0, 10);
      items = items.filter((t) => !t.complete && t.dueDate && t.dueDate < today);
    }
    if (search) {
      items = items.filter((t) => t.name.toLowerCase().includes(search));
    }

    const total = items.length;
    const start = (page - 1) * pageSize;

    res.json({
      items: items.slice(start, start + pageSize),
      total,
      page,
      pageSize,
      accessible: tasksRes.accessible,
      ...(tasksRes.error ? { warning: tasksRes.error } : {}),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireStaffRole, async (req, res, next) => {
  try {
    const idempotencyKey = req.header('x-idempotency-key');
    const cached = getIdempotentResult(idempotencyKey);
    if (cached) {
      res.status(200).json(cached);
      return;
    }

    const body = taskPayloadSchema.parse(req.body);
    const properties: Record<string, any> = {
      Name: toTitle(body.name),
    };

    if (body.projectId) properties['Project '] = { relation: [{ id: body.projectId }] };
    if (body.status) properties['Status'] = { status: { name: body.status } };
    if (body.priority) properties['Priority '] = { select: { name: body.priority } };
    if (body.dueDate) properties['Due Date '] = { date: { start: body.dueDate } };
    if (typeof body.complete === 'boolean') {
      properties['Complete '] = { checkbox: body.complete };
    }

    const children = buildPageBodyBlocks([
      { label: 'Description', value: body.description },
      { label: 'Assigned Staff', value: body.assignedStaff },
      { label: 'Internal Notes', value: body.internalNotes },
    ]);

    const created = await notion.pages.create({
      parent: getDatabaseParent('tasks'),
      properties,
      ...(children ? { children } : {}),
    });

    const payload = { item: mapNotionTask(created) };
    setIdempotentResult(idempotencyKey, payload);
    res.status(201).json(payload);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireStaffRole, async (req, res, next) => {
  try {
    const body = taskPayloadSchema.partial().parse(req.body);
    const properties: Record<string, any> = {};

    if (body.name) properties['Name'] = toTitle(body.name);
    if (body.projectId !== undefined) {
      properties['Project '] = body.projectId ? { relation: [{ id: body.projectId }] } : { relation: [] };
    }
    if (body.status) properties['Status'] = { status: { name: body.status } };
    if (body.priority !== undefined) {
      properties['Priority '] = body.priority ? { select: { name: body.priority } } : { select: null };
    }
    if (body.dueDate !== undefined) {
      properties['Due Date '] = body.dueDate ? { date: { start: body.dueDate } } : { date: null };
    }
    if (typeof body.complete === 'boolean') {
      properties['Complete '] = { checkbox: body.complete };
    }

    const updated = await notion.pages.update({
      page_id: String(req.params.id),
      properties,
    });

    res.json({ item: mapNotionTask(updated) });
  } catch (err) {
    next(err);
  }
});

export default router;
