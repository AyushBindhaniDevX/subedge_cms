import type { NextFunction, Request, Response } from 'express';
import { verifySessionToken } from '../services/authToken';
import type { AuthContext } from '../types/domain';

declare global {
  namespace Express {
    interface Request {
      auth: AuthContext & { name?: string; email?: string };
    }
  }
}

/**
 * Verifies the signed Bearer session token and attaches the verified
 * role & clientId boundary to req.auth.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.header('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';

  if (!token) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Authentication required. Please sign in to SubEdge CMS.',
    });
    return;
  }

  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Session expired or invalid. Please sign in again.',
    });
    return;
  }

  if (payload.role === 'client' && !payload.clientId) {
    res.status(403).json({
      error: 'Forbidden',
      message: 'Client session missing verified client boundary.',
    });
    return;
  }

  req.auth = {
    role: payload.role,
    userId: payload.sub,
    clientId: payload.clientId,
    name: payload.name,
    email: payload.email,
  };
  next();
}

export function requireStaffRole(req: Request, res: Response, next: NextFunction) {
  if (!req.auth || req.auth.role === 'client') {
    res.status(403).json({
      error: 'Forbidden',
      message: 'This operation is restricted to company staff.',
    });
    return;
  }
  next();
}
