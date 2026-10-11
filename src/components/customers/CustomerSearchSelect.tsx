import { useState, useRef, useEffect, useMemo } from "react";
import { Search, Check, ChevronsUpDown, User, X, Phone } from "lucide-react";
import { Customer } from "@/hooks/useCustomers";
import { formatCurrency } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface CustomerSearchSelectProps {
  customers: Customer[];
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function CustomerSearchSelect({
  customers,
  value,
  onValueChange,
  placeholder = "ابحث بالاسم أو رقم الهاتف أو رقم العميل...",
  disabled = false,
}: CustomerSearchSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedCustomer = useMemo(
    () => customers.find((c) => String(c.id) === value),
    [customers, value],
  );

  // Focus search input when popover opens
  useEffect(() => {
    if (open) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setSearch("");
    }
  }, [open]);

  // Filter customers by name, phone, or ID
  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    const qWithoutHash = q.startsWith("#") ? q.slice(1).trim() : q;

    return customers.filter((c) => {
      const matchName = c.name.toLowerCase().includes(q);
      const matchPhone = c.phone ? c.phone.includes(q) : false;
      const matchId =
        String(c.id) === q ||
        String(c.id).includes(q) ||
        (qWithoutHash ? String(c.id) === qWithoutHash : false);
      return matchName || matchPhone || matchId;
    });
  }, [customers, search]);

  const handleSelect = (customerId: number | string) => {
    onValueChange(String(customerId));
    setOpen(false);
    setSearch("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (filteredCustomers.length > 0) {
        handleSelect(filteredCustomers[0].id);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            "w-full justify-between h-auto py-2.5 px-3 text-right font-normal transition-all",
            !selectedCustomer && "text-muted-foreground",
            open && "ring-2 ring-primary/20 border-primary",
          )}
        >
          {selectedCustomer ? (
            <div className="flex items-center justify-between w-full gap-2 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">
                  {selectedCustomer.name.charAt(0)}
                </div>
                <div className="text-right truncate">
                  <span className="font-semibold text-sm text-foreground block truncate">
                    {selectedCustomer.name}
                  </span>
                  {selectedCustomer.phone && (
                    <span className="text-[11px] text-muted-foreground block truncate">
                      {selectedCustomer.phone}
                    </span>
                  )}
                </div>
              </div>
              <Badge
                variant="outline"
                className="text-debt border-debt/30 font-bold shrink-0 bg-debt/5 text-xs py-0.5"
              >
                {formatCurrency(selectedCustomer.total_debt)}
              </Badge>
            </div>
          ) : (
            <span className="flex items-center gap-2 text-sm">
              <User className="h-4 w-4 text-muted-foreground" />
              {placeholder}
            </span>
          )}
          <ChevronsUpDown className="mr-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] min-w-[320px] max-w-[480px] p-0 z-[60] shadow-xl"
        align="start"
        sideOffset={4}
      >
        {/* Search header */}
        <div className="p-2.5 border-b bg-muted/30">
          <div className="relative">
            <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              ref={searchInputRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="ابحث بالاسم أو الهاتف أو رقم العميل..."
              className="pr-8 pl-8 h-9 text-sm bg-background"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 rounded transition-colors"
                title="مسح البحث"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between mt-1.5 px-1 text-[11px] text-muted-foreground">
            <span>
              {filteredCustomers.length === customers.length
                ? `${customers.length} عميل عليهم ديون`
                : `تم العثور على ${filteredCustomers.length} من أصل ${customers.length}`}
            </span>
            {search && filteredCustomers.length > 0 && (
              <span className="text-primary font-medium">اضغط Enter لاختيار الأول</span>
            )}
          </div>
        </div>

        {/* Results list */}
        <div className="max-h-64 overflow-y-auto p-1 divide-y divide-border/30">
          {filteredCustomers.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              <User className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p className="font-medium text-foreground">لا توجد نتائج مطابقة</p>
              <p className="text-xs text-muted-foreground mt-1">
                جرب البحث برقم العميل أو الهاتف
              </p>
            </div>
          ) : (
            filteredCustomers.map((c) => {
              const isSelected = String(c.id) === value;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSelect(c.id)}
                  className={cn(
                    "w-full flex items-center justify-between p-2.5 rounded-md text-right transition-colors cursor-pointer",
                    isSelected
                      ? "bg-primary/10 text-primary font-medium"
                      : "hover:bg-muted/70 text-foreground",
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {c.name.charAt(0)}
                    </div>
                    <div className="min-w-0 text-right">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium text-sm truncate">
                          {c.name}
                        </span>
                        <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded font-mono">
                          #{c.id}
                        </span>
                      </div>
                      {c.phone && (
                        <div
                          className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5"
                          dir="ltr"
                        >
                          <Phone className="h-3 w-3 shrink-0" />
                          <span>{c.phone}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 mr-2">
                    <span className="text-debt font-bold text-xs bg-debt/10 px-2 py-1 rounded">
                      {formatCurrency(c.total_debt)}
                    </span>
                    {isSelected && <Check className="h-4 w-4 text-primary" />}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
