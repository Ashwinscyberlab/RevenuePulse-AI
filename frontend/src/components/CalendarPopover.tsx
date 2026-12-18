"use client";
import * as React from "react";
import { format } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";

import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";


/**
 * Simple calendar pop‑over used in the header.
 * It keeps its own selected date state and exposes an optional callback.
 */
export function CalendarPopover({
  selectedDate,
  onSelect,
}: {
  selectedDate?: Date;
  onSelect?: (date: Date | undefined) => void;
}) {
  const [date, setDate] = React.useState<Date | undefined>(selectedDate);

  const handleSelect = (d: Date | undefined) => {
    setDate(d);
    onSelect?.(d);
  };

  return (
    <Popover>
      <PopoverTrigger className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200/80 rounded-xl shadow-2xs hover:bg-slate-50">
        <CalendarIcon className="w-3.5 h-3.5 text-slate-500" />
        {date ? format(date, "PPP") : <span>Select date</span>}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0">
        <Calendar mode="single" selected={date} onSelect={handleSelect} />
      </PopoverContent>
    </Popover>
  );
}
