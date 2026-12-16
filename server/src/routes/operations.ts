import { Router } from 'express';
import { z } from 'zod';
import { notion } from '../config/notion';
import { requireStaffRole } from '../middleware/auth';
import { getIdempotentResult, setIdempotentResult } from '../services/idempotency';
import {
  buildPageBodyBlocks,
  fetchAllOperations,
  getDatabaseParent,
} from '../services/notionDataService';
import { mapNotionOperation, toRichText, toTitle } from '../services/schemaMapper';

const router = Router();

const operationPayloadSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  updateType: z.string().min(1, 'Update Type is required'),
  clientId: z.string().optional().nullable(),
  projectId: z.string().optional().nullable(),
  relatedTaskId: z.string().optional().nullable(),
  details: z.string().optional().nullable(),
  currentStatus: z.string().optional().nullable(),
  priority: z.string().optional().nullable(),
  nextAction: z.string().optional().nullable(),
  followUpDate: z.string().optional().nullable(),
  staffMemberIds: z.array(z.string()).optional(),
  clientVisibleUpdate: z.string().optional().nullable(),
  internalNotes: z.string().optional().nullable(),
  attachmentUrl: z.string().url('Attachment URL must be valid').optional().nullable().or(z.literal('')),
});

router.get('/', async (req, res, next) => {
  try {
    const result = await fetchAllOperations();
    let items = result.items;

    // Client-role boundary: never expose internal notes or Internal Note records
    if (req.auth.role === 'client') {
      items = items
        .filter((o) => o.clientIds.includes(req.auth.clientId!) && o.updateType !== 'Internal Note')
        .map(({ internalNotes: _hidden, ...rest }) => rest);
    }

    const updateType = String(req.query.updateType || '').trim();
    const clientId = String(req.query.clientId || '').trim();
    const projectId = String(req.query.projectId || '').trim();
    const status = String(req.query.status || '').trim();
    const priority = String(req.query.priority || '').trim();
    const ticketsOnly = req.query.ticketsOnly === 'true';
    const search = String(req.query.search || '').trim().toLowerCase();
    const page = Math.max(1, Number(req.query.page || 1));
    const pageSize = Math.min(200, Math.max(1, Number(req.query.pageSize || 100)));

    if (ticketsOnly) {
      items = items.filter((o) => o.updateType === 'Issue / Support Ticket');
    }
    if (updateType && updateType !== 'all') {
      items = items.filter((o) => o.updateType === updateType);
    }
    if (clientId && clientId !== 'all') {
      items = items.filter((o) => o.clientIds.includes(clientId));
    }
    if (projectId && projectId !== 'all') {
      items = items.filter((o) => o.projectIds.includes(projectId));
    }
    if (status && status !== 'all') {
      items = items.filter((o) => o.currentStatus === status);
    }
    if (priority && priority !== 'all') {
      items = items.filter((o) => o.priority === priority);
    }
    if (search) {
      items = items.filter(
        (o) =>
          o.title.toLowerCase().includes(search) ||
          (o.details && o.details.toLowerCase().includes(search)) ||
          (o.nextAction && o.nextAction.toLowerCase().includes(search)),
      );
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

router.post('/', async (req, res, next) => {
  try {
    const idempotencyKey = req.header('x-idempotency-key');
    const cached = getIdempotentResult(idempotencyKey);
    if (cached) {
      res.status(200).json(cached);
      return;
    }

    const body = operationPayloadSchema.parse(req.body);
    const isClient = req.auth.role === 'client';

    // Clients can only submit Issue / Support Ticket scoped to their own clientId, with no internal notes
    const effectiveUpdateType = isClient ? 'Issue / Support Ticket' : body.updateType;
    const effectiveClientId = isClient ? req.auth.clientId! : body.clientId;
    const effectiveInternalNotes = isClient ? null : body.internalNotes;

    const properties: Record<string, any> = {
      Update: toTitle(body.title),
      'Update Type': { select: { name: effectiveUpdateType } },
    };

    if (effectiveClientId) properties['Client'] = { relation: [{ id: effectiveClientId }] };
    if (body.projectId) properties['Project'] = { relation: [{ id: body.projectId }] };
    if (body.relatedTaskId) properties['Related Task'] = { relation: [{ id: body.relatedTaskId }] };
    const combinedDetails = [body.details, body.clientVisibleUpdate].filter(Boolean).join('\n\n');
    if (combinedDetails) properties['Details'] = toRichText(combinedDetails);
    if (body.currentStatus) properties['Current Status'] = { status: { name: body.currentStatus } };
    if (body.priority) properties['Priority'] = { select: { name: body.priority } };
    if (body.nextAction) properties['Next Action'] = toRichText(body.nextAction);
    if (body.followUpDate) properties['Follow-up Date'] = { date: { start: body.followUpDate } };
    if (body.staffMemberIds && body.staffMemberIds.length > 0) {
      properties['Staff Member'] = {
        people: body.staffMemberIds.map((id) => ({ id })),
      };
    }
    if (body.attachmentUrl) {
      properties['Attachments'] = {
        files: [
          {
            name: 'Attachment',
            type: 'external',
            external: { url: body.attachmentUrl },
          },
        ],
      };
    }

    const children = buildPageBodyBlocks([
      { label: 'Client-Visible Update', value: body.clientVisibleUpdate },
      { label: 'Internal Notes', value: effectiveInternalNotes },
    ]);

    const created = await notion.pages.create({
      parent: getDatabaseParent('operations'),
      properties,
      ...(children ? { children } : {}),
    });

    const payload = { item: mapNotionOperation(created) };
    setIdempotentResult(idempotencyKey, payload);
    res.status(201).json(payload);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireStaffRole, async (req, res, next) => {
  try {
    const body = operationPayloadSchema.partial().parse(req.body);
    const properties: Record<string, any> = {};

    if (body.title) properties['Update'] = toTitle(body.title);
    if (body.updateType) properties['Update Type'] = { select: { name: body.updateType } };
    if (body.clientId !== undefined) {
      properties['Client'] = body.clientId ? { relation: [{ id: body.clientId }] } : { relation: [] };
    }
    if (body.projectId !== undefined) {
      properties['Project'] = body.projectId ? { relation: [{ id: body.projectId }] } : { relation: [] };
    }
    if (body.relatedTaskId !== undefined) {
      properties['Related Task'] = body.relatedTaskId ? { relation: [{ id: body.relatedTaskId }] } : { relation: [] };
    }
    if (body.details !== undefined) properties['Details'] = toRichText(body.details);
    if (body.currentStatus) properties['Current Status'] = { status: { name: body.currentStatus } };
    if (body.priority !== undefined) {
      properties['Priority'] = body.priority ? { select: { name: body.priority } } : { select: null };
    }
    if (body.nextAction !== undefined) properties['Next Action'] = toRichText(body.nextAction);
    if (body.followUpDate !== undefined) {
      properties['Follow-up Date'] = body.followUpDate ? { date: { start: body.followUpDate } } : { date: null };
    }
    if (body.staffMemberIds !== undefined) {
      properties['Staff Member'] = {
        people: body.staffMemberIds.map((id) => ({ id })),
      };
    }

    const pageId = String(req.params.id);
    const updated = await notion.pages.update({
      page_id: pageId,
      properties,
    });

    if (body.internalNotes) {
      const blocks = buildPageBodyBlocks([{ label: 'Internal Note Update', value: body.internalNotes }]);
      if (blocks) {
        await notion.blocks.children.append({
          block_id: pageId,
          children: blocks,
        });
      }
    }

    res.json({ item: mapNotionOperation(updated) });
  } catch (err) {
    next(err);
  }
});

export default router;
