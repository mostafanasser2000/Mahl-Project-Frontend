import { useState, useMemo, useRef, useEffect } from "react";
import { User, Banknote, CreditCard, Search, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Customer } from "@/hooks/useCustomers";
import { cn } from "@/lib/utils";

interface CustomerComboboxProps {
  customers: Customer[];
  value: string;
  onValueChange: (value: string) => void;
  customerName: string;
  onCustomerNameChange: (value: string) => void;
}

export function CustomerCombobox({
  customers,
  value,
  onValueChange,
  customerName,
  onCustomerNameChange,
}: CustomerComboboxProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [search, setSearch] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  const selectedCustomer = customers.find((c) => String(c.id) === value);
  const isCredit = value !== "cash" && value !== "";
  const isFreeTextCredit = value === "credit-manual";

  // Auto-focus search input when dialog opens
  useEffect(() => {
    if (dialogOpen) {
      setTimeout(() => searchRef.current?.focus(), 50);
    } else {
      setSearch("");
    }
  }, [dialogOpen]);

  const filteredCustomers = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return customers;
    const qClean = q.startsWith("#") ? q.slice(1).trim() : q;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.phone && c.phone.includes(q)) ||
        String(c.id).includes(q) ||
        (qClean ? String(c.id).includes(qClean) : false),
    );
  }, [customers, search]);

  function selectCustomer(id: number | string) {
    onValueChange(String(id));
    onCustomerNameChange("");
    setDialogOpen(false);
  }

  function selectCash() {
    onValueChange("cash");
    onCustomerNameChange("");
    setDialogOpen(false);
  }

  function selectFreeText() {
    onValueChange("credit-manual");
    setDialogOpen(false);
  }

  // Trigger button label
  const triggerLabel = (() => {
    if (value === "cash" || value === "") {
      return (
        <span className="flex items-center gap-2">
          <Banknote className="h-4 w-4 text-green-500" />
          بيع نقدي
        </span>
      );
    }
    if (isFreeTextCredit) {
      return (
        <span className="flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-primary" />
          آجل — عميل غير مسجل
        </span>
      );
    }
    if (selectedCustomer) {
      return (
        <span className="flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-primary" />
          <span className="truncate">{selectedCustomer.name}</span>
        </span>
      );
    }
    return (
      <span className="flex items-center gap-2">
        <Banknote className="h-4 w-4 text-green-500" />
        بيع نقدي
      </span>
    );
  })();

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium flex items-center gap-2">
        <User className="h-4 w-4" />
        نوع البيع
      </label>

      {/* Trigger button */}
      <Button
        variant="outline"
        className="w-full justify-between"
        onClick={() => setDialogOpen(true)}
        type="button"
      >
        {triggerLabel}
        <Search className="mr-2 h-4 w-4 shrink-0 opacity-40" />
      </Button>

      {/* Credit badge */}
      {isCredit && (
        <Badge variant="outline" className="w-full justify-center py-1">
          <CreditCard className="h-3 w-3 ml-1" />
          بيع آجل - سعر الآجل
        </Badge>
      )}

      {/* Optional customer name — shown for BOTH cash and free-text credit */}
      {(value === "cash" || value === "" || isFreeTextCredit) && (
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">
            اسم العميل (اختياري)
          </label>
          <Input
            placeholder="أدخل اسم العميل..."
            value={customerName}
            onChange={(e) => onCustomerNameChange(e.target.value)}
            className="h-8 text-sm"
          />
        </div>
      )}

      {/* Customer picker dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          className="max-w-md p-0 gap-0 overflow-hidden"
          style={{ maxHeight: "85vh" }}
        >
          <DialogHeader className="px-4 pt-4 pb-2 border-b">
            <DialogTitle className="text-base flex items-center gap-2">
              <User className="h-4 w-4" />
              اختر العميل أو نوع البيع
            </DialogTitle>
          </DialogHeader>

          {/* Search */}
          <div className="px-4 py-3 border-b">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                ref={searchRef}
                placeholder="ابحث باسم العميل أو رقم العميل أو الهاتف..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pr-9 h-9"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Scrollable list */}
          <div className="overflow-y-auto" style={{ maxHeight: "55vh" }}>
            {/* Fixed options (only show when not searching) */}
            {!search && (
              <div className="border-b">
                {/* Cash option */}
                <button
                  onClick={selectCash}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 text-sm transition-colors text-right hover:bg-muted/60",
                    (value === "cash" || value === "") && "bg-muted",
                  )}
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100 shrink-0">
                    <Banknote className="h-4 w-4 text-green-600" />
                  </div>
                  <div className="flex-1 text-right">
                    <p className="font-medium">بيع نقدي</p>
                    <p className="text-xs text-muted-foreground">سعر النقد</p>
                  </div>
                  {(value === "cash" || value === "") && (
                    <Check className="h-4 w-4 text-primary shrink-0" />
                  )}
                </button>

                {/* Unregistered credit option */}
                <button
                  onClick={selectFreeText}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 text-sm transition-colors text-right hover:bg-muted/60",
                    isFreeTextCredit && "bg-muted",
                  )}
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 shrink-0">
                    <CreditCard className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1 text-right">
                    <p className="font-medium">آجل — عميل غير مسجل</p>
                    <p className="text-xs text-muted-foreground">سعر الآجل</p>
                  </div>
                  {isFreeTextCredit && (
                    <Check className="h-4 w-4 text-primary shrink-0" />
                  )}
                </button>
              </div>
            )}

            {/* Customers list */}
            {filteredCustomers.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">
                لا يوجد عملاء مطابقين
              </div>
            ) : (
              <div>
                {!search && (
                  <p className="px-4 pt-3 pb-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    العملاء — بيع آجل
                  </p>
                )}
                {filteredCustomers.map((customer) => (
                  <button
                    key={customer.id}
                    onClick={() => selectCustomer(customer.id)}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 text-sm transition-colors text-right hover:bg-muted/60",
                      value === String(customer.id) && "bg-muted",
                    )}
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-100 shrink-0">
                      <User className="h-4 w-4 text-orange-600" />
                    </div>
                    <div className="flex-1 text-right min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium truncate">{customer.name}</p>
                        <span className="font-mono text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded shrink-0">
                          {customer.id}
                        </span>
                      </div>
                      {customer.phone && (
                        <p className="text-xs text-muted-foreground truncate">
                          {customer.phone}
                        </p>
                      )}
                    </div>
                    {value === String(customer.id) && (
                      <Check className="h-4 w-4 text-primary shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
