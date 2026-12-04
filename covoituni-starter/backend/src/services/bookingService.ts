import { BookingStatus as PrismaBookingStatus, Prisma } from '../generated/prisma/client';
import { z } from 'zod';
import { prisma } from '../db';
import { HttpError } from '../errors';
import { AuthPayload } from '../middleware/auth';
import { Booking } from '../types';
import { ACTIVE_BOOKING } from './tripService';

export const bookingInputSchema = z.object({
  tripId: z.number().int().positive(),
  seats: z.number().int().min(1).max(8),
});

export const bookingStatusSchema = z.object({
  status: z.enum(['CONFIRMED', 'REJECTED', 'CANCELLED']),
});

const toBooking = (booking: {
  id: number;
  tripId: number;
  passengerId: number;
  seats: number;
  status: PrismaBookingStatus;
  createdAt: Date;
}): Booking => ({ ...booking, createdAt: booking.createdAt.toISOString() });

export async function myBookings(passengerId: number) {
  const bookings = await prisma.booking.findMany({
    where: { passengerId },
    include: {
      trip: {
        select: {
          origin: true,
          destination: true,
          departureAt: true,
          pricePerSeat: true,
          status: true,
          driver: { select: { firstName: true, lastName: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
  return bookings.map(({ trip, ...booking }) => ({
    ...toBooking(booking),
    trip: { ...trip, departureAt: trip.departureAt.toISOString() },
  }));
}

export async function bookingsOfTrip(tripId: number) {
  const bookings = await prisma.booking.findMany({
    where: { tripId },
    include: {
      passenger: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  return bookings.map(({ passenger, ...booking }) => ({ ...toBooking(booking), passenger }));
}

export async function requestSeats(
  passengerId: number,
  input: z.infer<typeof bookingInputSchema>,
): Promise<Booking> {
  try {
    return await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Trip" WHERE "id" = ${input.tripId} FOR UPDATE`;
      const trip = await tx.trip.findUnique({ where: { id: input.tripId } });
      if (!trip) throw new HttpError(404, 'Trip not found');
      if (trip.status !== 'OPEN') throw new HttpError(409, 'This trip is cancelled');
      if (trip.departureAt.getTime() <= Date.now()) throw new HttpError(409, 'This trip has already departed');
      if (trip.driverId === passengerId) throw new HttpError(409, 'You cannot book your own trip');

      const duplicate = await tx.booking.findFirst({
        where: {
          tripId: trip.id,
          passengerId,
          status: { in: ACTIVE_BOOKING as PrismaBookingStatus[] },
        },
        select: { id: true },
      });
      if (duplicate) throw new HttpError(409, 'You already have an active booking on this trip');

      const confirmed = await tx.booking.aggregate({
        where: { tripId: trip.id, status: PrismaBookingStatus.CONFIRMED },
        _sum: { seats: true },
      });
      if (input.seats > trip.seatsTotal - (confirmed._sum.seats ?? 0)) {
        throw new HttpError(409, 'Not enough seats available');
      }

      return toBooking(await tx.booking.create({ data: { ...input, passengerId } }));
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new HttpError(409, 'You already have an active booking on this trip');
    }
    throw error;
  }
}

export async function getBookingOrThrow(id: number): Promise<Booking> {
  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) throw new HttpError(404, 'Booking not found');
  return toBooking(booking);
}

export async function changeStatus(
  id: number,
  auth: AuthPayload,
  status: 'CONFIRMED' | 'REJECTED' | 'CANCELLED',
): Promise<Booking> {
  return prisma.$transaction(async (tx) => {
    const initial = await tx.booking.findUnique({ where: { id } });
    if (!initial) throw new HttpError(404, 'Booking not found');
    await tx.$queryRaw`SELECT "id" FROM "Trip" WHERE "id" = ${initial.tripId} FOR UPDATE`;
    const booking = await tx.booking.findUnique({ where: { id } });
    const trip = await tx.trip.findUnique({ where: { id: initial.tripId } });
    if (!booking) throw new HttpError(404, 'Booking not found');
    if (!trip) throw new HttpError(404, 'Trip not found');
    const isAdmin = auth.role === 'ADMIN';

    if (status === 'CONFIRMED' || status === 'REJECTED') {
      if (trip.driverId !== auth.id && !isAdmin) throw new HttpError(403, 'Only the driver can answer a request');
      if (booking.status !== PrismaBookingStatus.PENDING) throw new HttpError(409, 'Only pending requests can be answered');
      if (trip.status !== 'OPEN') throw new HttpError(409, 'This trip is cancelled');
      if (status === 'CONFIRMED') {
        const confirmed = await tx.booking.aggregate({
          where: { tripId: trip.id, status: PrismaBookingStatus.CONFIRMED },
          _sum: { seats: true },
        });
        if (booking.seats > trip.seatsTotal - (confirmed._sum.seats ?? 0)) {
          throw new HttpError(409, 'Not enough seats left to confirm this request');
        }
      }
    } else {
      if (booking.passengerId !== auth.id && !isAdmin) throw new HttpError(403, 'Only the passenger can cancel');
      if (!ACTIVE_BOOKING.includes(booking.status)) throw new HttpError(409, 'This booking is already closed');
      if (trip.departureAt.getTime() <= Date.now()) throw new HttpError(409, 'The trip has already departed');
    }

    return toBooking(await tx.booking.update({ where: { id }, data: { status } }));
  });
}

export async function deleteBooking(id: number, auth: AuthPayload): Promise<void> {
  const booking = await getBookingOrThrow(id);
  if (booking.passengerId !== auth.id && auth.role !== 'ADMIN') throw new HttpError(403, 'Forbidden');
  if (ACTIVE_BOOKING.includes(booking.status)) {
    throw new HttpError(409, 'Cancel the booking before deleting it');
  }
  await prisma.booking.delete({ where: { id } });
}
