import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { db, nextId } from '../db';
import { HttpError, asyncHandler } from '../errors';
import { JWT_SECRET, authenticate } from '../middleware/auth';
import { User } from '../types';

const router = Router();

const registerSchema = z.object({
  firstName: z.string().trim().min(2).max(50),
  lastName: z.string().trim().min(2).max(50),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(100),
  phone: z.string().regex(/^\d{8}$/, 'Phone must be 8 digits'),
  university: z.string().trim().max(100).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

const publicUser = ({ passwordHash: _hash, ...rest }: User) => rest;
const sign = (u: User) => jwt.sign({ id: u.id, role: u.role }, JWT_SECRET, { expiresIn: '2h' });

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Create an account
 *     description: Creates a USER account and returns a JWT so the client is logged in immediately.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/RegisterInput' }
 *     responses:
 *       201:
 *         description: Account created
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/AuthResponse' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       409: { $ref: '#/components/responses/Conflict' }
 */
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const data = registerSchema.parse(req.body);
    if (db.users.some((u) => u.email === data.email)) throw new HttpError(409, 'Email already registered');
    const user: User = {
      id: nextId('users'),
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      passwordHash: await bcrypt.hash(data.password, 10),
      phone: data.phone,
      university: data.university,
      role: 'USER',
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    res.status(201).json({ token: sign(user), user: publicUser(user) });
  }),
);

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Log in
 *     description: Checks the credentials and returns a JWT (valid 2 hours).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/LoginInput' }
 *     responses:
 *       200:
 *         description: Logged in
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/AuthResponse' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = loginSchema.parse(req.body);
    const user = db.users.find((u) => u.email === email);
    if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new HttpError(401, 'Invalid credentials');
    }
    res.json({ token: sign(user), user: publicUser(user) });
  }),
);

/**
 * @openapi
 * /api/auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Current user
 *     description: Returns the profile of the authenticated user.
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Current user
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/User' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.get('/me', authenticate, (req, res) => {
  const user = db.users.find((u) => u.id === req.auth!.id)!;
  res.json(publicUser(user));
});

export default router;
