
export type Airport = {
  iata: string;
  name: string;
  city: string;
  country: string;
};

export type Flight = {
  id: string;
  airline: string;
  flightNumber: string;
  origin: Airport['iata'];
  destination: Airport['iata'];
  departureTime: Date;
  arrivalTime: Date;
  aircraft: string;
};

export type Route = {
  id: string;
  type: 'direct' | 'transit';
  flights: Flight[];
};

export type BookingStatus = 'BOOKED' | 'DEPARTED' | 'ARRIVED' | 'DELIVERED' | 'CANCELLED';

export type BookingEvent = {
  timestamp: Date;
  status: BookingStatus;
  description: string;
  flightId?: string;
};

export type Booking = {
  refId: string;
  status: BookingStatus;
  route: Route;
  cargo: { weightKg: number; pieces: number; description: string };
  timeline: BookingEvent[];
};
