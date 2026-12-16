import { Router } from 'express';
import {
  fetchAllBilling,
  fetchAllClients,
  fetchAllOperations,
  fetchAllProjects,
  fetchAllTasks,
} from '../services/notionDataService';

const router = Router();

export interface CalendarEvent {
  id: string;
  sourceId: string;
  category: 'task_deadline' | 'project_deadline' | 'ticket_followup' | 'invoice_due' | 'client_renewal';
  title: string;
  date: string;
  status: string | null;
  clientIds: string[];
  projectIds: string[];
}

router.get('/', async (req, res, next) => {
  try {
    const [clientsRes, projectsRes, opsRes, billingRes] = await Promise.all([
      fetchAllClients(),
      fetchAllProjects(),
      fetchAllOperations(),
      fetchAllBilling(),
    ]);
    const tasksRes = await fetchAllTasks(projectsRes.items);

    const events: CalendarEvent[] = [];

    for (const t of tasksRes.items) {
      if (t.dueDate) {
        events.push({
          id: `task-${t.id}`,
          sourceId: t.id,
          category: 'task_deadline',
          title: t.name,
          date: t.dueDate,
          status: t.status,
          clientIds: t.clientIds,
          projectIds: t.projectIds,
        });
      }
    }

    for (const p of projectsRes.items) {
      if (p.endDate) {
        events.push({
          id: `project-${p.id}`,
          sourceId: p.id,
          category: 'project_deadline',
          title: p.name,
          date: p.endDate,
          status: p.status,
          clientIds: p.clientIds,
          projectIds: [p.id],
        });
      }
    }

    for (const o of opsRes.items) {
      if (req.auth.role === 'client' && o.updateType === 'Internal Note') continue;
      if (o.followUpDate) {
        events.push({
          id: `ops-${o.id}`,
          sourceId: o.id,
          category: 'ticket_followup',
          title: o.title,
          date: o.followUpDate,
          status: o.currentStatus,
          clientIds: o.clientIds,
          projectIds: o.projectIds,
        });
      }
    }

    if (req.auth.role !== 'client') {
      for (const b of billingRes.items) {
        if (b.dueDate) {
          events.push({
            id: `bill-due-${b.id}`,
            sourceId: b.id,
            category: 'invoice_due',
            title: `${b.invoiceNumber || b.name} Due`,
            date: b.dueDate,
            status: b.paymentStatus,
            clientIds: b.clientIds,
            projectIds: b.projectIds,
          });
        }
        if (b.nextRenewalDate) {
          events.push({
            id: `bill-renew-${b.id}`,
            sourceId: b.id,
            category: 'client_renewal',
            title: `${b.name} Renewal`,
            date: b.nextRenewalDate,
            status: b.paymentStatus,
            clientIds: b.clientIds,
            projectIds: b.projectIds,
          });
        }
      }
    }

    for (const c of clientsRes.items) {
      if (c.nextRenewalDate) {
        events.push({
          id: `client-renew-${c.id}`,
          sourceId: c.id,
          category: 'client_renewal',
          title: `${c.clientName} Renewal`,
          date: c.nextRenewalDate,
          status: c.processStatus,
          clientIds: [c.id],
          projectIds: [],
        });
      }
    }

    const filtered =
      req.auth.role === 'client'
        ? events.filter((e) => e.clientIds.includes(req.auth.clientId!))
        : events;

    filtered.sort((a, b) => a.date.localeCompare(b.date));
    res.json({ items: filtered });
  } catch (err) {
    next(err);
  }
});

export default router;
