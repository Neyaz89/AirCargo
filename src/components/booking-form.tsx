
"use client";

import { useState } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from "@/hooks/use-toast";
import { Loader2, Package, CheckCircle, Copy, Check } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Route } from '@/lib/types';
import { createNewBooking } from '@/app/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useLocalStorage } from "@/hooks/use-local-storage";

const bookingSchema = z.object({
  routeId: z.string().min(1),
  cargoWeight: z.coerce.number().min(0.1, "Weight must be positive"),
  cargoPieces: z.coerce.number().int().min(1, "Pieces must be at least 1"),
});

type BookingFormValues = z.infer<typeof bookingSchema>;

type BookingFormProps = {
  route: Route;
  onBookingSuccess: () => void;
};

export default function BookingForm({ route, onBookingSuccess }: BookingFormProps) {
  const { toast } = useToast();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
        routeId: route.id,
    }
  });

  const [bookingRefId, setBookingRefId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [recentBookings, setRecentBookings] = useLocalStorage<string[]>("recentBookings", []);
  
  const onSubmit: SubmitHandler<BookingFormValues> = async (data) => {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      formData.append(key, String(value));
    });

    const result = await createNewBooking(formData);

    if (result.error) {
        toast({
            variant: "destructive",
            title: "Booking Failed",
            description: result.error,
        });
    } else if (result.success && result.booking) {
        setBookingRefId(result.booking.refId);
        if (!recentBookings.includes(result.booking.refId)) {
          setRecentBookings([result.booking.refId, ...recentBookings]);
        }
    }
  };

  const handleCopy = () => {
    if (!bookingRefId) return;
    navigator.clipboard.writeText(bookingRefId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (bookingRefId) {
    return (
      <div className="text-center py-8 space-y-6">
        <CheckCircle className="h-16 w-16 text-green-500 mx-auto" />
        <CardTitle>Booking Successful!</CardTitle>
        <CardDescription>Your cargo booking has been confirmed.</CardDescription>
        
        <div className="space-y-2">
            <Label>Your Reference ID</Label>
            <div className="flex items-center justify-center gap-2">
                <Input readOnly value={bookingRefId} className="text-lg font-mono text-center tracking-wider" />
                <Button variant="outline" size="icon" onClick={handleCopy}>
                    {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                </Button>
            </div>
            <p className="text-xs text-muted-foreground">Keep this ID to track your shipment.</p>
        </div>

        <Button onClick={onBookingSuccess}>Done</Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 py-4">
      <input type="hidden" {...register("routeId")} value={route.id} />
      <Card>
        <CardHeader>
            <CardTitle className="flex items-center gap-2"><Package className="text-primary"/> Cargo Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                <Label htmlFor="cargoWeight">Total Weight (kg)</Label>
                <Input id="cargoWeight" type="number" step="0.1" {...register("cargoWeight")} />
                {errors.cargoWeight && <p className="text-sm text-destructive">{errors.cargoWeight.message}</p>}
                </div>
                <div className="space-y-2">
                <Label htmlFor="cargoPieces">Number of Pieces</Label>
                <Input id="cargoPieces" type="number" {...register("cargoPieces")} />
                {errors.cargoPieces && <p className="text-sm text-destructive">{errors.cargoPieces.message}</p>}
                </div>
            </div>
        </CardContent>
      </Card>
      
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        Confirm Booking
      </Button>
    </form>
  );
}
