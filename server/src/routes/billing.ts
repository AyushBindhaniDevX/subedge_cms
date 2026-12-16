import { Router } from 'express';
import { z } from 'zod';
import { notion } from '../config/notion';
import { requireAuth, requireStaffRole } from '../middleware/auth';
import { getIdempotentResult, setIdempotentResult } from '../services/idempotency';
import {
  buildPageBodyBlocks,
  fetchAllBilling,
  getDatabaseParent,
} from '../services/notionDataService';
import { mapNotionBilling, toRichText, toTitle } from '../services/schemaMapper';

const router = Router();

const billingPayloadSchema = z.object({
  name: z.string().optional(),
  clientId: z.string().min(1, 'Client is required'),
  projectId: z.string().optional().nullable(),
  invoiceNumber: z.string().min(1, 'Invoice Number is required'),
  billingPeriod: z.string().optional().nullable(),
  billingCycle: z.string().optional().nullable(),
  amount: z.number().nonnegative('Invoice Amount must be non-negative'),
  paymentStatus: z.string().min(1, 'Payment Status is required'),
  invoiceDate: z.string().optional().nullable(),
  dueDate: z.string().optional().nullable(),
  paymentDate: z.string().optional().nullable(),
  nextRenewalDate: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const result = await fetchAllBilling();
    let items = result.items;

    // Server-side client authorization boundary: clients only see their own bills
    if (req.auth.role === 'client') {
      items = items
        .filter((b) => b.clientIds.includes(req.auth.clientId!))
        .map(({ notes: _hidden, ...rest }) => ({ ...rest, notes: null }));
    }

    const clientId = String(req.query.clientId || '').trim();
    const status = String(req.query.status || '').trim();
    const cycle = String(req.query.cycle || '').trim();
    const search = String(req.query.search || '').trim().toLowerCase();
    const page = Math.max(1, Number(req.query.page || 1));
    const pageSize = Math.min(200, Math.max(1, Number(req.query.pageSize || 100)));

    if (clientId && clientId !== 'all') {
      items = items.filter((b) => b.clientIds.includes(clientId));
    }
    if (status && status !== 'all') {
      items = items.filter((b) => b.paymentStatus === status);
    }
    if (cycle && cycle !== 'all') {
      items = items.filter((b) => b.billingCycle === cycle);
    }
    if (search) {
      items = items.filter(
        (b) =>
          b.name.toLowerCase().includes(search) ||
          (b.invoiceNumber && b.invoiceNumber.toLowerCase().includes(search)) ||
          (b.billingPeriod && b.billingPeriod.toLowerCase().includes(search)),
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

router.post('/', requireStaffRole, async (req, res, next) => {
  try {
    const idempotencyKey = req.header('x-idempotency-key');
    const cached = getIdempotentResult(idempotencyKey);
    if (cached) {
      res.status(200).json(cached);
      return;
    }

    const body = billingPayloadSchema.parse(req.body);
    const title = body.name?.trim() || `Invoice ${body.invoiceNumber}`;

    const properties: Record<string, any> = {
      Name: toTitle(title),
      'Clients ': { relation: [{ id: body.clientId }] },
      'Invoice Number': toRichText(body.invoiceNumber),
      Amount: { number: body.amount },
      'Payment Status': { select: { name: body.paymentStatus } },
    };

    if (body.projectId) properties['Project Link'] = { relation: [{ id: body.projectId }] };
    if (body.billingPeriod) properties['Billing Period'] = toRichText(body.billingPeriod);
    if (body.billingCycle) properties['Billing Cycle'] = { select: { name: body.billingCycle } };
    if (body.invoiceDate) properties['Date'] = { date: { start: body.invoiceDate } };
    if (body.dueDate) properties['Due Date'] = { date: { start: body.dueDate } };
    if (body.nextRenewalDate) properties['Next Renewal Date'] = { date: { start: body.nextRenewalDate } };

    const children = buildPageBodyBlocks([
      { label: 'Payment Date', value: body.paymentDate },
      { label: 'Notes', value: body.notes },
    ]);

    const created = await notion.pages.create({
      parent: getDatabaseParent('billing'),
      properties,
      ...(children ? { children } : {}),
    });

    const payload = { item: mapNotionBilling(created) };
    setIdempotentResult(idempotencyKey, payload);
    res.status(201).json(payload);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireStaffRole, async (req, res, next) => {
  try {
    const body = billingPayloadSchema.partial().parse(req.body);
    const properties: Record<string, any> = {};

    if (body.name) properties['Name'] = toTitle(body.name);
    if (body.clientId) properties['Clients '] = { relation: [{ id: body.clientId }] };
    if (body.projectId !== undefined) {
      properties['Project Link'] = body.projectId ? { relation: [{ id: body.projectId }] } : { relation: [] };
    }
    if (body.invoiceNumber !== undefined) properties['Invoice Number'] = toRichText(body.invoiceNumber);
    if (body.billingPeriod !== undefined) properties['Billing Period'] = toRichText(body.billingPeriod);
    if (body.billingCycle !== undefined) {
      properties['Billing Cycle'] = body.billingCycle ? { select: { name: body.billingCycle } } : { select: null };
    }
    if (typeof body.amount === 'number') properties['Amount'] = { number: body.amount };
    if (body.paymentStatus) properties['Payment Status'] = { select: { name: body.paymentStatus } };
    if (body.invoiceDate !== undefined) {
      properties['Date'] = body.invoiceDate ? { date: { start: body.invoiceDate } } : { date: null };
    }
    if (body.dueDate !== undefined) {
      properties['Due Date'] = body.dueDate ? { date: { start: body.dueDate } } : { date: null };
    }
    if (body.nextRenewalDate !== undefined) {
      properties['Next Renewal Date'] = body.nextRenewalDate ? { date: { start: body.nextRenewalDate } } : { date: null };
    }

    const updated = await notion.pages.update({
      page_id: String(req.params.id),
      properties,
    });

    res.json({ item: mapNotionBilling(updated) });
  } catch (err) {
    next(err);
  }
});

export default router;
