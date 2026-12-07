import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Users, Download, Upload } from "lucide-react";
import { AR } from "@/lib/constants";
import { PageHeader } from "@/components/shared/PageHeader";
import { SearchInput } from "@/components/shared/SearchInput";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TablePagination } from "@/components/shared/TablePagination";
import { CustomerTable } from "@/components/customers/CustomerTable";
import { CustomerDialog } from "@/components/customers/CustomerDialog";
import { BatchImportCustomersDialog } from "@/components/customers/BatchImportCustomersDialog";
import { OverdueCustomersSection } from "@/components/customers/OverdueCustomersSection";
import {
  useCustomers,
  useCreateCustomer,
  useBatchImportCustomers,
  Customer,
  CreateCustomerData,
} from "@/hooks/useCustomers";
import { OverdueCustomer } from "@/hooks/useOverdueCustomers";
import { exportToCsv } from "@/lib/exportCsv";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

export default function Customers() {
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const canManage = hasPermission("customers.manage");
  const [search, setSearch] = useState("");
  const [exactMatch, setExactMatch] = useState(false);
  const [customerDialogOpen, setCustomerDialogOpen] = useState(false);
  const [batchImportOpen, setBatchImportOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Queries
  const { data: customers = [], isLoading } = useCustomers();

  // Mutations
  const createCustomer = useCreateCustomer();
  const batchImportCustomers = useBatchImportCustomers();

  // Sort customers sequentially by ID
  const sortedCustomers = [...customers].sort(
    (a, b) => Number(a.id) - Number(b.id),
  );

  // Filter customers
  const filteredCustomers = sortedCustomers.filter((customer) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    const qWithoutHash = q.startsWith("#") ? q.slice(1).trim() : q;
    const isNumeric = /^\d+$/.test(qWithoutHash);

    // If Enter was pressed and query is numeric, match exact customer ID
    if (exactMatch && isNumeric) {
      return customer.id === Number(qWithoutHash);
    }

    // If Enter was pressed and query is non-numeric, match exact name or phone
    if (exactMatch) {
      const exactFound = sortedCustomers.some(
        (c) =>
          c.name.toLowerCase() === q ||
          (c.phone && c.phone === q) ||
          String(c.id) === qWithoutHash,
      );
      if (exactFound) {
        return (
          customer.name.toLowerCase() === q ||
          customer.phone === q ||
          String(customer.id) === qWithoutHash
        );
      }
    }

    return (
      customer.name.toLowerCase().includes(q) ||
      (customer.phone && customer.phone.includes(q)) ||
      String(customer.id).includes(q) ||
      (qWithoutHash ? String(customer.id).includes(qWithoutHash) : false)
    );
  });

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedCustomers = filteredCustomers.slice(
    (safeCurrentPage - 1) * pageSize,
    safeCurrentPage * pageSize,
  );

  // Handlers
  const handleCreateCustomer = (
    data: CreateCustomerData & { total_debt?: number },
  ) => {
    createCustomer.mutate(data, {
      onSuccess: () => setCustomerDialogOpen(false),
    });
  };

  const handleBatchImport = (names: string[]) => {
    batchImportCustomers.mutate(names, {
      onSuccess: () => setBatchImportOpen(false),
    });
  };

  const openAddDialog = () => {
    setCustomerDialogOpen(true);
  };

  // Reset to page 1 when search changes
  const handleSearchChange = (value: string) => {
    setSearch(value);
    setExactMatch(false);
    setCurrentPage(1);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      setExactMatch(true);
      setCurrentPage(1);
    }
  };

  const handleOverdueCustomerClick = (customer: OverdueCustomer) => {
    navigate(`/customers/${customer.id}`);
  };

  const handleCustomerClick = (customer: Customer) => {
    navigate(`/customers/${customer.id}`);
  };

  const handleExportCsv = () => {
    if (filteredCustomers.length === 0) {
      toast.error("لا توجد بيانات عملاء لتصديرها");
      return;
    }

    const headers = [
      "الاسم",
      "إجمالي الدين",
      "نوع الدفتر",
      "رقم الصفحة في الدفتر",
      "رقم الهاتف",
    ];

    const rows = filteredCustomers.map((c) => [
      c.name,
      c.total_debt,
      c.ledger_type || "الجديد",
      c.ledger_page || "",
      c.phone || "",
    ]);

    const todayStr = new Date().toISOString().slice(0, 10);
    exportToCsv(`العملاء_${todayStr}`, headers, rows);
    toast.success(`تم تصدير ${filteredCustomers.length} عميل بنجاح`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={AR.customers.title}
        description="إدارة بيانات العملاء والديون والمدفوعات"
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={handleExportCsv}
              disabled={isLoading || filteredCustomers.length === 0}
            >
              <Download className="ml-2 h-4 w-4" />
              تصدير CSV
            </Button>
            {canManage && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setBatchImportOpen(true)}
                >
                  <Upload className="ml-2 h-4 w-4" />
                  استيراد CSV
                </Button>
                <Button onClick={openAddDialog}>
                  <Plus className="ml-2 h-4 w-4" />
                  {AR.customers.addCustomer}
                </Button>
              </>
            )}
          </div>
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
            onKeyDown={handleSearchKeyDown}
            placeholder="ابحث بالاسم أو رقم العميل أو الهاتف..."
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
              description={
                search ? "لا توجد نتائج للبحث" : "أضف عملاء جدد لتظهر هنا"
              }
            />
          ) : (
            <>
              <CustomerTable
                customers={paginatedCustomers}
                onCustomerClick={handleCustomerClick}
              />

              {/* Pagination */}
              <TablePagination
                currentPage={safeCurrentPage}
                totalPages={totalPages}
                pageSize={pageSize}
                totalItems={filteredCustomers.length}
                onPageChange={setCurrentPage}
                onPageSizeChange={(newSize) => {
                  setPageSize(newSize);
                  setCurrentPage(1);
                }}
                itemLabel="عميل"
              />
            </>
          )}
        </TabsContent>

        <TabsContent value="overdue">
          <OverdueCustomersSection
            onCustomerClick={handleOverdueCustomerClick}
          />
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

      {/* Batch Import Customers Dialog */}
      <BatchImportCustomersDialog
        open={batchImportOpen}
        onOpenChange={setBatchImportOpen}
        onImport={handleBatchImport}
        isLoading={batchImportCustomers.isPending}
      />
    </div>
  );
}
