import { useState } from "react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { Calendar as CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface DateRangePickerProps {
  from?: Date;
  to?: Date;
  onChange: (range: { from?: Date; to?: Date }) => void;
}

const startYear = 2026; // Year the app started
const currentYear = new Date().getFullYear();
// Generate years from start year to current year
const years = Array.from(
  { length: Math.max(1, currentYear - startYear + 1) },
  (_, i) => startYear + i
).reverse();

export function DateRangePicker({ from, to, onChange }: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [selectedYear, setSelectedYear] = useState<string>("");

  const handleYearChange = (year: string) => {
    setSelectedYear(year);
    if (year) {
      const yearNum = parseInt(year);
      onChange({
        from: new Date(yearNum, 0, 1),
        to: new Date(yearNum, 11, 31, 23, 59, 59),
      });
    }
  };

  const handleClear = () => {
    setSelectedYear("");
    onChange({});
  };

  const hasSelection = from || to || selectedYear;

  return (
    <div className="flex items-center gap-2">
      {/* Year Selector */}
      <Select value={selectedYear} onValueChange={handleYearChange}>
        <SelectTrigger className="w-32">
          <SelectValue placeholder="السنة" />
        </SelectTrigger>
        <SelectContent>
          {years.map((year) => (
            <SelectItem key={year} value={year.toString()}>
              {year}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Custom Date Range */}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "min-w-[200px] justify-start text-right font-normal",
              !from && !to && "text-muted-foreground"
            )}
          >
            <CalendarIcon className="ml-2 h-4 w-4" />
            {from && to ? (
              <>
                {format(from, "d MMM", { locale: ar })} -{" "}
                {format(to, "d MMM yyyy", { locale: ar })}
              </>
            ) : (
              <span>فترة محددة</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="range"
            defaultMonth={from}
            selected={{ from, to }}
            onSelect={(range) => {
              setSelectedYear("");
              onChange({ from: range?.from, to: range?.to });
            }}
            numberOfMonths={2}
            className="pointer-events-auto"
          />
        </PopoverContent>
      </Popover>

      {/* Clear Button */}
      {hasSelection && (
        <Button variant="ghost" size="sm" onClick={handleClear}>
          مسح
        </Button>
      )}
    </div>
  );
}
