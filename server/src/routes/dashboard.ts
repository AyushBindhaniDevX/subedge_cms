import { Router } from 'express';
import {
  fetchAllBilling,
  fetchAllClients,
  fetchAllOperations,
  fetchAllProjects,
  fetchAllTasks,
} from '../services/notionDataService';

const router = Router();

router.get('/summary', async (req, res, next) => {
  try {
    const [clientsRes, projectsRes, opsRes, billingRes] = await Promise.all([
      fetchAllClients(),
      fetchAllProjects(),
      fetchAllOperations(),
      fetchAllBilling(),
    ]);
    const tasksRes = await fetchAllTasks(projectsRes.items);

    let clients = clientsRes.items;
    let projects = projectsRes.items;
    let tasks = tasksRes.items;
    let operations = opsRes.items;
    let billing = billingRes.items;

    if (req.auth.role === 'client') {
      const cid = req.auth.clientId!;
      clients = clients.filter((c) => c.id === cid);
      projects = projects.filter((p) => p.clientIds.includes(cid));
      tasks = tasks.filter((t) => t.clientIds.includes(cid));
      operations = operations.filter((o) => o.clientIds.includes(cid) && o.updateType !== 'Internal Note');
      billing = billing.filter((b) => b.clientIds.includes(cid));
    }

    const today = new Date().toISOString().slice(0, 10);
    const next30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    const activeProjects = projects.filter((p) => p.status !== 'Completed').length;
    const openTasks = tasks.filter((t) => !t.complete && t.status !== 'Completed').length;
    const overdueTasks = tasks.filter((t) => !t.complete && t.status !== 'Completed' && t.dueDate && t.dueDate < today);

    const openTickets = operations.filter(
      (o) =>
        o.updateType === 'Issue / Support Ticket' &&
        o.currentStatus !== 'Resolved' &&
        o.currentStatus !== 'Closed',
    );

    const pendingPayments = billing.filter(
      (b) => b.paymentStatus === 'Pending' || b.paymentStatus === 'Partially Paid' || b.paymentStatus === 'Overdue',
    );
    const pendingPaymentsTotal = pendingPayments.reduce((sum, b) => sum + (b.amount || 0), 0);

    const upcomingRenewals = [
      ...clients
        .filter((c) => c.nextRenewalDate && c.nextRenewalDate >= today && c.nextRenewalDate <= next30Days)
        .map((c) => ({
          id: c.id,
          source: 'client' as const,
          title: c.clientName,
          date: c.nextRenewalDate!,
          amount: c.amount,
        })),
      ...billing
        .filter((b) => b.nextRenewalDate && b.nextRenewalDate >= today && b.nextRenewalDate <= next30Days)
        .map((b) => ({
          id: b.id,
          source: 'billing' as const,
          title: b.name,
          date: b.nextRenewalDate!,
          amount: b.amount,
        })),
    ].sort((a, b) => a.date.localeCompare(b.date));

    // Charts
    const tasksByStatusMap = new Map<string, number>();
    for (const t of tasks) {
      const key = t.status || 'Unassigned';
      tasksByStatusMap.set(key, (tasksByStatusMap.get(key) || 0) + 1);
    }

    const ticketsByPriorityMap = new Map<string, number>();
    for (const o of operations.filter((item) => item.updateType === 'Issue / Support Ticket')) {
      const key = o.priority || 'Unspecified';
      ticketsByPriorityMap.set(key, (ticketsByPriorityMap.get(key) || 0) + 1);
    }

    const monthlyRevenueMap = new Map<string, number>();
    for (const b of billing) {
      const dateStr = b.invoiceDate || b.dueDate;
      if (!dateStr || typeof b.amount !== 'number') continue;
      const month = dateStr.slice(0, 7);
      monthlyRevenueMap.set(month, (monthlyRevenueMap.get(month) || 0) + b.amount);
    }
    const monthlyRevenue = Array.from(monthlyRevenueMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, revenue]) => ({ month, revenue }));

    const clientNameMap = new Map(clients.map((c) => [c.id, c.clientName]));
    const projectsPerClientMap = new Map<string, number>();
    for (const p of projects) {
      if (p.clientIds.length === 0) {
        projectsPerClientMap.set('Unassigned', (projectsPerClientMap.get('Unassigned') || 0) + 1);
      } else {
        for (const cid of p.clientIds) {
          const name = clientNameMap.get(cid) || 'Client';
          projectsPerClientMap.set(name, (projectsPerClientMap.get(name) || 0) + 1);
        }
      }
    }

    const upcomingDeadlines = [
      ...projects
        .filter((p) => p.endDate && p.endDate >= today && p.status !== 'Completed')
        .map((p) => ({ id: p.id, type: 'project' as const, title: p.name, date: p.endDate!, status: p.status })),
      ...tasks
        .filter((t) => !t.complete && t.dueDate && t.dueDate >= today)
        .map((t) => ({ id: t.id, type: 'task' as const, title: t.name, date: t.dueDate!, status: t.status })),
    ]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 8);

    res.json({
      kpis: {
        totalClients: clients.length,
        activeProjects,
        openTasks,
        openSupportTickets: openTickets.length,
        overdueTasks: overdueTasks.length,
        pendingPaymentsCount: pendingPayments.length,
        pendingPaymentsAmount: pendingPaymentsTotal,
        upcomingRenewals: upcomingRenewals.length,
      },
      charts: {
        tasksByStatus: Array.from(tasksByStatusMap.entries()).map(([status, count]) => ({ status, count })),
        ticketsByPriority: Array.from(ticketsByPriorityMap.entries()).map(([priority, count]) => ({ priority, count })),
        monthlyRevenue,
        clientProjectDistribution: Array.from(projectsPerClientMap.entries()).map(([client, count]) => ({
          client,
          count,
        })),
      },
      lists: {
        upcomingDeadlines,
        overdueTasks: overdueTasks.slice(0, 8),
        openTickets: openTickets.slice(0, 8),
        recentUpdates: operations.slice(0, 8),
        billingReminders: pendingPayments.slice(0, 8),
        upcomingRenewals: upcomingRenewals.slice(0, 8),
      },
      warnings: {
        clients: clientsRes.error,
        projects: projectsRes.error,
        tasks: tasksRes.error,
        operations: opsRes.error,
        billing: billingRes.error,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/activity', async (req, res, next) => {
  try {
    const opsRes = await fetchAllOperations();
    let items = opsRes.items;
    if (req.auth.role === 'client') {
      items = items.filter((o) => o.clientIds.includes(req.auth.clientId!) && o.updateType !== 'Internal Note');
    }
    res.json({ items: items.slice(0, 20) });
  } catch (err) {
    next(err);
  }
});

export default router;
