export type Role = 'USER' | 'ADMIN';
export type TripStatus = 'OPEN' | 'CANCELLED';
export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED';

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  university?: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone: string;
  university?: string;
}

export interface Trip {
  id: number;
  driverId: number;
  origin: string;
  destination: string;
  departureAt: string; // ISO date
  seatsTotal: number;
  seatsAvailable: number; // computed by the API (seatsTotal - confirmed seats)
  pricePerSeat: number; // TND
  carModel?: string;
  carColor?: string;
  plate?: string;
  description?: string;
  status: TripStatus;
  createdAt: string;
}

// What the form sends to POST /api/trips and PUT /api/trips/:id
export type TripInput = Pick<Trip, 'origin' | 'destination' | 'departureAt' | 'seatsTotal' | 'pricePerSeat'> &
  Partial<Pick<Trip, 'carModel' | 'carColor' | 'plate' | 'description'>>;

export interface Booking {
  id: number;
  tripId: number;
  passengerId: number;
  seats: number;
  status: BookingStatus;
  createdAt: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface TripFilters {
  origin: string;
  destination: string;
  date: string; // YYYY-MM-DD or ''
  maxPrice: number | null;
  minSeats: number;
}
