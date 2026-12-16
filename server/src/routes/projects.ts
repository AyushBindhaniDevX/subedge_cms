import { Router } from 'express';
import { z } from 'zod';
import { notion } from '../config/notion';
import { requireStaffRole } from '../middleware/auth';
import { getIdempotentResult, setIdempotentResult } from '../services/idempotency';
import { buildPageBodyBlocks, fetchAllProjects, getDatabaseParent } from '../services/notionDataService';
import { mapNotionProject, toTitle } from '../services/schemaMapper';

const router = Router();

const projectPayloadSchema = z.object({
  name: z.string().min(1, 'Project Name is required'),
  clientId: z.string().optional().nullable(),
  status: z.string().optional().nullable(),
  priority: z.string().optional().nullable(),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  assignedStaff: z.string().optional().nullable(),
});

router.get('/', async (req, res, next) => {
  try {
    const result = await fetchAllProjects();
    let items = result.items;

    if (req.auth.role === 'client') {
      items = items.filter((p) => p.clientIds.includes(req.auth.clientId!));
    }

    const clientId = String(req.query.clientId || '').trim();
    const status = String(req.query.status || '').trim();
    const search = String(req.query.search || '').trim().toLowerCase();
    const page = Math.max(1, Number(req.query.page || 1));
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 50)));

    if (clientId && clientId !== 'all') {
      items = items.filter((p) => p.clientIds.includes(clientId));
    }
    if (status && status !== 'all') {
      items = items.filter((p) => p.status === status);
    }
    if (search) {
      items = items.filter((p) => p.name.toLowerCase().includes(search));
    }

    const total = items.length;
    const start = (page - 1) * pageSize;
    res.json({
      items: items.slice(start, start + pageSize),
      total,
      page,
      pageSize,
      accessible: result.accessible,
      ...(result.error ? { warning: result.error } : {}),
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

    const body = projectPayloadSchema.parse(req.body);
    const properties: Record<string, any> = {
      Name: toTitle(body.name),
    };

    if (body.clientId) properties['Clients '] = { relation: [{ id: body.clientId }] };
    if (body.status) properties['Status'] = { status: { name: body.status } };
    if (body.priority) properties['Priority '] = { select: { name: body.priority } };
    if (body.startDate) {
      properties['Start | End Date '] = {
        date: {
          start: body.startDate,
          ...(body.endDate ? { end: body.endDate } : {}),
        },
      };
    } else if (body.endDate) {
      properties['Start | End Date '] = { date: { start: body.endDate } };
    }

    const children = buildPageBodyBlocks([
      { label: 'Description', value: body.description },
      { label: 'Assigned Staff', value: body.assignedStaff },
    ]);

    const created = await notion.pages.create({
      parent: getDatabaseParent('projects'),
      properties,
      ...(children ? { children } : {}),
    });

    const payload = { item: mapNotionProject(created) };
    setIdempotentResult(idempotencyKey, payload);
    res.status(201).json(payload);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireStaffRole, async (req, res, next) => {
  try {
    const body = projectPayloadSchema.partial().parse(req.body);
    const properties: Record<string, any> = {};

    if (body.name) properties['Name'] = toTitle(body.name);
    if (body.clientId !== undefined) {
      properties['Clients '] = body.clientId ? { relation: [{ id: body.clientId }] } : { relation: [] };
    }
    if (body.status) properties['Status'] = { status: { name: body.status } };
    if (body.priority !== undefined) {
      properties['Priority '] = body.priority ? { select: { name: body.priority } } : { select: null };
    }
    if (body.startDate !== undefined || body.endDate !== undefined) {
      if (body.startDate) {
        properties['Start | End Date '] = {
          date: { start: body.startDate, ...(body.endDate ? { end: body.endDate } : {}) },
        };
      } else if (body.endDate) {
        properties['Start | End Date '] = { date: { start: body.endDate } };
      } else {
        properties['Start | End Date '] = { date: null };
      }
    }

    const updated = await notion.pages.update({
      page_id: String(req.params.id),
      properties,
    });

    res.json({ item: mapNotionProject(updated) });
  } catch (err) {
    next(err);
  }
});

export default router;
