
"use client";

import { useEffect, useState } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { Calendar as CalendarIcon, Loader2, Search, Check, ChevronsUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command"
import { cn } from '@/lib/utils';
import type { Airport, Route } from '@/lib/types';
import { searchRoutes, getAirports } from '@/app/actions';
import RouteDisplay from './route-display';

const routeSchema = z.object({
  origin: z.string().min(3, "Select an origin airport").max(3, "Select an origin airport"),
  destination: z.string().min(3, "Select a destination airport").max(3, "Select a destination airport"),
  date: z.date({ required_error: "A date is required." }),
});

type RouteFormValues = z.infer<typeof routeSchema>;

export default function GetRoute() {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [airports, setAirports] = useState<Airport[]>([]);

  useEffect(() => {
    async function fetchAirports() {
      const airportData = await getAirports();
      setAirports(airportData);
    }
    fetchAirports();
  }, [])

  const form = useForm<RouteFormValues>({
    resolver: zodResolver(routeSchema),
    defaultValues: {
      origin: "",
      destination: "",
      date: new Date(),
    },
  });

  const onSubmit: SubmitHandler<RouteFormValues> = async (data) => {
    setIsLoading(true);
    setSearched(false);
    const foundRoutes = await searchRoutes(data.origin, data.destination, data.date);
    setRoutes(foundRoutes);
    setIsLoading(false);
    setSearched(true);
  };
  
  const AirportCombobox = ({ field, placeholder }: { field: any, placeholder: string }) => {
    const [open, setOpen] = useState(false)
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <FormControl>
            <Button
              variant="outline"
              role="combobox"
              className={cn(
                "w-full justify-between truncate",
                !field.value && "text-muted-foreground"
              )}
            >
              <span className="truncate">
                {field.value
                  ? airports.find(
                      (airport) => airport.iata === field.value
                    )?.name
                  : placeholder}
              </span>
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </FormControl>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0">
          <Command>
            <CommandInput placeholder="Search airport..." />
            <CommandEmpty>No airport found.</CommandEmpty>
            <CommandGroup>
              {airports.filter(a => a.country === 'India').map((airport) => (
                <CommandItem
                  value={airport.name}
                  key={airport.iata}
                  onSelect={() => {
                    form.setValue(field.name, airport.iata)
                    setOpen(false)
                  }}
                  className="dark:text-black"
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      airport.iata === field.value
                        ? "opacity-100"
                        : "opacity-0"
                    )}
                  />
                  {airport.name} ({airport.iata})
                </CommandItem>
              ))}
            </CommandGroup>
          </Command>
        </PopoverContent>
      </Popover>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Search for Cargo Routes</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 gap-4 md:grid-cols-4 md:items-end">
            <FormField
              control={form.control}
              name="origin"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Origin</FormLabel>
                  <AirportCombobox field={field} placeholder="Select origin" />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="destination"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Destination</FormLabel>
                   <AirportCombobox field={field} placeholder="Select destination" />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                   <FormLabel>Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        disabled={(date) => date < new Date(new Date().setDate(new Date().getDate() - 1))}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Searching...
                </>
              ) : (
                <>
                  <Search className="mr-2 h-4 w-4" />
                  Search
                </>
              )}
            </Button>
          </form>
        </Form>

        <div className="mt-6">
          {isLoading && (
            <div className="flex justify-center items-center p-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          )}
          {!isLoading && searched && routes.length === 0 && (
            <div className="text-center text-muted-foreground p-8">
              <p>No routes found for the selected criteria.</p>
              <p className="text-sm">Please try a different origin, destination, or date.</p>
            </div>
          )}
          {!isLoading && routes.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Available Routes</h3>
              {routes.map(route => <RouteDisplay key={route.id} route={route} />)}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
