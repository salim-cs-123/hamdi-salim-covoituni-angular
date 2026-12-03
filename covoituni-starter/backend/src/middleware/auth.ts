import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../db';
import { HttpError } from '../errors';
import { Role } from '../types';

export const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-only-secret-change-me';

export interface AuthPayload {
  id: number;
  role: Role;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthPayload;
    }
  }
}

// Reads "Authorization: Bearer <jwt>", checks it, and sets req.auth.
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw new HttpError(401, 'Missing or invalid token');
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET) as { id: number };
    const user = db.users.find((u) => u.id === payload.id);
    if (!user || !user.isActive) throw new Error('inactive');
    req.auth = { id: user.id, role: user.role }; // role is read from the "database", not trusted from the token
    next();
  } catch {
    throw new HttpError(401, 'Missing or invalid token');
  }
}

export const requireRole =
  (role: Role) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (req.auth?.role !== role) throw new HttpError(403, 'Forbidden');
    next();
  };
