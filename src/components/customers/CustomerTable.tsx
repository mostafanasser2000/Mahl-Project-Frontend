import { useNavigate } from "react-router-dom";
import { Phone } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Customer } from "@/hooks/useCustomers";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { AR, formatCurrency, formatDate, formatTime } from "@/lib/constants";
import { CustomerCard } from "./CustomerCard";

interface CustomerTableProps {
  customers: Customer[];
  onCustomerClick?: (customer: Customer) => void;
}

export function CustomerTable({
  customers,
  onCustomerClick,
}: CustomerTableProps) {
  const navigate = useNavigate();

  const handleRowClick = (customer: Customer) => {
    if (onCustomerClick) {
      onCustomerClick(customer);
    } else {
      navigate(`/customers/${customer.id}`);
    }
  };

  return (
    <>
      {/* Mobile Card Layout */}
      <div className="grid gap-4 sm:hidden">
        {customers.map((customer, index) => (
          <CustomerCard
            key={customer.id}
            customer={customer}
            index={index}
            onClick={() => handleRowClick(customer)}
          />
        ))}
      </div>

      {/* Desktop Table Layout */}
      <div
        className="hidden sm:block overflow-x-auto rounded-lg border"
        dir="rtl"
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>رقم العميل</TableHead>
              <TableHead>العميل</TableHead>
              <TableHead>رقم الهاتف</TableHead>
              <TableHead>المبلغ المتبقي</TableHead>
              <TableHead>القسط الشهري</TableHead>
              <TableHead>تاريخ الإنشاء</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {customers.map((customer) => (
              <TableRow
                key={customer.id}
                className="cursor-pointer hover:bg-muted/50"
                onClick={() => handleRowClick(customer)}
              >
                <TableCell className="font-mono font-semibold text-primary">
                  {customer.id}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-bold">
                      {customer.name.charAt(0)}
                    </div>
                    <span className="font-medium">{customer.name}</span>
                  </div>
                </TableCell>
                <TableCell>
                  {customer.phone ? (
                    <span
                      dir="ltr"
                      className="inline-flex items-center gap-1 text-sm text-muted-foreground"
                    >
                      <Phone className="h-3 w-3" />
                      {customer.phone}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell>
                  {customer.total_debt > 0 ? (
                    <span className="font-bold text-debt">
                      {formatCurrency(customer.total_debt)}
                    </span>
                  ) : (
                    <Badge
                      variant="secondary"
                      className="bg-success/10 text-success"
                    >
                      لا يوجد ديون
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  {customer.total_debt > 0 &&
                  customer.monthly_installment > 0 ? (
                    <span className="font-semibold text-primary">
                      {formatCurrency(customer.monthly_installment)} / شهر
                    </span>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell>
                  <span className="text-sm text-muted-foreground">
                    {formatDate(customer.created_at)}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
