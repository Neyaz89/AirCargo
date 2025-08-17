
"use client";

import { format } from "date-fns";
import { CheckCircle, Clock, Plane, XCircle, Truck } from "lucide-react";
import type { BookingEvent, BookingStatus, Flight } from "@/lib/types";
import { cn } from "@/lib/utils";

type BookingTimelineProps = {
  timeline: BookingEvent[];
  flights: Flight[];
};

const statusIcons: { [key in BookingStatus]: React.ReactNode } = {
  BOOKED: <Clock className="h-5 w-5 text-blue-500" />,
  DEPARTED: <Plane className="h-5 w-5 text-yellow-500" />,
  ARRIVED: <CheckCircle className="h-5 w-5 text-purple-500" />,
  DELIVERED: <Truck className="h-5 w-5 text-green-500" />,
  CANCELLED: <XCircle className="h-5 w-5 text-red-500" />,
};

export default function BookingTimeline({ timeline, flights }: BookingTimelineProps) {
  const sortedTimeline = [...timeline].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  
  const getFlightForEvent = (event: BookingEvent) => {
    if (!event.flightId) return null;
    return flights.find(f => f.id === event.flightId);
  }

  return (
    <div>
      <h4 className="font-semibold mb-4">Shipment History</h4>
      <div className="relative pl-8">
        <div className="absolute left-[15px] top-0 h-full w-0.5 bg-border -translate-x-1/2"></div>
        {sortedTimeline.map((event, index) => {
          const flight = getFlightForEvent(event);
          return (
            <div key={index} className="relative mb-6">
              <div className="absolute left-[-2px] top-1 w-8 h-8 rounded-full bg-background flex items-center justify-center -translate-x-1/2">
                  <div className="w-6 h-6 rounded-full bg-card flex items-center justify-center">
                      {statusIcons[event.status]}
                  </div>
              </div>
              <div className="pl-4">
                <p className="font-medium">{event.description}</p>
                {flight && (event.status === 'DEPARTED' || event.status === 'ARRIVED') && (
                  <p className="text-xs text-muted-foreground">{flight.airline} {flight.flightNumber}</p>
                )}
                <p className="text-sm text-muted-foreground">
                  {format(new Date(event.timestamp), "MMM d, yyyy 'at' HH:mm")}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  );
}

