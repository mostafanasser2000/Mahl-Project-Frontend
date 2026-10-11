interface ReturnItem {
  id?: number | string;
  product_id?: number | string | null;
  product_name: string;
  quantity: number;
  price: number;
}

interface ReturnTransaction {
  id?: number | string;
  created_at: string;
  total_refund: number;
  items: ReturnItem[];
}

interface InvoiceItem {
  quantity: number;
  price: number;
  cost?: number;
  product_id?: number | string | null;
  product: { name: string; barcode?: string | null } | null;
}

interface Invoice {
  id: number | string;
  created_at: string;
  total_amount: number;
  is_credit: boolean;
  payment_status?: string;
  customer: { name: string; phone?: string | null } | null;
  customer_name: string | null;
  down_payment?: number;
  invoice_items: InvoiceItem[];
  returns?: ReturnTransaction[];
}

function fmtNum(amount: number) {
  return amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function fmtDateShort(dateStr: string) {
  const d = new Date(dateStr);
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function printInvoice(invoice: Invoice) {
  const customerName = invoice.customer?.name || invoice.customer_name || "";
  const rawId = String(invoice.id || "");
  const numericId = rawId.replace(/[^0-9]/g, "");
  const invoiceNumberStr = `INV-${numericId.padStart(4, "0")}`;

  // Map returned quantities by product_id and product_name
  const returnedByProductId = new Map<number | string, number>();
  const returnedByProductName = new Map<string, number>();

  if (invoice.returns && invoice.returns.length > 0) {
    for (const r of invoice.returns) {
      if (r.items && Array.isArray(r.items)) {
        for (const rItem of r.items) {
          if (rItem.product_id) {
            returnedByProductId.set(
              rItem.product_id,
              (returnedByProductId.get(rItem.product_id) || 0) +
                (rItem.quantity || 0),
            );
          }
          if (rItem.product_name) {
            returnedByProductName.set(
              rItem.product_name,
              (returnedByProductName.get(rItem.product_name) || 0) +
                (rItem.quantity || 0),
            );
          }
        }
      }
    }
  }

  let totalInvoiceNetSum = 0;
  const validRows: string[] = [];

  for (const item of invoice.invoice_items) {
    const name = item.product?.name || "منتج محذوف";
    let returnedQty = 0;
    if (item.product_id && returnedByProductId.has(item.product_id)) {
      returnedQty = returnedByProductId.get(item.product_id)!;
    } else if (returnedByProductName.has(name)) {
      returnedQty = returnedByProductName.get(name)!;
    }

    const netQty = item.quantity - returnedQty;
    if (netQty <= 0) continue;

    const lineTotal = item.price * netQty;
    totalInvoiceNetSum += lineTotal;

    const barcode = item.product?.barcode || "-";
    validRows.push(`
        <tr>
          <td class="col-product">${name}</td>
          <td style="width: 20%; font-family: monospace;">${barcode}</td>
          <td style="width: 15%;">${netQty}</td>
          <td style="width: 15%;">${fmtNum(item.price)}</td>
          <td style="width: 15%;">${fmtNum(lineTotal)}</td>
        </tr>`);
  }

  const itemsRows = validRows.join("");

  const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>فاتورة_${invoice.id}</title>
  <style>
    @page {
      size: auto;
      margin: 10mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: Arial, 'Segoe UI', Tahoma, sans-serif;
      font-size: 13px;
      color: #000000;
      background: #ffffff;
      direction: rtl;
    }

    /* Screen action bar */
    .action-bar {
      max-width: 520px;
      margin: 10px auto 16px auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #000000;
      color: #ffffff;
      padding: 8px 16px;
      border-radius: 6px;
      font-size: 13px;
    }
    .action-btn {
      background: #ffffff;
      color: #000000;
      border: 1px solid #000000;
      padding: 6px 14px;
      border-radius: 4px;
      font-weight: bold;
      cursor: pointer;
    }
    .action-btn.secondary {
      background: #333333;
      color: #ffffff;
      border: none;
      margin-right: 6px;
    }

    .invoice-card {
      max-width: 520px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #000000;
      padding: 24px;
    }

    .store-header {
      text-align: center;
      border-bottom: 2px solid #000000;
      padding-bottom: 12px;
      margin-bottom: 16px;
    }
    .store-name {
      font-size: 22px;
      font-weight: 900;
      color: #000000;
      margin-bottom: 4px;
    }
    .invoice-subtitle {
      font-size: 15px;
      font-weight: 700;
      color: #000000;
    }

    .meta-table {
      width: 100%;
      margin-bottom: 16px;
      border-collapse: collapse;
    }
    .meta-table td {
      padding: 4px 0;
      font-size: 13px;
      color: #000000;
    }
    .meta-label {
      font-weight: 800;
    }
    .meta-val {
      font-weight: 600;
    }

    .items-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 16px;
    }
    .items-table th {
      border: 1px solid #000000;
      padding: 8px 6px;
      font-weight: 800;
      font-size: 13px;
      text-align: center;
      background: #ffffff;
      color: #000000;
    }
    .items-table td {
      border: 1px solid #000000;
      padding: 8px 6px;
      font-size: 13px;
      font-weight: 600;
      text-align: center;
      color: #000000;
    }
    .col-product {
      text-align: right !important;
      padding-right: 8px !important;
      font-weight: 700 !important;
    }

    .totals-table {
      width: 100%;
      border-collapse: collapse;
    }
    .totals-table td {
      padding: 7px 8px;
      font-size: 13px;
      font-weight: 700;
      border: 1px solid #000000;
      color: #000000;
    }
    .tfoot-label {
      text-align: right;
      font-weight: 800;
    }
    .tfoot-val {
      text-align: center;
      width: 30%;
      font-weight: 900;
    }
    .grand-row td {
      font-size: 15px;
      font-weight: 900;
      border-top: 2px solid #000000;
    }

    .footer-note {
      text-align: center;
      margin-top: 20px;
      padding-top: 10px;
      border-top: 1px dashed #000000;
      font-size: 12px;
      font-weight: 700;
      color: #000000;
    }

    @media print {
      body {
        background: #ffffff !important;
        padding: 0 !important;
        margin: 0 !important;
      }
      .no-print {
        display: none !important;
      }
      .invoice-card {
        border: none !important;
        padding: 0 !important;
        margin: 0 !important;
        max-width: 100% !important;
        box-shadow: none !important;
      }
    }
  </style>
</head>
<body>

  <div class="action-bar no-print">
    <span>معاينة الفاتورة قبل الطباعة</span>
    <div>
      <button class="action-btn" onclick="window.print()">طباعة / حفظ PDF</button>
      <button class="action-btn secondary" onclick="window.close()">إغلاق</button>
    </div>
  </div>

  <div class="invoice-card">
    <div class="store-header">
      <div class="store-name">النور للأدوات المنزلية</div>
      <div class="invoice-subtitle">فاتورة شراء</div>
    </div>

    <table class="meta-table">
      <tr>
        <td style="width: 50%;">
          <span class="meta-label">رقم الفاتورة:</span>
          <span class="meta-val">${invoiceNumberStr}</span>
        </td>
        <td style="width: 50%; text-align: left;">
          <span class="meta-label">التاريخ:</span>
          <span class="meta-val">${fmtDateShort(invoice.created_at)}</span>
        </td>
      </tr>
      ${
        customerName
          ? `
      <tr>
        <td colspan="2">
          <span class="meta-label">العميل:</span>
          <span class="meta-val">${customerName}</span>
        </td>
      </tr>`
          : ""
      }
    </table>

    <table class="items-table">
      <thead>
        <tr>
          <th style="width: 35%;">المنتج</th>
          <th style="width: 20%;">الباركود</th>
          <th style="width: 15%;">الكمية</th>
          <th style="width: 15%;">السعر</th>
          <th style="width: 15%;">الإجمالي</th>
        </tr>
      </thead>
      <tbody>
        ${itemsRows}
      </tbody>
    </table>

    <table class="totals-table">
      <tr class="grand-row">
        <td class="tfoot-label">الإجمالي الكلي</td>
        <td class="tfoot-val">${fmtNum(totalInvoiceNetSum)} ج.م</td>
      </tr>
    </table>

    <div class="footer-note">
      شكراً لتعاملكم مع النور للأدوات المنزلية
    </div>
  </div>

  <script>
    window.onload = () => {
      setTimeout(() => {
        window.print();
      }, 300);
    };
  <\/script>
</body>
</html>`;

  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(html);
  win.document.close();
}
