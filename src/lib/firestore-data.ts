import type { Route, Booking, BookingStatus, BookingEvent } from './types';
import * as data from './data';

// This is a mock database for bookings. In a real application, you would connect to a database like Firestore.
const DB: { bookings: Booking[] } = {
  bookings: [],
};

export const createBooking = (
  route: Route,
  cargo: { weightKg: number; pieces: number; description: string }
): Booking => {
  const refId = `AC${Date.now().toString().slice(-6)}${Math.random().toString(36).substring(2, 5).toUpperCase()}`;

  const newBooking: Booking = {
    refId,
    status: 'BOOKED',
    route,
    cargo,
    timeline: [
      {
        timestamp: new Date(),
        status: 'BOOKED',
        description: 'Booking confirmed and created.',
        flightId: route.flights[0].id,
      },
    ],
  };

  DB.bookings.unshift(newBooking); // Add to the start of the array
  console.log(`Created new booking ${refId}. Total bookings: ${DB.bookings.length}`);
  return newBooking;
};


export const findBookingByRefId = (refId: string): Booking | undefined => {
  console.log(`Searching for booking with Ref ID: ${refId}`);
  const booking = DB.bookings.find(b => b.refId.toUpperCase() === refId.toUpperCase());
  if (booking) {
    console.log(`Found booking ${refId} with status ${booking.status}.`);
  } else {
     console.log(`Booking with Ref ID ${refId} not found.`);
  }
  return booking;
};

export const findBookingsByRefIds = (refIds: string[]): Booking[] => {
    if (refIds.length === 0) return [];
    console.log(`Searching for ${refIds.length} bookings.`);
    const upperCaseRefIds = refIds.map(id => id.toUpperCase());
    const bookings = DB.bookings.filter(b => upperCaseRefIds.includes(b.refId.toUpperCase()));
    console.log(`Found ${bookings.length} bookings.`);
    return bookings;
};

export const cancelBooking = (refId: string): Booking | undefined => {
    console.log(`Attempting to cancel booking ${refId}.`);
    const bookingIndex = DB.bookings.findIndex(b => b.refId.toUpperCase() === refId.toUpperCase());

    if (bookingIndex === -1) {
        console.warn(`Cancel failed: Booking ${refId} not found.`);
        return undefined;
    }
    
    const booking = DB.bookings[bookingIndex];

    if (booking.status === 'DELIVERED' || booking.status === 'CANCELLED') {
        console.warn(`Failed to cancel booking ${refId}. Status was ${booking.status}.`);
        return undefined;
    }

    const newEvent: BookingEvent = {
        timestamp: new Date(),
        status: 'CANCELLED',
        description: 'Booking has been cancelled by the user.'
    };

    const updatedBooking = {
      ...booking,
      status: 'CANCELLED' as BookingStatus,
      timeline: [...booking.timeline, newEvent],
    };

    DB.bookings[bookingIndex] = updatedBooking;
    console.log(`Successfully cancelled booking ${refId}.`);
    return updatedBooking;
}

const getEventDescription = (status: BookingStatus, flight?: data.Flight): string => {
    switch (status) {
        case 'DEPARTED':
            return `Shipment has departed from ${flight?.origin}.`;
        case 'ARRIVED':
            return `Shipment has arrived at ${flight?.destination}.`;
        case 'DELIVERED':
            return `Shipment has been delivered.`;
        default:
            return `Status updated to ${status}.`;
    }
}

export const updateBookingStatus = (refId: string, newStatus: BookingStatus, flightId?: string): Booking | undefined => {
    console.log(`Attempting to update booking ${refId} to status ${newStatus}.`);
    const bookingIndex = DB.bookings.findIndex(b => b.refId.toUpperCase() === refId.toUpperCase());

    if (bookingIndex === -1) {
        console.warn(`Update failed: Booking ${refId} not found.`);
        return undefined;
    }

    const booking = DB.bookings[bookingIndex];

     if (booking.status === 'CANCELLED' || booking.status === 'DELIVERED') {
        console.warn(`Update failed: Booking ${refId} is already in a final state (${booking.status}).`);
        return undefined;
    }

    const flight = booking.route.flights.find(f => f.id === flightId);

    const newEvent: BookingEvent = {
        timestamp: new Date(),
        status: newStatus,
        description: getEventDescription(newStatus, flight),
        flightId: flightId
    };

    const updatedBooking = {
        ...booking,
        status: newStatus,
        timeline: [...booking.timeline, newEvent]
    };
    
    DB.bookings[bookingIndex] = updatedBooking;
    console.log(`Successfully updated booking ${refId} to status ${newStatus}.`);
    return updatedBooking;
}
