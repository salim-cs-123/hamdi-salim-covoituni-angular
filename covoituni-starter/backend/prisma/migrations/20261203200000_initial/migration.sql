CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');
CREATE TYPE "TripStatus" AS ENUM ('OPEN', 'CANCELLED');
CREATE TYPE "BookingStatus" AS ENUM ('PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED');

CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "firstName" VARCHAR(50) NOT NULL,
    "lastName" VARCHAR(50) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "phone" VARCHAR(8) NOT NULL,
    "university" VARCHAR(100),
    "role" "Role" NOT NULL DEFAULT 'USER',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Trip" (
    "id" SERIAL NOT NULL,
    "driverId" INTEGER NOT NULL,
    "origin" VARCHAR(100) NOT NULL,
    "destination" VARCHAR(100) NOT NULL,
    "departureAt" TIMESTAMP(3) NOT NULL,
    "seatsTotal" INTEGER NOT NULL,
    "pricePerSeat" DOUBLE PRECISION NOT NULL,
    "carModel" VARCHAR(50),
    "carColor" VARCHAR(30),
    "plate" VARCHAR(20),
    "description" VARCHAR(500),
    "status" "TripStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Trip_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Trip_seatsTotal_check" CHECK ("seatsTotal" BETWEEN 1 AND 8),
    CONSTRAINT "Trip_pricePerSeat_check" CHECK ("pricePerSeat" BETWEEN 0 AND 1000)
);

CREATE TABLE "Booking" (
    "id" SERIAL NOT NULL,
    "tripId" INTEGER NOT NULL,
    "passengerId" INTEGER NOT NULL,
    "seats" INTEGER NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Booking_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Booking_seats_check" CHECK ("seats" BETWEEN 1 AND 8)
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE INDEX "Trip_status_departureAt_idx" ON "Trip"("status", "departureAt");
CREATE INDEX "Trip_driverId_departureAt_idx" ON "Trip"("driverId", "departureAt");
CREATE INDEX "Booking_tripId_status_idx" ON "Booking"("tripId", "status");
CREATE INDEX "Booking_passengerId_createdAt_idx" ON "Booking"("passengerId", "createdAt");
CREATE UNIQUE INDEX "Booking_one_active_per_passenger_trip"
    ON "Booking"("tripId", "passengerId")
    WHERE "status" IN ('PENDING', 'CONFIRMED');

ALTER TABLE "Trip" ADD CONSTRAINT "Trip_driverId_fkey"
    FOREIGN KEY ("driverId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_tripId_fkey"
    FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_passengerId_fkey"
    FOREIGN KEY ("passengerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
