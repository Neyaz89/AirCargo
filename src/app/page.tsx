import { Plane, Search } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import GetRoute from '@/components/get-route';
import BookingDetails from '@/components/booking-details';
import { ThemeToggle } from '@/components/theme-toggle';

export default function Home() {
  return (
    <div className="flex h-screen w-full flex-col bg-muted/40">
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b bg-background px-4 sm:px-6">
         <div className="flex items-center gap-3">
            <Plane className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold text-foreground">AirCargo</h1>
         </div>
         <ThemeToggle />
      </header>
      <main className="flex-1 overflow-y-auto p-4 sm:px-6 sm:py-6">
        <div className="mx-auto grid w-full max-w-6xl gap-2">
            <h1 className="text-3xl font-semibold">Dashboard</h1>
        </div>
        <div className="mx-auto grid w-full max-w-6xl items-start gap-6 py-4">
            <Tabs defaultValue="get-route" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="get-route">
                    <Plane className="mr-2 h-4 w-4" />
                    Find Route & Book
                    </TabsTrigger>
                    <TabsTrigger value="booking-details">
                    <Search className="mr-2 h-4 w-4" />
                    Track Booking
                    </TabsTrigger>
                </TabsList>
                <TabsContent value="get-route">
                    <GetRoute />
                </TabsContent>
                <TabsContent value="booking-details">
                    <BookingDetails />
                </TabsContent>
            </Tabs>
        </div>
      </main>
    </div>
  );
}
