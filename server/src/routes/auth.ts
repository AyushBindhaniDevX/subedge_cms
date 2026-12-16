import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env';
import { requireAuth, requireStaffRole } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { signSessionToken, verifySessionToken } from '../services/authToken';
import { fetchAllClients, fetchWorkspaceUsers } from '../services/notionDataService';

const router = Router();

const staffLoginSchema = z.object({
  email: z.string().email('Enter a valid work email').optional(),
  passcode: z.string().min(1, 'Access code is required'),
  role: z.enum(['admin', 'hr_ops', 'staff']).optional(),
});

const clientLoginSchema = z.object({
  email: z.string().email('Enter your registered email').optional(),
  passcode: z.string().optional(),
  portalToken: z.string().optional(),
});

const inviteSchema = z.object({
  clientId: z.string().min(1),
  clientName: z.string().min(1),
  email: z.string().optional().nullable(),
});

router.post('/staff-login', async (req, res, next) => {
  try {
    const body = staffLoginSchema.parse(req.body);
    if (body.passcode !== env.staffPasscode) {
      throw new AppError('Invalid access code.', 401, 'INVALID_CREDENTIALS');
    }

    const email = body.email || 'staff@subedge.com';
    let name = body.email ? body.email.split('@')[0] : 'Subedge Team';
    let userId = `staff-${email.toLowerCase()}`;
    if (body.email) {
      try {
        const users = await fetchWorkspaceUsers();
        const matched = users.find((u) => u.email?.toLowerCase() === body.email!.toLowerCase());
        if (matched) {
          name = matched.name;
          userId = matched.id;
        }
      } catch {
        // Fallback to default display name
      }
    }

    const role = body.role || 'admin';
    const token = signSessionToken({
      sub: userId,
      role,
      name,
      email,
    });

    res.json({
      token,
      user: {
        id: userId,
        name,
        email,
        role,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/client-login', async (req, res, next) => {
  try {
    const body = clientLoginSchema.parse(req.body);

    if (body.portalToken) {
      const verified = verifySessionToken(body.portalToken);
      if (!verified || verified.role !== 'client' || !verified.clientId) {
        throw new AppError('Client portal invite link is invalid or expired.', 401, 'INVALID_TOKEN');
      }
      const sessionToken = signSessionToken({
        sub: verified.sub,
        role: 'client',
        name: verified.name,
        email: verified.email,
        clientId: verified.clientId,
        clientName: verified.clientName,
      });
      res.json({
        token: sessionToken,
        user: {
          id: verified.sub,
          name: verified.name,
          email: verified.email,
          role: 'client',
          clientId: verified.clientId,
          clientName: verified.clientName,
        },
      });
      return;
    }

    if (!body.email || !body.passcode) {
      throw new AppError('Please provide your email and portal passcode, or use your invite link.', 400, 'BAD_REQUEST');
    }

    if (body.passcode !== env.clientDefaultPasscode) {
      throw new AppError('Invalid client portal passcode.', 401, 'INVALID_CREDENTIALS');
    }

    const clientsRes = await fetchAllClients();
    if (!clientsRes.accessible) {
      throw new AppError(
        'Client directory is currently unavailable. Please ask your account manager for a direct portal invite link.',
        503,
        'DIRECTORY_UNAVAILABLE',
      );
    }

    const matched = clientsRes.items.find(
      (c) => c.email && c.email.toLowerCase() === body.email!.trim().toLowerCase(),
    );

    if (!matched) {
      throw new AppError('No active client account matches that email address.', 401, 'CLIENT_NOT_FOUND');
    }

    const token = signSessionToken({
      sub: matched.id,
      role: 'client',
      name: matched.contactPerson || matched.clientName,
      email: matched.email || body.email,
      clientId: matched.id,
      clientName: matched.clientName,
    });

    res.json({
      token,
      user: {
        id: matched.id,
        name: matched.contactPerson || matched.clientName,
        email: matched.email || body.email,
        role: 'client',
        clientId: matched.id,
        clientName: matched.clientName,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/client-invite', requireAuth, requireStaffRole, async (req, res, next) => {
  try {
    const body = inviteSchema.parse(req.body);
    const portalToken = signSessionToken(
      {
        sub: body.clientId,
        role: 'client',
        name: body.clientName,
        email: body.email || `${body.clientId}@client.subedge.local`,
        clientId: body.clientId,
        clientName: body.clientName,
      },
      24 * 30, // 30-day invite token
    );
    res.json({ portalToken });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({
    user: {
      id: req.auth.userId,
      name: req.auth.name,
      email: req.auth.email,
      role: req.auth.role,
      clientId: req.auth.clientId,
    },
  });
});

export default router;
