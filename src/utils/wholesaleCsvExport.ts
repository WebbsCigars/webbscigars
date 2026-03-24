// Wholesale CSV Export utility
// Generates downloadable CSV files for wholesale orders using the browser Blob API

interface CsvOrder {
  id: string;
  order_number?: string;
  po_number?: string;
  subtotal: number;
  discount: number;
  tax?: number;
  shipping?: number;
  total: number;
  status: string;
  payment_terms?: string;
  payment_status?: string;
  payment_due_date?: string | null;
  notes?: string;
  created_at: string;
}

interface CsvOrderItem {
  id: string;
  product_name: string;
  variant_title?: string;
  sku?: string;
  quantity: number;
  wholesale_price?: number;
  unit_price?: number;
  retail_price?: number;
  total: number;
}

// Escape a value for CSV (handles commas, quotes, newlines)
function escapeCsvValue(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  // If the value contains a comma, quote, or newline, wrap in quotes and escape internal quotes
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

function formatCentsForCsv(cents: number): string {
  return (cents / 100).toFixed(2);
}

function formatDateForCsv(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

// Generate CSV content with one row per line item
// Orders without items get a single row with empty item columns
export function generateOrdersCsv(
  orders: CsvOrder[],
  orderItemsMap: Record<string, CsvOrderItem[]>
): string {
  const headers = [
    'Order Number',
    'PO Number',
    'Order Date',
    'Order Status',
    'Payment Status',
    'Payment Terms',
    'Due Date',
    'Subtotal',
    'Discount',
    'Tax',
    'Shipping',
    'Order Total',
    'Item Product Name',
    'Item Variant',
    'Item SKU',
    'Item Quantity',
    'Item Unit Price',
    'Item Retail Price',
    'Item Line Total',
    'Notes',
  ];

  const rows: string[][] = [];

  for (const order of orders) {
    const items = orderItemsMap[order.id] || [];
    const orderNumber = order.order_number || order.id.slice(0, 8).toUpperCase();
    const orderDate = formatDateForCsv(order.created_at);
    const dueDate = order.payment_due_date ? formatDateForCsv(order.payment_due_date) : '';

    const orderCols = [
      orderNumber,
      order.po_number || '',
      orderDate,
      order.status || '',
      order.payment_status || '',
      order.payment_terms || '',
      dueDate,
      formatCentsForCsv(order.subtotal || 0),
      formatCentsForCsv(order.discount || 0),
      formatCentsForCsv(order.tax || 0),
      formatCentsForCsv(order.shipping || 0),
      formatCentsForCsv(order.total || 0),
    ];

    if (items.length === 0) {
      // Single row with empty item columns
      rows.push([...orderCols, '', '', '', '', '', '', '', order.notes || '']);
    } else {
      items.forEach((item, idx) => {
        const unitPrice = item.wholesale_price || item.unit_price || 0;
        const itemCols = [
          item.product_name || '',
          item.variant_title || '',
          item.sku || '',
          String(item.quantity || 0),
          formatCentsForCsv(unitPrice),
          item.retail_price ? formatCentsForCsv(item.retail_price) : '',
          formatCentsForCsv(item.total || 0),
        ];
        // Only include notes on the first item row
        const notes = idx === 0 ? (order.notes || '') : '';
        rows.push([...orderCols, ...itemCols, notes]);
      });
    }
  }

  // Build CSV string
  const headerLine = headers.map(escapeCsvValue).join(',');
  const dataLines = rows.map(row => row.map(escapeCsvValue).join(','));

  return [headerLine, ...dataLines].join('\r\n');
}

// Generate a summary-only CSV (one row per order, no line items)
export function generateOrdersSummaryCsv(orders: CsvOrder[]): string {
  const headers = [
    'Order Number',
    'PO Number',
    'Order Date',
    'Order Status',
    'Payment Status',
    'Payment Terms',
    'Due Date',
    'Subtotal',
    'Discount',
    'Tax',
    'Shipping',
    'Order Total',
    'Notes',
  ];

  const rows = orders.map(order => {
    const orderNumber = order.order_number || order.id.slice(0, 8).toUpperCase();
    const orderDate = formatDateForCsv(order.created_at);
    const dueDate = order.payment_due_date ? formatDateForCsv(order.payment_due_date) : '';

    return [
      orderNumber,
      order.po_number || '',
      orderDate,
      order.status || '',
      order.payment_status || '',
      order.payment_terms || '',
      dueDate,
      formatCentsForCsv(order.subtotal || 0),
      formatCentsForCsv(order.discount || 0),
      formatCentsForCsv(order.tax || 0),
      formatCentsForCsv(order.shipping || 0),
      formatCentsForCsv(order.total || 0),
      order.notes || '',
    ];
  });

  const headerLine = headers.map(escapeCsvValue).join(',');
  const dataLines = rows.map(row => row.map(escapeCsvValue).join(','));

  return [headerLine, ...dataLines].join('\r\n');
}

// Download a CSV string as a file using the Blob API
export function downloadCsv(csvContent: string, filename: string): void {
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  // Cleanup
  setTimeout(() => {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 100);
}

// Helper to generate a timestamped filename
export function getCsvFilename(prefix: string, count?: number): string {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10); // YYYY-MM-DD
  const countSuffix = count ? `_${count}-orders` : '';
  return `${prefix}${countSuffix}_${dateStr}.csv`;
}
