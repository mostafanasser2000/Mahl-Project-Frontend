import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Users } from "lucide-react";
import { AR } from "@/lib/constants";
import { PageHeader } from "@/components/shared/PageHeader";
import { SearchInput } from "@/components/shared/SearchInput";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { CustomerTable } from "@/components/customers/CustomerTable";
import { CustomerDialog } from "@/components/customers/CustomerDialog";
import { OverdueCustomersSection } from "@/components/customers/OverdueCustomersSection";
import {
  useCustomers,
  useCreateCustomer,
  Customer,
  CreateCustomerData,
} from "@/hooks/useCustomers";
import { OverdueCustomer } from "@/hooks/useOverdueCustomers";

const ITEMS_PER_PAGE = 10;

export default function Customers() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [customerDialogOpen, setCustomerDialogOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Queries
  const { data: customers = [], isLoading } = useCustomers();

  // Mutations
  const createCustomer = useCreateCustomer();

  // Filter customers
  const filteredCustomers = customers.filter(
    (customer) =>
      customer.name.toLowerCase().includes(search.toLowerCase()) ||
      customer.phone?.includes(search)
  );

  // Pagination
  const totalPages = Math.ceil(filteredCustomers.length / ITEMS_PER_PAGE);
  const paginatedCustomers = filteredCustomers.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // Handlers
  const handleCreateCustomer = (data: CreateCustomerData & { total_debt?: number }) => {
    createCustomer.mutate(data, {
      onSuccess: () => setCustomerDialogOpen(false),
    });
  };

  const openAddDialog = () => {
    setCustomerDialogOpen(true);
  };

  // Reset to page 1 when search changes
  const handleSearchChange = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleOverdueCustomerClick = (customer: OverdueCustomer) => {
    navigate(`/customers/${customer.id}`);
  };

  const handleCustomerClick = (customer: Customer) => {
    navigate(`/customers/${customer.id}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={AR.customers.title}
        description="إدارة بيانات العملاء والديون والمدفوعات"
        actions={
          <Button onClick={openAddDialog}>
            <Plus className="ml-2 h-4 w-4" />
            {AR.customers.addCustomer}
          </Button>
        }
      />

      <Tabs defaultValue="all" className="w-full" dir="rtl">
        <TabsList className="mb-4 justify-start">
          <TabsTrigger value="all">جميع العملاء</TabsTrigger>
          <TabsTrigger value="overdue">المتأخرين عن السداد</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          <SearchInput
            value={search}
            onChange={handleSearchChange}
            placeholder="ابحث بالاسم أو رقم الهاتف..."
            className="max-w-sm"
          />

          {/* Loading State */}
          {isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Skeleton key={i} className="h-32 w-full" />
              ))}
            </div>
          ) : filteredCustomers.length === 0 ? (
            <EmptyState
              icon={Users}
              title="لا يوجد عملاء"
              description={search ? "لا توجد نتائج للبحث" : "أضف عملاء جدد لتظهر هنا"}
            />
          ) : (
            <>
              <CustomerTable
                customers={paginatedCustomers}
                onCustomerClick={handleCustomerClick}
              />

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-4 flex justify-center">
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          className={
                            currentPage === 1
                              ? "pointer-events-none opacity-50"
                              : "cursor-pointer"
                          }
                        />
                      </PaginationItem>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                        (page) => (
                          <PaginationItem key={page}>
                            <PaginationLink
                              onClick={() => setCurrentPage(page)}
                              isActive={currentPage === page}
                              className="cursor-pointer"
                            >
                              {page}
                            </PaginationLink>
                          </PaginationItem>
                        )
                      )}
                      <PaginationItem>
                        <PaginationNext
                          onClick={() =>
                            setCurrentPage((p) => Math.min(totalPages, p + 1))
                          }
                          className={
                            currentPage === totalPages
                              ? "pointer-events-none opacity-50"
                              : "cursor-pointer"
                          }
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>
              )}
            </>
          )}
        </TabsContent>

        <TabsContent value="overdue">
          <OverdueCustomersSection onCustomerClick={handleOverdueCustomerClick} />
        </TabsContent>
      </Tabs>

      {/* Add Customer Dialog */}
      <CustomerDialog
        open={customerDialogOpen}
        onOpenChange={setCustomerDialogOpen}
        customer={null}
        onSave={handleCreateCustomer}
        isLoading={createCustomer.isPending}
      />
    </div>
  );
}
