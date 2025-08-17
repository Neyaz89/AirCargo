
"use client";

import { useState } from "react";
import { format } from "date-fns";
import { ArrowRight, Box, Plane, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { Route, Flight } from "@/lib/types";
import BookingForm from "./booking-form";
import RouteVisualization from "./route-visualization";

type RouteDisplayProps = {
  route: Route;
};

const FlightSegment = ({ flight }: { flight: Flight }) => (
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 p-3 rounded-md bg-muted">
    <div className="flex items-center gap-3 font-medium">
      <Plane className="h-5 w-5 text-primary" />
      <span>{flight.origin}</span>
      <ArrowRight className="h-4 w-4 text-muted-foreground" />
      <span>{flight.destination}</span>
    </div>
    <div className="text-sm text-muted-foreground pl-8 sm:pl-0 sm:text-right">
      <p className="font-medium text-foreground">{flight.airline} {flight.flightNumber}</p>
      <p>Departs: {format(new Date(flight.departureTime), 'MMM d, HH:mm')}</p>
      <p>Arrives: {format(new Date(flight.arrivalTime), 'MMM d, HH:mm')}</p>
    </div>
  </div>
);

export default function RouteDisplay({ route }: RouteDisplayProps) {
  const [isBookingOpen, setIsBookingOpen] = useState(false);

  const totalDuration = format(new Date(route.flights[route.flights.length - 1].arrivalTime).getTime() - new Date(route.flights[0].departureTime).getTime() - 1000*60*60*9, 'HH:mm');
  const [hours, minutes] = totalDuration.split(':');

  return (
    <Card className="shadow-sm hover:shadow-md transition-shadow">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-xl flex items-center gap-2">
              {route.flights[0].origin} <ArrowRight className="h-5 w-5" /> {route.flights[route.flights.length - 1].destination}
            </CardTitle>
            <CardDescription className="flex items-center gap-2 mt-1">
                <Clock className="h-4 w-4"/>
                <span>Total duration: {hours}h {minutes}m</span>
            </CardDescription>
          </div>
          <Badge variant={route.type === 'direct' ? 'default' : 'secondary'} className="capitalize">
            {route.type}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <RouteVisualization route={route} />
      </CardContent>
      <CardFooter>
        <Dialog open={isBookingOpen} onOpenChange={setIsBookingOpen}>
          <DialogTrigger asChild>
            <Button className="ml-auto">
              <Box className="mr-2 h-4 w-4" />
              Book Now
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Create New Booking</DialogTitle>
            </DialogHeader>
            <BookingForm route={route} onBookingSuccess={() => setIsBookingOpen(false)} />
          </DialogContent>
        </Dialog>
      </CardFooter>
    </Card>
  );
}
