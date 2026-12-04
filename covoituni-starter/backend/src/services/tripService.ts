import { BookingStatus, Prisma, Trip as PrismaTrip, TripStatus } from '../generated/prisma/client';
import { z } from 'zod';
import { prisma } from '../db';
import { HttpError } from '../errors';
import { AuthPayload } from '../middleware/auth';
import { Booking, Trip } from '../types';

export const ACTIVE_BOOKING: Booking['status'][] = ['PENDING', 'CONFIRMED'];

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
  .refine((data) => data.origin.toLowerCase() !== data.destination.toLowerCase(), {
    message: 'Origin and destination must differ',
    path: ['destination'],
  })
  .refine((data) => new Date(data.departureAt).getTime() > Date.now() + 3600_000, {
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

const toTrip = (trip: PrismaTrip): Trip => ({
  ...trip,
  departureAt: trip.departureAt.toISOString(),
  createdAt: trip.createdAt.toISOString(),
  carModel: trip.carModel ?? undefined,
  carColor: trip.carColor ?? undefined,
  plate: trip.plate ?? undefined,
  description: trip.description ?? undefined,
});

export const withAvailability = (trip: Trip, seatsConfirmed: number) => ({
  ...trip,
  seatsAvailable: trip.seatsTotal - seatsConfirmed,
});

export async function confirmedSeats(tripId: number): Promise<number> {
  const result = await prisma.booking.aggregate({
    where: { tripId, status: BookingStatus.CONFIRMED },
    _sum: { seats: true },
  });
  return result._sum.seats ?? 0;
}

export async function getTripOrThrow(id: number): Promise<Trip> {
  const trip = await prisma.trip.findUnique({ where: { id } });
  if (!trip) throw new HttpError(404, 'Trip not found');
  return toTrip(trip);
}

export function assertOwner(trip: Trip, auth: AuthPayload): void {
  if (trip.driverId !== auth.id && auth.role !== 'ADMIN') throw new HttpError(403, 'This is not your trip');
}

export async function searchTrips(q: z.infer<typeof tripQuerySchema>) {
  const date = q.date ? new Date(`${q.date}T00:00:00.000Z`) : undefined;
  const where: Prisma.TripWhereInput = {
    status: TripStatus.OPEN,
    departureAt: {
      gt: new Date(),
      ...(date ? { gte: date, lt: new Date(date.getTime() + 86_400_000) } : {}),
    },
    ...(q.origin ? { origin: { contains: q.origin, mode: 'insensitive' } } : {}),
    ...(q.destination ? { destination: { contains: q.destination, mode: 'insensitive' } } : {}),
    ...(q.maxPrice !== undefined ? { pricePerSeat: { lte: q.maxPrice } } : {}),
  };
  const trips = await prisma.trip.findMany({
    where,
    include: { bookings: { where: { status: BookingStatus.CONFIRMED }, select: { seats: true } } },
    orderBy: { departureAt: 'asc' },
  });
  const available = trips
    .map(({ bookings, ...trip }) =>
      withAvailability(toTrip(trip), bookings.reduce((total, booking) => total + booking.seats, 0)),
    )
    .filter((trip) => trip.seatsAvailable >= (q.minSeats ?? 1));
  const start = (q.page - 1) * q.pageSize;
  return {
    items: available.slice(start, start + q.pageSize),
    total: available.length,
    page: q.page,
    pageSize: q.pageSize,
  };
}

export async function myTrips(driverId: number) {
  const trips = await prisma.trip.findMany({
    where: { driverId },
    include: { bookings: { where: { status: BookingStatus.CONFIRMED }, select: { seats: true } } },
    orderBy: { departureAt: 'desc' },
  });
  return trips.map(({ bookings, ...trip }) =>
    withAvailability(toTrip(trip), bookings.reduce((total, booking) => total + booking.seats, 0)),
  );
}

export async function createTrip(driverId: number, input: TripInput): Promise<Trip> {
  const { departureAt, ...fields } = input;
  const trip = await prisma.trip.create({
    data: { ...fields, departureAt: new Date(departureAt), driverId },
  });
  return toTrip(trip);
}

export async function updateTrip(id: number, auth: AuthPayload, input: TripInput): Promise<Trip> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Trip" WHERE "id" = ${id} FOR UPDATE`;
    const trip = await tx.trip.findUnique({ where: { id } });
    if (!trip) throw new HttpError(404, 'Trip not found');
    const current = toTrip(trip);
    assertOwner(current, auth);
    if (current.status === 'CANCELLED') throw new HttpError(409, 'A cancelled trip cannot be edited');
    const confirmed = await tx.booking.aggregate({
      where: { tripId: id, status: BookingStatus.CONFIRMED },
      _sum: { seats: true },
    });
    if (input.seatsTotal < (confirmed._sum.seats ?? 0)) {
      throw new HttpError(409, 'Seats cannot be lower than confirmed seats');
    }
    const { departureAt, ...fields } = input;
    return toTrip(
      await tx.trip.update({
        where: { id },
        data: { ...fields, departureAt: new Date(departureAt) },
      }),
    );
  });
}

export async function cancelTrip(id: number, auth: AuthPayload): Promise<Trip> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Trip" WHERE "id" = ${id} FOR UPDATE`;
    const trip = await tx.trip.findUnique({ where: { id } });
    if (!trip) throw new HttpError(404, 'Trip not found');
    assertOwner(toTrip(trip), auth);
    await tx.booking.updateMany({
      where: { tripId: id, status: { in: ACTIVE_BOOKING as BookingStatus[] } },
      data: { status: BookingStatus.CANCELLED },
    });
    return toTrip(await tx.trip.update({ where: { id }, data: { status: TripStatus.CANCELLED } }));
  });
}

export async function deleteTrip(id: number, auth: AuthPayload): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Trip" WHERE "id" = ${id} FOR UPDATE`;
    const trip = await tx.trip.findUnique({ where: { id } });
    if (!trip) throw new HttpError(404, 'Trip not found');
    assertOwner(toTrip(trip), auth);
    const confirmed = await tx.booking.aggregate({
      where: { tripId: id, status: BookingStatus.CONFIRMED },
      _sum: { seats: true },
    });
    if ((confirmed._sum.seats ?? 0) > 0) {
      throw new HttpError(409, 'Trip has confirmed bookings: cancel it instead');
    }
    await tx.trip.delete({ where: { id } });
  });
}
