
"use client";

import { useEffect, useState, useMemo } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Package, Search, Plane, Truck, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { Booking, BookingStatus, Flight } from '@/lib/types';
import { searchBooking, cancelBookingAction, updateBookingStatusAction, getRecentBookings } from '@/app/actions';
import RouteVisualization from './route-visualization';
import BookingTimeline from './booking-timeline';
import { useToast } from "@/hooks/use-toast";
import { useLocalStorage } from "@/hooks/use-local-storage";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { parseISO } from 'date-fns';

const searchSchema = z.object({
  refId: z.string().min(1, "Reference ID is required"),
});

type SearchFormValues = z.infer<typeof searchSchema>;

const statusStyles: { [key in Booking['status']]: string } = {
  BOOKED: 'bg-blue-100 text-blue-800',
  DEPARTED: 'bg-yellow-100 text-yellow-800',
  ARRIVED: 'bg-purple-100 text-purple-800',
  DELIVERED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-red-100 text-red-800',
};

type NextAction = {
    label: string;
    status: BookingStatus;
    flight?: Flight;
};

// Helper function to re-parse date strings into Date objects
const parseBookingDates = (booking: Booking): Booking => {
  return {
    ...booking,
    timeline: booking.timeline.map(event => ({
      ...event,
      timestamp: typeof event.timestamp === 'string' ? parseISO(event.timestamp) : event.timestamp,
    })),
    route: {
      ...booking.route,
      flights: booking.route.flights.map(flight => ({
        ...flight,
        departureTime: typeof flight.departureTime === 'string' ? parseISO(flight.departureTime) : flight.departureTime,
        arrivalTime: typeof flight.arrivalTime === 'string' ? parseISO(flight.arrivalTime) : flight.arrivalTime,
      })),
    },
  };
};

