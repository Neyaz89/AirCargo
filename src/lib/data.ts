
import type { Airport, Flight, Route } from '@/lib/types';
import { addDays, startOfDay, addHours } from 'date-fns';

// This is a mock database. In a real application, you would connect to a database like Firestore.
const DB = {
  airports: [
    { iata: 'JFK', name: 'John F. Kennedy International Airport', city: 'New York', country: 'USA' },
    { iata: 'LAX', name: 'Los Angeles International Airport', city: 'Los Angeles', country: 'USA' },
    { iata: 'ORD', name: 'O\'Hare International Airport', city: 'Chicago', country: 'USA' },
    { iata: 'LHR', name: 'Heathrow Airport', city: 'London', country: 'UK' },
    { iata: 'HND', name: 'Haneda Airport', city: 'Tokyo', country: 'Japan' },
    { iata: 'CDG', name: 'Charles de Gaulle Airport', city: 'Paris', country: 'France' },
    { iata: 'DXB', name: 'Dubai International Airport', city: 'Dubai', country: 'UAE' },
    { iata: 'AMS', name: 'Amsterdam Airport Schiphol', city: 'Amsterdam', country: 'Netherlands' },
    { iata: 'FRA', name: 'Frankfurt Airport', city: 'Frankfurt', country: 'Germany' },
    { iata: 'SIN', name: 'Singapore Changi Airport', city: 'Singapore', country: 'Singapore' },
    { iata: 'ICN', name: 'Incheon International Airport', city: 'Seoul', country: 'South Korea' },
    { iata: 'HKG', name: 'Hong Kong International Airport', city: 'Hong Kong', country: 'Hong Kong' },
    { iata: 'SYD', name: 'Sydney Kingsford Smith Airport', city: 'Sydney', country: 'Australia' },
    { iata: 'YYZ', name: 'Toronto Pearson International Airport', city: 'Toronto', country: 'Canada' },
    { iata: 'MIA', name: 'Miami International Airport', city: 'Miami', country: 'USA' },
    { iata: 'BCN', name: 'Barcelona-El Prat Airport', city: 'Barcelona', country: 'Spain' },
    { iata: 'DOH', name: 'Hamad International Airport', city: 'Doha', country: 'Qatar' },
    // Indian Airports
    { iata: 'DEL', name: 'Indira Gandhi International Airport', city: 'Delhi', country: 'India' },
    { iata: 'BOM', name: 'Chhatrapati Shivaji Maharaj International Airport', city: 'Mumbai', country: 'India' },
    { iata: 'BLR', name: 'Kempegowda International Airport', city: 'Bengaluru', country: 'India' },
    { iata: 'MAA', name: 'Chennai International Airport', city: 'Chennai', country: 'India' },
    { iata: 'CCU', name: 'Netaji Subhas Chandra Bose International Airport', city: 'Kolkata', country: 'India' },
    { iata: 'HYD', name: 'Rajiv Gandhi International Airport', city: 'Hyderabad', country: 'India' },
    { iata: 'AMD', name: 'Sardar Vallabhbhai Patel International Airport', city: 'Ahmedabad', country: 'India' },
    { iata: 'PNQ', name: 'Pune Airport', city: 'Pune', country: 'India' },
    { iata: 'GOI', name: 'Dabolim Airport', city: 'Goa', country: 'India' },
    { iata: 'COK', name: 'Cochin International Airport', city: 'Kochi', country: 'India' },
  ],
  flights: [] as Flight[],
};

let allGeneratedRoutes: Route[] = [];

// Seed flights data
const seedFlights = () => {
    if (DB.flights.length > 0) return;

    const indianAirlines = ['Air India', 'IndiGo', 'Vistara', 'SpiceJet', 'Akasa Air'];
    const aircrafts = ['Boeing 777', 'Boeing 787', 'Airbus A350', 'Airbus A320', 'Boeing 767', 'Airbus A380', 'Boeing 747'];
    const generateFlightId = (origin: string, destination: string, index: number) => `FL-${origin}-${destination}-${index}`;
    
    const today = startOfDay(new Date());

    for (let i = 0; i < 7; i++) { // For the next 7 days
        const date = addDays(today, i);

        // Indian domestic flights - higher frequency
        const indianAirports = DB.airports.filter(a => a.country === 'India');
        for (const origin of indianAirports) {
            for (const destination of indianAirports) {
                if (origin.iata === destination.iata) continue;

                // Generate ~10 flights per day for major routes
                const numFlights = (origin.iata === 'DEL' || origin.iata === 'BOM' || destination.iata === 'DEL' || destination.iata === 'BOM') ? 10 : 3;

                for(let flightIndex = 0; flightIndex < numFlights; flightIndex++) {
                     const airline = indianAirlines[Math.floor(Math.random() * indianAirlines.length)];
                     const aircraft = aircrafts[Math.floor(Math.random() * aircrafts.length)];
                     const departureHour = Math.floor(Math.random() * 24);
                     const flightDurationHours = 1 + Math.floor(Math.random() * 4);
                     const departureTime = addHours(date, departureHour);
                     const arrivalTime = addHours(departureTime, flightDurationHours);

                     DB.flights.push({
                        id: generateFlightId(origin.iata, destination.iata, i * 1000 + flightIndex),
                        airline: airline,
                        flightNumber: `${airline.split(' ')[0].substring(0,2).toUpperCase()}${Math.floor(100 + Math.random() * 900)}`,
                        origin: origin.iata,
                        destination: destination.iata,
                        departureTime: departureTime,
                        arrivalTime: arrivalTime,
                        aircraft: aircraft,
                    });
                }
            }
        }
    }
};

