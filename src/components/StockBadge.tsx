import React from 'react';
import { AlertTriangle, XCircle, CheckCircle } from 'lucide-react';

interface StockBadgeProps {
  product: any;
  selectedVariant?: any;
  size?: 'sm' | 'md' | 'lg';
  showInStock?: boolean;
  className?: string;
}

const LOW_STOCK_THRESHOLD = 5;

export function getStockStatus(product: any, selectedVariant?: any): {
  status: 'in-stock' | 'low-stock' | 'out-of-stock';
  qty: number | null;
  label: string;
} {
  // If a specific variant is selected, check its stock
  if (selectedVariant) {
    if (selectedVariant.inventory_qty == null) {
      return { status: 'in-stock', qty: null, label: 'In Stock' };
    }
    if (selectedVariant.inventory_qty === 0) {
      return { status: 'out-of-stock', qty: 0, label: 'Out of Stock' };
    }
    if (selectedVariant.inventory_qty < LOW_STOCK_THRESHOLD) {
      return { status: 'low-stock', qty: selectedVariant.inventory_qty, label: `Only ${selectedVariant.inventory_qty} left` };
    }
    return { status: 'in-stock', qty: selectedVariant.inventory_qty, label: 'In Stock' };
  }

  // For products with variants, check aggregate stock
  if (product?.variants && product.variants.length > 0) {
    const totalStock = product.variants.reduce((sum: number, v: any) => {
      if (v.inventory_qty == null) return sum + 999; // treat null as in stock
      return sum + v.inventory_qty;
    }, 0);

    const allNull = product.variants.every((v: any) => v.inventory_qty == null);
    if (allNull) return { status: 'in-stock', qty: null, label: 'In Stock' };

    const anyInStock = product.variants.some((v: any) => v.inventory_qty == null || v.inventory_qty > 0);
    if (!anyInStock) return { status: 'out-of-stock', qty: 0, label: 'Out of Stock' };

    // Check if total real stock (non-null) is low
    const realStock = product.variants.reduce((sum: number, v: any) => {
      if (v.inventory_qty == null) return sum;
      return sum + v.inventory_qty;
    }, 0);
    const hasRealStock = product.variants.some((v: any) => v.inventory_qty != null);
    
    if (hasRealStock && realStock < LOW_STOCK_THRESHOLD) {
      return { status: 'low-stock', qty: realStock, label: `Only ${realStock} left` };
    }

    return { status: 'in-stock', qty: hasRealStock ? realStock : null, label: 'In Stock' };
  }

  // Simple product (no variants)
  if (product?.has_variants) return { status: 'in-stock', qty: null, label: 'In Stock' };
  if (product?.inventory_qty == null) return { status: 'in-stock', qty: null, label: 'In Stock' };
  if (product.inventory_qty === 0) return { status: 'out-of-stock', qty: 0, label: 'Out of Stock' };
  if (product.inventory_qty < LOW_STOCK_THRESHOLD) {
    return { status: 'low-stock', qty: product.inventory_qty, label: `Only ${product.inventory_qty} left` };
  }
  return { status: 'in-stock', qty: product.inventory_qty, label: 'In Stock' };
}

const StockBadge: React.FC<StockBadgeProps> = ({
  product,
  selectedVariant,
  size = 'sm',
  showInStock = false,
  className = '',
}) => {
  const { status, label } = getStockStatus(product, selectedVariant);

  // Don't show anything for in-stock unless explicitly requested
  if (status === 'in-stock' && !showInStock) return null;

  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-sm px-3 py-1.5 gap-2',
  };

  const iconSize = size === 'sm' ? 10 : size === 'md' ? 12 : 14;

  if (status === 'out-of-stock') {
    return (
      <span className={`inline-flex items-center font-serif font-bold tracking-wider uppercase rounded ${sizeClasses[size]} bg-red-900/40 text-red-400 border border-red-500/30 ${className}`}>
        <XCircle size={iconSize} />
        Out of Stock
      </span>
    );
  }

  if (status === 'low-stock') {
    return (
      <span className={`inline-flex items-center font-serif font-bold tracking-wider uppercase rounded ${sizeClasses[size]} bg-amber-900/40 text-amber-400 border border-amber-500/30 animate-pulse ${className}`}>
        <AlertTriangle size={iconSize} />
        {label}
      </span>
    );
  }

  // In stock (only shown if showInStock is true)
  return (
    <span className={`inline-flex items-center font-serif font-bold tracking-wider uppercase rounded ${sizeClasses[size]} bg-emerald-900/40 text-emerald-400 border border-emerald-500/30 ${className}`}>
      <CheckCircle size={iconSize} />
      In Stock
    </span>
  );
};

export default StockBadge;
