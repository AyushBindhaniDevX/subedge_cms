import { Router } from 'express';
import { z } from 'zod';
import { notion } from '../config/notion';
import { requireStaffRole } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { getIdempotentResult, setIdempotentResult } from '../services/idempotency';
import {
  buildPageBodyBlocks,
  fetchAllBilling,
  fetchAllClients,
  fetchAllOperations,
  fetchAllProjects,
  fetchAllTasks,
  getDatabaseParent,
} from '../services/notionDataService';
import { mapNotionClient, toRichText, toTitle } from '../services/schemaMapper';

const router = Router();

const clientPayloadSchema = z.object({
  clientName: z.string().min(1, 'Client Name is required'),
  companyName: z.string().optional().nullable(),
  contactPerson: z.string().optional().nullable(),
  email: z.string().email('Invalid email address').optional().nullable().or(z.literal('')),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  processStatus: z.string().optional().nullable(),
  paymentStatus: z.string().optional().nullable(),
  billingCycle: z.string().optional().nullable(),
  amount: z.number().nonnegative().optional().nullable(),
  clientSince: z.string().optional().nullable(),
  lastContact: z.string().optional().nullable(),
  nextMeeting: z.string().optional().nullable(),
  nextRenewalDate: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

router.get('/', async (req, res, next) => {
  try {
    const result = await fetchAllClients();
    let items = result.items;

    // Server-side client authorization boundary
    if (req.auth.role === 'client') {
      items = items.filter((c) => c.id === req.auth.clientId);
    }

    const search = String(req.query.search || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim();
    const page = Math.max(1, Number(req.query.page || 1));
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 50)));

    if (search) {
      items = items.filter(
        (c) =>
          c.clientName.toLowerCase().includes(search) ||
          (c.email && c.email.toLowerCase().includes(search)) ||
          (c.phone && c.phone.toLowerCase().includes(search)) ||
          (c.address && c.address.toLowerCase().includes(search)),
      );
    }
    if (status && status !== 'all') {
      items = items.filter((c) => c.processStatus === status);
    }

    const total = items.length;
    const start = (page - 1) * pageSize;
    const paginated = items.slice(start, start + pageSize);

    res.json({
      items: paginated,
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

router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    if (req.auth.role === 'client' && req.auth.clientId !== id) {
      throw new AppError('Access denied to this client profile.', 403, 'FORBIDDEN');
    }

    const page = await notion.pages.retrieve({ page_id: id });
    const client = mapNotionClient(page);

    const [projectsRes, billingRes, opsRes] = await Promise.all([
      fetchAllProjects(),
      fetchAllBilling(),
      fetchAllOperations(),
    ]);

    const projects = projectsRes.items.filter((p) => p.clientIds.includes(id));
    const projectIds = new Set(projects.map((p) => p.id));
    const tasksRes = await fetchAllTasks(projects);
    const tasks = tasksRes.items.filter((t) => t.projectIds.some((pid) => projectIds.has(pid)));

    const billing =
      req.auth.role === 'client'
        ? [] // Keep private billing restricted for client role unless explicitly authorized
        : billingRes.items.filter((b) => b.clientIds.includes(id));

    let operations = opsRes.items.filter(
      (o) => o.clientIds.includes(id) || o.projectIds.some((pid) => projectIds.has(pid)),
    );
    if (req.auth.role === 'client') {
      operations = operations
        .filter((o) => o.updateType !== 'Internal Note')
        .map(({ internalNotes: _hidden, ...rest }) => rest);
    }

    res.json({
      client,
      projects,
      tasks,
      billing,
      operations,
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

    const body = clientPayloadSchema.parse(req.body);
    const properties: Record<string, any> = {
      'Client Name': toTitle(body.clientName),
    };

    if (body.email) properties['Email'] = { email: body.email };
    if (body.phone) properties['Phone'] = { phone_number: body.phone };
    if (body.address !== undefined) properties['Address'] = toRichText(body.address);
    if (body.processStatus) properties['Process Status'] = { status: { name: body.processStatus } };
    if (body.paymentStatus) properties['Payment Status '] = { status: { name: body.paymentStatus } };
    if (body.billingCycle) properties['Billing Cycle'] = { select: { name: body.billingCycle } };
    if (typeof body.amount === 'number') properties['Amount'] = { number: body.amount };
    if (body.clientSince) properties['Client Since'] = { date: { start: body.clientSince } };
    if (body.lastContact) properties['Last Contact'] = { date: { start: body.lastContact } };
    if (body.nextMeeting) properties['Next Meeting '] = { date: { start: body.nextMeeting } };
    if (body.nextRenewalDate) properties['Next Renewal Date'] = { date: { start: body.nextRenewalDate } };

    const children = buildPageBodyBlocks([
      { label: 'Company Name', value: body.companyName },
      { label: 'Contact Person', value: body.contactPerson },
      { label: 'Notes', value: body.notes },
    ]);

    const created = await notion.pages.create({
      parent: getDatabaseParent('clients'),
      properties,
      ...(children ? { children } : {}),
    });

    const record = mapNotionClient(created);
    const payload = { item: record };
    setIdempotentResult(idempotencyKey, payload);
    res.status(201).json(payload);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireStaffRole, async (req, res, next) => {
  try {
    const body = clientPayloadSchema.partial().parse(req.body);
    const properties: Record<string, any> = {};

    if (body.clientName) properties['Client Name'] = toTitle(body.clientName);
    if (body.email !== undefined) properties['Email'] = { email: body.email || null };
    if (body.phone !== undefined) properties['Phone'] = { phone_number: body.phone || null };
    if (body.address !== undefined) properties['Address'] = toRichText(body.address);
    if (body.processStatus) properties['Process Status'] = { status: { name: body.processStatus } };
    if (body.paymentStatus) properties['Payment Status '] = { status: { name: body.paymentStatus } };
    if (body.billingCycle !== undefined) {
      properties['Billing Cycle'] = body.billingCycle ? { select: { name: body.billingCycle } } : { select: null };
    }
    if (body.amount !== undefined) properties['Amount'] = { number: body.amount };
    if (body.clientSince !== undefined) {
      properties['Client Since'] = body.clientSince ? { date: { start: body.clientSince } } : { date: null };
    }
    if (body.lastContact !== undefined) {
      properties['Last Contact'] = body.lastContact ? { date: { start: body.lastContact } } : { date: null };
    }
    if (body.nextMeeting !== undefined) {
      properties['Next Meeting '] = body.nextMeeting ? { date: { start: body.nextMeeting } } : { date: null };
    }
    if (body.nextRenewalDate !== undefined) {
      properties['Next Renewal Date'] = body.nextRenewalDate ? { date: { start: body.nextRenewalDate } } : { date: null };
    }

    const updated = await notion.pages.update({
      page_id: String(req.params.id),
      properties,
    });

    res.json({ item: mapNotionClient(updated) });
  } catch (err) {
    next(err);
  }
});

export default router;