seedFlights();

const generateRoutesForDate = (date: Date) => {
    const searchDate = startOfDay(date);
    const generatedRoutesForDate: Route[] = [];

    const allFlightsOnDate = DB.flights.filter(f => startOfDay(f.departureTime).getTime() === searchDate.getTime());

    const origins = [...new Set(allFlightsOnDate.map(f => f.origin))];
    const destinations = [...new Set(allFlightsOnDate.map(f => f.destination))];

    for (const origin of origins) {
        for (const destination of destinations) {
            if (origin === destination) continue;

            // 1. Find all direct flights
            const directFlights = allFlightsOnDate.filter(f => f.origin === origin && f.destination === destination);
            directFlights.forEach(flight => {
                generatedRoutesForDate.push({
                    id: `ROUTE-${flight.id}`,
                    type: 'direct',
                    flights: [flight],
                });
            });

            // 2. Find the best single transit route
            const firstLegFlights = allFlightsOnDate.filter(f => f.origin === origin);
            let bestTransitRoute: Route | null = null;
            let minDuration = Infinity;

            for (const firstLeg of firstLegFlights) {
                const secondLegFlights = allFlightsOnDate.filter(f =>
                    f.origin === firstLeg.destination &&
                    f.destination === destination &&
                    f.departureTime > firstLeg.arrivalTime
                );

                for (const secondLeg of secondLegFlights) {
                    const layoverHours = (secondLeg.departureTime.getTime() - firstLeg.arrivalTime.getTime()) / (1000 * 60 * 60);
                    if (layoverHours > 1 && layoverHours < 12) { // Reasonable layover
                        const totalDuration = secondLeg.arrivalTime.getTime() - firstLeg.departureTime.getTime();
                        if (totalDuration < minDuration) {
                            minDuration = totalDuration;
                            bestTransitRoute = {
                                id: `ROUTE-${firstLeg.id}-${secondLeg.id}`,
                                type: 'transit',
                                flights: [firstLeg, secondLeg],
                            };
                        }
                    }
                }
            }

            if (bestTransitRoute) {
                generatedRoutesForDate.push(bestTransitRoute);
            }
        }
    }
    return generatedRoutesForDate;
}


// Pre-generate routes for the next 7 days to make lookups faster
const seedRoutes = () => {
    if (allGeneratedRoutes.length > 0) return;
    const today = startOfDay(new Date());
    for (let i = 0; i < 7; i++) {
        const date = addDays(today, i);
        allGeneratedRoutes.push(...generateRoutesForDate(date));
    }
};

seedRoutes();


export const getAirports = (): Airport[] => {
    return DB.airports;
};

export const getAirportByIata = (iata: string): Airport | undefined => {
    return DB.airports.find(a => a.iata.toLowerCase() === iata.toLowerCase());
}

export const findRoutes = (origin: string, destination: string, date: Date): Route[] => {
  const searchDate = startOfDay(date);

  const routesForDay = allGeneratedRoutes.filter(r => {
    const routeDate = startOfDay(r.flights[0].departureTime);
    return routeDate.getTime() === searchDate.getTime() &&
           r.flights[0].origin === origin &&
           r.flights[r.flights.length - 1].destination === destination;
  });
  
  routesForDay.sort((a, b) => {
    if (a.type === 'direct' && b.type === 'transit') return -1;
    if (a.type === 'transit' && b.type === 'direct') return 1;
    const durationA = a.flights[a.flights.length - 1].arrivalTime.getTime() - a.flights[0].departureTime.getTime();
    const durationB = b.flights[b.flights.length - 1].arrivalTime.getTime() - b.flights[0].departureTime.getTime();
    return durationA - durationB;
  });

  return routesForDay;
};

// Helper function for createNewBooking action to find a route by its ID
export const findAllRoutesForToday = (): Route[] => {
    return allGeneratedRoutes;
}
