import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { requireAuth } from './middleware/auth';
import { errorHandler } from './middleware/errorHandler';
import authRouter from './routes/auth';
import billingRouter from './routes/billing';
import calendarRouter from './routes/calendar';
import clientsRouter from './routes/clients';
import dashboardRouter from './routes/dashboard';
import healthRouter from './routes/health';
import operationsRouter from './routes/operations';
import projectsRouter from './routes/projects';
import schemasRouter from './routes/schemas';
import tasksRouter from './routes/tasks';

const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);

app.use('/api/schemas', requireAuth, schemasRouter);
app.use('/api/clients', requireAuth, clientsRouter);
app.use('/api/projects', requireAuth, projectsRouter);
app.use('/api/tasks', requireAuth, tasksRouter);
app.use('/api/operations', requireAuth, operationsRouter);
app.use('/api/billing', requireAuth, billingRouter);
app.use('/api/dashboard', requireAuth, dashboardRouter);
app.use('/api/calendar', requireAuth, calendarRouter);

app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`SubEdge CMS API listening on http://localhost:${env.port}`);
});
