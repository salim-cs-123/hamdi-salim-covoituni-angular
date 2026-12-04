import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../db';
import { asyncHandler, HttpError } from '../errors';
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
export const authenticate = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw new HttpError(401, 'Missing or invalid token');
  let userId: number;
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET);
    if (typeof payload === 'string' || typeof payload.id !== 'number') throw new Error('Invalid JWT payload');
    userId = payload.id;
  } catch {
    throw new HttpError(401, 'Missing or invalid token');
  }
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.isActive) throw new HttpError(401, 'Missing or invalid token');
  req.auth = { id: user.id, role: user.role };
  next();
});

export const requireRole =
  (role: Role) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (req.auth?.role !== role) throw new HttpError(403, 'Forbidden');
    next();
  };