const BookingCard = ({ booking, onUpdate }: { booking: Booking, onUpdate: (updatedBooking: Booking) => void }) => {
    const { toast } = useToast();

    const handleCancelBooking = async () => {
        if (!booking) return;
        const result = await cancelBookingAction(booking.refId);
        if (result.success && result.booking) {
          onUpdate(parseBookingDates(result.booking));
          toast({ title: "Success", description: "Booking has been cancelled." });
        } else {
          toast({ variant: "destructive", title: "Error", description: result.error });
        }
    }

    const handleUpdateStatus = async (newStatus: BookingStatus, flight?: Flight) => {
        if (!booking) return;
        const result = await updateBookingStatusAction(booking.refId, newStatus, flight?.id);
        if (result.success && result.booking) {
          onUpdate(parseBookingDates(result.booking));
          toast({ title: "Success", description: `Booking status updated to ${newStatus}.` });
        } else {
          toast({ variant: "destructive", title: "Error", description: result.error });
        }
    }

    const getNextActions = (booking: Booking): NextAction[] => {
        if (booking.status === 'CANCELLED' || booking.status === 'DELIVERED') {
            return [];
        }

        const departedEvents = booking.timeline.filter(e => e.status === 'DEPARTED');
        const arrivedEvents = booking.timeline.filter(e => e.status === 'ARRIVED');

        // Handle transit flights
        if (booking.route.type === 'transit') {
            // Check first leg departure
            const firstLegDeparted = departedEvents.some(e => e.flightId === booking.route.flights[0].id);
            if (!firstLegDeparted) {
                return [{ label: `Mark as Departed from ${booking.route.flights[0].origin}`, status: 'DEPARTED', flight: booking.route.flights[0] }];
            }

            // Check first leg arrival (transit airport)
            const firstLegArrived = arrivedEvents.some(e => e.flightId === booking.route.flights[0].id);
             if (!firstLegArrived) {
                return [{ label: `Mark as Arrived at ${booking.route.flights[0].destination}`, status: 'ARRIVED', flight: booking.route.flights[0] }];
            }
            
            // Check second leg departure
            const secondLegDeparted = departedEvents.some(e => e.flightId === booking.route.flights[1].id);
            if (!secondLegDeparted) {
                 return [{ label: `Mark as Departed from ${booking.route.flights[1].origin}`, status: 'DEPARTED', flight: booking.route.flights[1] }];
            }
            
            // Check second leg arrival (final destination)
            const secondLegArrived = arrivedEvents.some(e => e.flightId === booking.route.flights[1].id);
            if (!secondLegArrived) {
                return [{ label: `Mark as Arrived at ${booking.route.flights[1].destination}`, status: 'ARRIVED', flight: booking.route.flights[1] }];
            }
            
            // If all legs are done, offer delivery
            return [{ label: 'Mark as Delivered', status: 'DELIVERED' }];

        } else { // Handle direct flights
             if (departedEvents.length === 0) {
                 return [{ label: 'Mark as Departed', status: 'DEPARTED', flight: booking.route.flights[0] }];
             }
             if (arrivedEvents.length === 0) {
                 return [{ label: 'Mark as Arrived', status: 'ARRIVED', flight: booking.route.flights[0] }];
             }
             return [{ label: 'Mark as Delivered', status: 'DELIVERED' }];
        }
    }

    const nextActions = booking ? getNextActions(booking) : [];

    const getStatusText = (booking: Booking): string => {
        const lastEvent = booking.timeline[booking.timeline.length -1];
        if (!lastEvent) return booking.status;

        if(booking.status === 'CANCELLED' || booking.status === 'DELIVERED') {
            return booking.status.charAt(0) + booking.status.slice(1).toLowerCase();
        }

        if(lastEvent.status === 'ARRIVED' && booking.route.type === 'transit' && lastEvent.flightId === booking.route.flights[0].id) {
            return `In Transit at ${booking.route.flights[0].destination}`;
        }
        
        const lastFlight = booking.route.flights.find(f => f.id === lastEvent.flightId);

        if(lastEvent.status === 'DEPARTED') {
            return `In Transit to ${lastFlight?.destination}`;
        }
        if(lastEvent.status === 'ARRIVED') {
            return `Arrived at ${lastFlight?.destination}`;
        }

        return lastEvent.description;
    }

    const canCancel = useMemo(() => {
        if (!booking) return false;
        if (booking.status === 'CANCELLED' || booking.status === 'DELIVERED') return false;

        const finalDestination = booking.route.flights[booking.route.flights.length - 1].destination;
        const lastArrival = booking.timeline
            .filter(e => e.status === 'ARRIVED')
            .sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
        
        if (lastArrival) {
            const lastFlightArrived = booking.route.flights.find(f => f.id === lastArrival.flightId);
            if (lastFlightArrived?.destination === finalDestination) {
                return false; // Arrived at final destination
            }
        }
        
        return true;
    }, [booking]);

    return (
        <Card className="mt-6 overflow-hidden">
        <CardHeader className="bg-muted/50">
            <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-2">
            <div>
                <CardTitle className="text-2xl">Booking {booking.refId}</CardTitle>
                <CardDescription>
                  Status: <Badge className={`capitalize ${statusStyles[booking.status]}`}>{getStatusText(booking)}</Badge>
                </CardDescription>
            </div>
            <div className="flex items-center gap-2">
                {nextActions.map(action => (
                        <Button key={action.label} variant="outline" size="sm" onClick={() => handleUpdateStatus(action.status, action.flight)}>
                            {action.status === 'DEPARTED' && <Plane className="mr-2 h-4 w-4" />}
                            {action.status === 'ARRIVED' && <CheckCircle className="mr-2 h-4 w-4" />}
                            {action.status === 'DELIVERED' && <Truck className="mr-2 h-4 w-4" />}
                            {action.label}
                        </Button>
                ))}
                {canCancel && (
                    <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm">
                            <XCircle className="mr-2 h-4 w-4"/> Cancel Booking
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently cancel the booking {booking.refId}.
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                        <AlertDialogCancel>Back</AlertDialogCancel>
                        <AlertDialogAction onClick={handleCancelBooking} className="bg-destructive hover:bg-destructive/90">Confirm Cancellation</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                    </AlertDialog>
                )}
            </div>
            </div>
        </CardHeader>
        <CardContent className="p-6 grid gap-6 md:grid-cols-2">
            <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4 text-sm">
                        <div className="space-y-4 col-span-2">
                        <RouteVisualization route={booking.route} />
                        <div>
                            <h4 className="font-semibold flex items-center gap-2 mb-2"><Package className="h-4 w-4 text-primary"/> Cargo Details</h4>
                            <p className="text-muted-foreground">{booking.cargo.pieces} pieces, {booking.cargo.weightKg} kg</p>
                            <p className="text-muted-foreground text-xs">{booking.cargo.description}</p>
                        </div>
                    </div>
                </div>
            </div>
            <div>
                <BookingTimeline timeline={booking.timeline} flights={booking.route.flights} />
            </div>
        </CardContent>
        </Card>
    )
}

