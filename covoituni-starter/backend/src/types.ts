export type Role = 'USER' | 'ADMIN';
export type TripStatus = 'OPEN' | 'CANCELLED';
export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED';

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
  phone: string;
  university?: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

export interface Trip {
  id: number;
  driverId: number;
  origin: string;
  destination: string;
  departureAt: string; // ISO date
  seatsTotal: number;
  pricePerSeat: number; // TND
  carModel?: string;
  carColor?: string;
  plate?: string;
  description?: string;
  status: TripStatus;
  createdAt: string;
}

export interface Booking {
  id: number;
  tripId: number;
  passengerId: number;
  seats: number;
  status: BookingStatus;
  createdAt: string;
}
