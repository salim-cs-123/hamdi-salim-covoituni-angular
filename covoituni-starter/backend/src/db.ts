// In-memory "database" used until PostgreSQL + Prisma are set up.
// Services only touch `db`, so replacing it later affects the services, not the routes.
import bcrypt from 'bcryptjs';
import { Booking, Trip, User } from './types';

export const db = {
  users: [] as User[],
  trips: [] as Trip[],
  bookings: [] as Booking[],
  seq: { users: 1, trips: 1, bookings: 1 },
};

export const nextId = (table: keyof typeof db.seq): number => db.seq[table]++;

// Demo data. Passwords are for demonstration only (list them in the README as demo accounts).
export function seed(): void {
  if (db.users.length > 0) return;
  const now = new Date().toISOString();
  const mkUser = (firstName: string, lastName: string, email: string, password: string, role: User['role']): User => ({
    id: nextId('users'),
    firstName,
    lastName,
    email,
    passwordHash: bcrypt.hashSync(password, 10),
    phone: '20123456',
    university: 'Université de Tunis',
    role,
    isActive: true,
    createdAt: now,
  });
  const admin = mkUser('Admin', 'CovoitUni', 'admin@covoituni.tn', 'Admin123!', 'ADMIN');
  const samir = mkUser('Samir', 'Ben Ali', 'samir@covoituni.tn', 'Passw0rd!', 'USER');
  const yasmine = mkUser('Yasmine', 'Trabelsi', 'yasmine@covoituni.tn', 'Passw0rd!', 'USER');
  db.users.push(admin, samir, yasmine);

  const inHours = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();
  db.trips.push(
    {
      id: nextId('trips'), driverId: samir.id, origin: 'La Marsa', destination: 'Campus',
      departureAt: inHours(24), seatsTotal: 4, pricePerSeat: 3.5,
      carModel: 'Peugeot 208', carColor: 'Blanc', status: 'OPEN', createdAt: now,
    },
    {
      id: nextId('trips'), driverId: yasmine.id, origin: 'Ariana', destination: 'Campus',
      departureAt: inHours(48), seatsTotal: 3, pricePerSeat: 2,
      carModel: 'Renault Clio', carColor: 'Gris', status: 'OPEN', createdAt: now,
    },
  );
}
