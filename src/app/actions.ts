
"use server";

import { z } from "zod";
import * as data from "@/lib/data";
import * as memoryData from "@/lib/firestore-data"; // Changed to use in-memory data store
import type { Airport, Route, Booking, BookingStatus } from "@/lib/types";
import { unstable_cache as cache } from 'next/cache';

// Keep flight search in-memory for now, as it's complex to build on Firestore for a prototype.
export async function searchRoutes(origin: string, destination: string, date: Date) {
  console.log(JSON.stringify({
    level: "info",
    message: "Searching for routes",
    details: {
      origin,
      destination,
      date: date.toISOString().split('T')[0]
    }
  }));
  try {
    const routes = data.findRoutes(origin.toUpperCase(), destination.toUpperCase(), date);
    console.log(JSON.stringify({
      level: "info",
      message: `Found ${routes.length} routes`,
      details: { origin, destination }
    }));
    // The date objects are not serializable over the network, so we convert them to strings.
    // This is safe because they will be re-parsed into Date objects on the client.
    return JSON.parse(JSON.stringify(routes)) as Route[];
  } catch (error) {
    console.error(JSON.stringify({
      level: "error",
      message: "Error searching routes",
      error: error instanceof Error ? error.message : "Unknown error",
      details: { origin, destination }
    }));
    return [];
  }
}

const bookingSchema = z.object({
  routeId: z.string().min(1, "Route ID is required"),
  cargoWeight: z.coerce.number().min(0.1, "Weight must be positive"),
  cargoPieces: z.coerce.number().int().min(1, "Pieces must be at least 1"),
});

export async function createNewBooking(formData: FormData) {
  console.log(JSON.stringify({
    level: "info",
    message: "Attempting to create a new booking"
  }));
  const validatedFields = bookingSchema.safeParse(Object.fromEntries(formData.entries()));

  if (!validatedFields.success) {
    console.warn(JSON.stringify({
      level: "warn",
      message: "Booking creation failed due to validation errors",
      error: validatedFields.error.flatten().fieldErrors
    }));
    return {
      error: "Invalid form data.",
      fieldErrors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const { routeId, cargoWeight, cargoPieces } = validatedFields.data;
  
  // Find the route in the mock database
  const allRoutesForDay = data.findAllRoutesForToday(); // A bit inefficient, but works for mock data. A real DB would be better.
  const route = allRoutesForDay.find(r => r.id === routeId);

  if (!route) {
    console.error(JSON.stringify({
      level: "error",
      message: "Booking creation failed: Route not found",
      details: { routeId }
    }));
    return { error: "The selected route could not be found. Please search again." };
  }

  try {
    const booking = memoryData.createBooking(
      route,
      { weightKg: cargoWeight, pieces: cargoPieces, description: "General Goods" }
    );
    console.log(JSON.stringify({
      level: "info",
      message: "Successfully created booking",
      details: { refId: booking.refId }
    }));
    return { success: true, booking: JSON.parse(JSON.stringify(booking)) };
  } catch (error) {
    console.error(JSON.stringify({
      level: "error",
      message: "Error creating new booking",
      error: error instanceof Error ? error.message : "Unknown error",
      details: { routeId }
    }));
    return { error: "An unexpected error occurred while creating the booking." };
  }
}


export async function searchBooking(refId: string) {
  if (!refId) return null;
  console.log(JSON.stringify({
    level: "info",
    message: "Searching for booking",
    details: { refId }
  }));
  const booking = memoryData.findBookingByRefId(refId);
  if (!booking) {
    console.log(JSON.stringify({
      level: "info",
      message: "Booking not found",
      details: { refId }
    }));
    return null;
  }
  console.log(JSON.stringify({
    level: "info",
    message: "Found booking",
    details: { refId, status: booking.status }
  }));
  return JSON.parse(JSON.stringify(booking));
}

export async function cancelBookingAction(refId: string) {
  console.log(JSON.stringify({
    level: "info",
    message: "Attempting to cancel booking",
    details: { refId }
  }));
  try {
    const booking = memoryData.cancelBooking(refId);
    if (!booking) {
      console.warn(JSON.stringify({
        level: "warn",
        message: "Failed to cancel booking",
        details: { refId, reason: "Not found or cancellation not allowed" }
      }));
      return { error: "Failed to cancel booking. It might have already arrived or does not exist." };
    }
    console.log(JSON.stringify({
      level: "info",
      message: "Successfully cancelled booking",
      details: { refId }
    }));
    return { success: true, booking: JSON.parse(JSON.stringify(booking)) };
  } catch (error) {
     console.error(JSON.stringify({
      level: "error",
      message: "Error cancelling booking",
      error: error instanceof Error ? error.message : "Unknown error",
      details: { refId }
     }));
     return { error: "An unexpected error occurred during cancellation." };
  }
}

export async function updateBookingStatusAction(refId: string, newStatus: BookingStatus, flightId?: string) {
  console.log(JSON.stringify({
    level: "info",
    message: "Attempting to update booking status",
    details: { refId, newStatus, flightId }
  }));
  try {
    const booking = memoryData.updateBookingStatus(refId, newStatus, flightId);
    if (!booking) {
      console.warn(JSON.stringify({
        level: "warn",
        message: "Failed to update booking status",
        details: { refId, newStatus, reason: "Transition may not be allowed" }
      }));
      return { error: `Failed to update booking status to ${newStatus}. The transition may not be allowed.` };
    }
    console.log(JSON.stringify({
      level: "info",
      message: "Successfully updated booking status",
      details: { refId, newStatus }
    }));
    return { success: true, booking: JSON.parse(JSON.stringify(booking)) };
  } catch(error) {
    console.error(JSON.stringify({
      level: "error",
      message: "Error updating booking status",
      error: error instanceof Error ? error.message : "Unknown error",
      details: { refId, newStatus }
    }));
    return { error: "An unexpected error occurred while updating status." };
  }
}


export const getAirports = cache(async () => {
    console.log(JSON.stringify({
        level: 'info',
        message: 'Fetching and caching airports list',
    }));
    return data.getAirports();
}, ['airports-data'], { revalidate: 3600 }); // Revalidate cache every hour


export async function getRecentBookings(refIds: string[]) {
    if (!refIds || refIds.length === 0) {
        return [];
    }
    console.log(JSON.stringify({
      level: "info",
      message: "Fetching recent bookings",
      details: { count: refIds.length }
    }));
    try {
        const bookings = memoryData.findBookingsByRefIds(refIds);
        return JSON.parse(JSON.stringify(bookings));
    } catch (error) {
        console.error(JSON.stringify({
          level: "error",
          message: "Error fetching recent bookings",
          error: error instanceof Error ? error.message : "Unknown error"
        }));
        return [];
    }
}
