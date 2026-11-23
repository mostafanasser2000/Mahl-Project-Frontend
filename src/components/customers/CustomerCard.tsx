import { Phone } from "lucide-react";
import { AR, formatCurrency } from "@/lib/constants";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Customer } from "@/hooks/useCustomers";

interface CustomerCardProps {
  customer: Customer;
  onClick: () => void;
  index: number;
}

export function CustomerCard({ customer, onClick, index }: CustomerCardProps) {
  return (
    <Card
      className="cursor-pointer transition-all hover:shadow-md hover:-translate-y-0.5 animate-fade-in stagger-item"
      style={{ animationDelay: `${index * 0.05}s` }}
      onClick={onClick}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary font-bold">
              {customer.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold">{customer.name}</h3>
                <span className="font-mono text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                  {customer.id}
                </span>
              </div>
              {(customer.ledger_page || customer.ledger_type) && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  دفتر: {customer.ledger_type || "الجديد"}
                  {customer.ledger_page ? ` (صفحة ${customer.ledger_page})` : ""}
                </p>
              )}
              {customer.phone && (
                <p className="flex items-center gap-1 text-sm text-muted-foreground mt-0.5">
                  <Phone className="h-3 w-3" />
                  {customer.phone}
                </p>
              )}
            </div>
          </div>
        </div>

        <Separator className="my-4" />

        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">
            {AR.customers.currentDebt}
          </span>
          {customer.total_debt > 0 ? (
            <span className="text-lg font-bold text-debt">
              {formatCurrency(customer.total_debt)}
            </span>
          ) : (
            <Badge variant="secondary" className="bg-success/10 text-success">
              {AR.customers.noDebt}
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
