import { z } from 'zod';
import { db, nextId } from '../db';
import { HttpError } from '../errors';
import { AuthPayload } from '../middleware/auth';
import { Booking, Trip } from '../types';

export const ACTIVE_BOOKING: Booking['status'][] = ['PENDING', 'CONFIRMED'];

// ---- Validation (zod). The same rules exist in the Angular form validators. ----
export const tripInputSchema = z
  .object({
    origin: z.string().trim().min(2).max(100),
    destination: z.string().trim().min(2).max(100),
    departureAt: z.string().datetime(),
    seatsTotal: z.number().int().min(1).max(8),
    pricePerSeat: z.number().min(0).max(1000),
    carModel: z.string().trim().max(50).optional(),
    carColor: z.string().trim().max(30).optional(),
    plate: z.string().trim().max(20).optional(),
    description: z.string().trim().max(500).optional(),
  })
  .refine((d) => d.origin.toLowerCase() !== d.destination.toLowerCase(), {
    message: 'Origin and destination must differ',
    path: ['destination'],
  })
  .refine((d) => new Date(d.departureAt).getTime() > Date.now() + 3600_000, {
    message: 'Departure must be at least 1 hour from now',
    path: ['departureAt'],
  });
export type TripInput = z.infer<typeof tripInputSchema>;

export const tripQuerySchema = z.object({
  origin: z.string().optional(),
  destination: z.string().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  minSeats: z.coerce.number().int().min(1).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

// ---- Derived data (never stored) ----
export const confirmedSeats = (tripId: number): number =>
  db.bookings
    .filter((b) => b.tripId === tripId && b.status === 'CONFIRMED')
    .reduce((sum, b) => sum + b.seats, 0);

export const seatsAvailable = (trip: Trip): number => trip.seatsTotal - confirmedSeats(trip.id);

export const withAvailability = (trip: Trip) => ({ ...trip, seatsAvailable: seatsAvailable(trip) });

// ---- Helpers ----
export function getTripOrThrow(id: number): Trip {
  const trip = db.trips.find((t) => t.id === id);
  if (!trip) throw new HttpError(404, 'Trip not found');
  return trip;
}

export function assertOwner(trip: Trip, auth: AuthPayload): void {
  if (trip.driverId !== auth.id && auth.role !== 'ADMIN') throw new HttpError(403, 'This is not your trip');
}

// ---- Use cases ----
export function searchTrips(q: z.infer<typeof tripQuerySchema>) {
  const now = Date.now();
  const contains = (value: string, part?: string) => !part || value.toLowerCase().includes(part.toLowerCase());
  const filtered = db.trips
    .filter((t) => t.status === 'OPEN' && new Date(t.departureAt).getTime() > now)
    .filter((t) => contains(t.origin, q.origin) && contains(t.destination, q.destination))
    .filter((t) => !q.date || t.departureAt.slice(0, 10) === q.date)
    .filter((t) => q.maxPrice === undefined || t.pricePerSeat <= q.maxPrice)
    .map(withAvailability)
    .filter((t) => t.seatsAvailable >= (q.minSeats ?? 1))
    .sort((a, b) => a.departureAt.localeCompare(b.departureAt));
  const start = (q.page - 1) * q.pageSize;
  return { items: filtered.slice(start, start + q.pageSize), total: filtered.length, page: q.page, pageSize: q.pageSize };
}

export const myTrips = (driverId: number) =>
  db.trips
    .filter((t) => t.driverId === driverId)
    .map(withAvailability)
    .sort((a, b) => b.departureAt.localeCompare(a.departureAt));

export function createTrip(driverId: number, input: TripInput): Trip {
  const trip: Trip = { id: nextId('trips'), driverId, status: 'OPEN', createdAt: new Date().toISOString(), ...input };
  db.trips.push(trip);
  return trip;
}

export function updateTrip(id: number, auth: AuthPayload, input: TripInput): Trip {
  const trip = getTripOrThrow(id);
  assertOwner(trip, auth);
  if (trip.status === 'CANCELLED') throw new HttpError(409, 'A cancelled trip cannot be edited');
  if (input.seatsTotal < confirmedSeats(id)) throw new HttpError(409, 'Seats cannot be lower than confirmed seats');
  Object.assign(trip, input);
  return trip;
}

export function cancelTrip(id: number, auth: AuthPayload): Trip {
  const trip = getTripOrThrow(id);
  assertOwner(trip, auth);
  trip.status = 'CANCELLED';
  db.bookings
    .filter((b) => b.tripId === id && ACTIVE_BOOKING.includes(b.status))
    .forEach((b) => (b.status = 'CANCELLED'));
  return trip;
}

export function deleteTrip(id: number, auth: AuthPayload): void {
  const trip = getTripOrThrow(id);
  assertOwner(trip, auth);
  if (confirmedSeats(id) > 0) throw new HttpError(409, 'Trip has confirmed bookings: cancel it instead');
  db.trips = db.trips.filter((t) => t.id !== id);
  db.bookings = db.bookings.filter((b) => b.tripId !== id);
}
