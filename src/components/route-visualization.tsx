
"use client";

import { Plane, ArrowRight, Clock } from "lucide-react";
import type { Route } from "@/lib/types";
import React from "react";
import { format, differenceInMinutes } from 'date-fns';

type RouteVisualizationProps = {
  route: Route;
};

const LocationPin = ({ iata, label, isFirst = false, isLast = false }: { iata: string; label: string, isFirst?: boolean, isLast?: boolean }) => {
    let icon;
    let iconClass = "w-6 h-6";
    if (isFirst) {
        icon = (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2C13.6569 2 15 3.34315 15 5C15 6.65685 13.6569 8 12 8C10.3431 8 9 6.65685 9 5C9 3.34315 10.3431 2 12 2Z" className="fill-primary" />
                <path d="M12 22C16.4183 22 20 18.4183 20 14C20 9.58172 16.4183 6 12 6C7.58172 6 4 9.58172 4 14C4 18.4183 7.58172 22 12 22Z" className="stroke-primary" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        );
    } else if (isLast) {
         icon = (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 13C14.7614 13 17 10.7614 17 8C17 5.23858 14.7614 3 12 3C9.23858 3 7 5.23858 7 8C7 10.7614 9.23858 13 12 13Z" className="stroke-primary" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M12 13V21" className="stroke-primary" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M9 17H15" className="stroke-primary" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
         );
    } else {
        icon = <Plane className={`${iconClass} text-muted-foreground`} />;
    }

    return (
      <div className="flex flex-col items-center text-center gap-1 shrink-0">
        <div className={`flex items-center justify-center w-12 h-12 rounded-full ${isFirst || isLast ? 'bg-primary/20' : 'bg-muted'}`}>
          {icon}
        </div>
        <span className="font-bold">{iata}</span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
    );
};

const ConnectionLine = () => (
    <div className="flex-grow w-full h-px sm:w-auto sm:h-px bg-border my-4 sm:my-0" />
);

const LayoverInfo = ({ durationMinutes }: { durationMinutes: number }) => {
    const hours = Math.floor(durationMinutes / 60);
    const minutes = durationMinutes % 60;
    return (
        <div className="flex flex-col items-center text-center gap-1 shrink-0 px-2">
            <Clock className="w-5 h-5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">
                {hours > 0 && `${hours}h `}{minutes > 0 && `${minutes}m `}layover
            </span>
        </div>
    )
};


export default function RouteVisualization({ route }: RouteVisualizationProps) {
  return (
    <div>
      <h4 className="font-semibold mb-4 text-sm">Flight Route</h4>
      <div className="flex flex-col sm:flex-row items-center gap-2 overflow-x-auto pb-2">
        {route.flights.map((flight, index) => {
           const isFirstFlight = index === 0;
           const isLastFlight = index === route.flights.length - 1;
           const layoverMinutes = !isLastFlight ?
             differenceInMinutes(new Date(route.flights[index+1].departureTime), new Date(flight.arrivalTime))
             : 0;

          return (
            <React.Fragment key={flight.id}>
              <LocationPin iata={flight.origin} label={isFirstFlight ? "Origin" : "Transit"} isFirst={isFirstFlight} />
              
              <ConnectionLine />

              <LocationPin iata={flight.destination} label={isLastFlight ? "Destination" : "Transit"} isLast={isLastFlight} />

              {!isLastFlight && route.type === 'transit' && (
                  <>
                    <LayoverInfo durationMinutes={layoverMinutes} />
                    <ConnectionLine />
                  </>
              )}
            </React.Fragment>
          )
        })}
      </div>
    </div>
  );
}