export default function BookingDetails() {
  const [allBookings, setAllBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [recentBookingRefs, setRecentBookingRefs] = useLocalStorage<string[]>("recentBookings", []);

  const { toast } = useToast();

  const form = useForm<SearchFormValues>({
    resolver: zodResolver(searchSchema),
    defaultValues: { refId: "" },
  });

  useEffect(() => {
    const fetchRecentBookings = async () => {
        if (recentBookingRefs.length === 0) return;
        setIsLoading(true);
        const results = await getRecentBookings(recentBookingRefs);
        const parsedBookings = results.map(parseBookingDates);
        setAllBookings(parsedBookings);
        setIsLoading(false);
    }
    fetchRecentBookings();
  }, [recentBookingRefs]);

  const handleBookingUpdate = (updatedBooking: Booking) => {
    setAllBookings(prevBookings => prevBookings.map(b => b.refId === updatedBooking.refId ? updatedBooking : b));
  };

  const onSubmit: SubmitHandler<SearchFormValues> = async (data) => {
    setIsLoading(true);
    setNotFound(false);
    
    const existingBooking = allBookings.find(b => b.refId === data.refId);
    if (existingBooking) {
        setIsLoading(false);
        return;
    }

    const foundBooking = await searchBooking(data.refId);
    
    if (!foundBooking) {
      setNotFound(true);
    } else {
       const parsedBooking = parseBookingDates(foundBooking);
       setAllBookings(prev => [parsedBooking, ...prev]);
       if (!recentBookingRefs.includes(parsedBooking.refId)) {
        setRecentBookings([parsedBooking.refId, ...recentBookingRefs].slice(0, 10)); // Limit to 10 recent bookings
      }
    }
    setIsLoading(false);
  };
  
  const { activeBookings, historyBookings } = useMemo(() => {
    const active: Booking[] = [];
    const history: Booking[] = [];
    allBookings.forEach(booking => {
      if (booking.status === 'DELIVERED' || booking.status === 'CANCELLED') {
        history.push(booking);
      } else {
        active.push(booking);
      }
    });
    return { 
      activeBookings: active.sort((a,b) => new Date(b.timeline[0].timestamp).getTime() - new Date(a.timeline[0].timestamp).getTime()), 
      historyBookings: history.sort((a,b) => new Date(b.timeline[b.timeline.length-1].timestamp).getTime() - new Date(a.timeline[a.timeline.length-1].timestamp).getTime()) 
    };
  }, [allBookings]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Track Your Cargo</CardTitle>
        <CardDescription>Enter your booking reference ID to see the latest status, or view your recent bookings below.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex items-start gap-4">
            <FormField
              control={form.control}
              name="refId"
              render={({ field }) => (
                <FormItem className="flex-grow">
                  <FormControl>
                    <Input placeholder="e.g., AC123456" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Searching
                </>
              ) : (
                 <>
                  <Search className="mr-2 h-4 w-4" />
                   Track
                </>
              )}
            </Button>
          </form>
        </Form>
        
        {notFound && (
          <div className="text-center text-muted-foreground p-8">
            <p>Booking not found.</p>
            <p className="text-sm">Please check the reference ID and try again.</p>
          </div>
        )}

        <div className="mt-6">
            <Tabs defaultValue="active" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="active">Active Bookings ({activeBookings.length})</TabsTrigger>
                    <TabsTrigger value="history">History ({historyBookings.length})</TabsTrigger>
                </TabsList>
                <TabsContent value="active">
                    {activeBookings.length === 0 && !isLoading && (
                        <div className="text-center text-muted-foreground p-8">No active bookings.</div>
                    )}
                    {isLoading && allBookings.length === 0 && <div className="text-center p-8"><Loader2 className="h-6 w-6 animate-spin mx-auto"/></div>}
                    {!isLoading && activeBookings.map(booking => <BookingCard key={booking.refId} booking={booking} onUpdate={handleBookingUpdate} />)}
                </TabsContent>
                <TabsContent value="history">
                     {historyBookings.length === 0 && !isLoading && (
                        <div className="text-center text-muted-foreground p-8">No past bookings.</div>
                    )}
                     {isLoading && allBookings.length === 0 && <div className="text-center p-8"><Loader2 className="h-6 w-6 animate-spin mx-auto"/></div>}
                    {!isLoading && historyBookings.map(booking => <BookingCard key={booking.refId} booking={booking} onUpdate={handleBookingUpdate} />)}
                </TabsContent>
            </Tabs>
        </div>

      </CardContent>
    </Card>
  );
}
