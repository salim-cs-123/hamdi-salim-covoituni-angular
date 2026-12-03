import { z } from 'zod';
import { db, nextId } from '../db';
import { HttpError } from '../errors';
import { AuthPayload } from '../middleware/auth';
import { Booking } from '../types';
import { ACTIVE_BOOKING, getTripOrThrow, seatsAvailable } from './tripService';

export const bookingInputSchema = z.object({
  tripId: z.number().int().positive(),
  seats: z.number().int().min(1).max(8),
});

export const bookingStatusSchema = z.object({
  status: z.enum(['CONFIRMED', 'REJECTED', 'CANCELLED']),
});

export const withTrip = (b: Booking) => {
  const t = getTripOrThrow(b.tripId);
  return {
    ...b,
    trip: { origin: t.origin, destination: t.destination, departureAt: t.departureAt, pricePerSeat: t.pricePerSeat, status: t.status },
  };
};

export const myBookings = (passengerId: number) =>
  db.bookings
    .filter((b) => b.passengerId === passengerId)
    .map(withTrip)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export const bookingsOfTrip = (tripId: number) => db.bookings.filter((b) => b.tripId === tripId);

// TODO (Prisma): run the checks + insert inside prisma.$transaction(..., { isolationLevel: 'Serializable' })
// so two simultaneous requests cannot overbook the same trip.
export function requestSeats(passengerId: number, input: z.infer<typeof bookingInputSchema>): Booking {
  const trip = getTripOrThrow(input.tripId);
  if (trip.status !== 'OPEN') throw new HttpError(409, 'This trip is cancelled');
  if (new Date(trip.departureAt).getTime() <= Date.now()) throw new HttpError(409, 'This trip has already departed');
  if (trip.driverId === passengerId) throw new HttpError(409, 'You cannot book your own trip');
  const duplicate = db.bookings.some(
    (b) => b.tripId === trip.id && b.passengerId === passengerId && ACTIVE_BOOKING.includes(b.status),
  );
  if (duplicate) throw new HttpError(409, 'You already have an active booking on this trip');
  if (input.seats > seatsAvailable(trip)) throw new HttpError(409, 'Not enough seats available');

  const booking: Booking = {
    id: nextId('bookings'),
    tripId: trip.id,
    passengerId,
    seats: input.seats,
    status: 'PENDING',
    createdAt: new Date().toISOString(),
  };
  db.bookings.push(booking);
  return booking;
}

export function getBookingOrThrow(id: number): Booking {
  const booking = db.bookings.find((b) => b.id === id);
  if (!booking) throw new HttpError(404, 'Booking not found');
  return booking;
}

// State machine:
//   PENDING   -> CONFIRMED | REJECTED   (driver)
//   PENDING / CONFIRMED -> CANCELLED    (passenger, before departure)
export function changeStatus(id: number, auth: AuthPayload, status: 'CONFIRMED' | 'REJECTED' | 'CANCELLED'): Booking {
  const booking = getBookingOrThrow(id);
  const trip = getTripOrThrow(booking.tripId);
  const isAdmin = auth.role === 'ADMIN';

  if (status === 'CONFIRMED' || status === 'REJECTED') {
    if (trip.driverId !== auth.id && !isAdmin) throw new HttpError(403, 'Only the driver can answer a request');
    if (booking.status !== 'PENDING') throw new HttpError(409, 'Only pending requests can be answered');
    if (status === 'CONFIRMED' && booking.seats > seatsAvailable(trip)) {
      throw new HttpError(409, 'Not enough seats left to confirm this request');
    }
  } else {
    if (booking.passengerId !== auth.id && !isAdmin) throw new HttpError(403, 'Only the passenger can cancel');
    if (!ACTIVE_BOOKING.includes(booking.status)) throw new HttpError(409, 'This booking is already closed');
    if (new Date(trip.departureAt).getTime() <= Date.now()) throw new HttpError(409, 'The trip has already departed');
  }
  booking.status = status;
  return booking;
}

export function deleteBooking(id: number, auth: AuthPayload): void {
  const booking = getBookingOrThrow(id);
  if (booking.passengerId !== auth.id && auth.role !== 'ADMIN') throw new HttpError(403, 'Forbidden');
  if (booking.status === 'CONFIRMED' || booking.status === 'PENDING') {
    throw new HttpError(409, 'Cancel the booking before deleting it');
  }
  db.bookings = db.bookings.filter((b) => b.id !== id);
}
