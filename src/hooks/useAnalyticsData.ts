import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

export interface DateRange {
  start: Date;
  end: Date;
  label: string;
}

export interface DailyMetric {
  date: string;
  revenue: number;
  orders: number;
  aov: number;
}

export interface WeeklyMetric {
  week: string;
  revenue: number;
  orders: number;
  aov: number;
}

export interface MonthlyMetric {
  month: string;
  revenue: number;
  orders: number;
  aov: number;
}

export interface CustomerAcquisition {
  date: string;
  newCustomers: number;
  cumulative: number;
}

export interface TopProduct {
  product_name: string;
  revenue: number;
  quantity: number;
  orders: number;
}

export interface StateData {
  state: string;
  revenue: number;
  orders: number;
  customers: number;
}

export interface CLVBucket {
  range: string;
  count: number;
  min: number;
  max: number;
}

export interface CohortRow {
  cohort: string;
  cohortSize: number;
  retention: number[]; // percentage retained per period
}

export interface AnalyticsKPIs {
  totalRevenue: number;
  totalOrders: number;
  avgOrderValue: number;
  totalCustomers: number;
  newCustomers: number;
  repeatRate: number;
  prevRevenue: number;
  prevOrders: number;
  prevAOV: number;
  prevCustomers: number;
}

export interface AnalyticsData {
  kpis: AnalyticsKPIs;
  dailyMetrics: DailyMetric[];
  weeklyMetrics: WeeklyMetric[];
  monthlyMetrics: MonthlyMetric[];
  customerAcquisition: CustomerAcquisition[];
  topProducts: TopProduct[];
  stateData: StateData[];
  clvDistribution: CLVBucket[];
  cohortData: CohortRow[];
  loading: boolean;
  error: string | null;
}

const PRESET_RANGES: DateRange[] = [
  { label: 'Last 7 Days', start: new Date(Date.now() - 7 * 86400000), end: new Date() },
  { label: 'Last 30 Days', start: new Date(Date.now() - 30 * 86400000), end: new Date() },
  { label: 'Last 90 Days', start: new Date(Date.now() - 90 * 86400000), end: new Date() },
  { label: 'Last 6 Months', start: new Date(Date.now() - 180 * 86400000), end: new Date() },
  { label: 'Last 12 Months', start: new Date(Date.now() - 365 * 86400000), end: new Date() },
  { label: 'All Time', start: new Date('2020-01-01'), end: new Date() },
];

export { PRESET_RANGES };

function getDateKey(dateStr: string): string {
  return dateStr.split('T')[0];
}

function getWeekKey(dateStr: string): string {
  const d = new Date(dateStr);
  const startOfWeek = new Date(d);
  startOfWeek.setDate(d.getDate() - d.getDay());
  return startOfWeek.toISOString().split('T')[0];
}

function getMonthKey(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function useAnalyticsData(dateRange: DateRange) {
  const [data, setData] = useState<AnalyticsData>({
    kpis: { totalRevenue: 0, totalOrders: 0, avgOrderValue: 0, totalCustomers: 0, newCustomers: 0, repeatRate: 0, prevRevenue: 0, prevOrders: 0, prevAOV: 0, prevCustomers: 0 },
    dailyMetrics: [],
    weeklyMetrics: [],
    monthlyMetrics: [],
    customerAcquisition: [],
    topProducts: [],
    stateData: [],
    clvDistribution: [],
    cohortData: [],
    loading: true,
    error: null,
  });

  const fetchData = useCallback(async () => {
    setData(prev => ({ ...prev, loading: true, error: null }));

    try {
      const startISO = dateRange.start.toISOString();
      const endISO = dateRange.end.toISOString();

      // Calculate previous period for comparison
      const rangeDuration = dateRange.end.getTime() - dateRange.start.getTime();
      const prevStart = new Date(dateRange.start.getTime() - rangeDuration).toISOString();
      const prevEnd = startISO;

      // Fetch all data in parallel
      const [ordersRes, prevOrdersRes, customersRes, orderItemsRes, allOrdersRes] = await Promise.all([
        supabase.from('ecom_orders').select('id, customer_id, status, total, subtotal, tax, shipping, shipping_address, created_at')
          .gte('created_at', startISO).lte('created_at', endISO)
          .in('status', ['paid', 'shipped', 'delivered']),
        supabase.from('ecom_orders').select('id, customer_id, total, created_at')
          .gte('created_at', prevStart).lt('created_at', startISO)
          .in('status', ['paid', 'shipped', 'delivered']),
        supabase.from('ecom_customers').select('id, email, name, created_at'),
        supabase.from('ecom_order_items').select('id, order_id, product_id, product_name, quantity, unit_price, total'),
        // All orders for cohort/CLV analysis
        supabase.from('ecom_orders').select('id, customer_id, total, created_at, status')
          .in('status', ['paid', 'shipped', 'delivered'])
          .order('created_at', { ascending: true }),
      ]);

      const orders = ordersRes.data || [];
      const prevOrders = prevOrdersRes.data || [];
      const customers = customersRes.data || [];
      const orderItems = orderItemsRes.data || [];
      const allOrders = allOrdersRes.data || [];

      // ---- KPIs ----
      const totalRevenue = orders.reduce((s, o) => s + (o.total || 0), 0);
      const totalOrders = orders.length;
      const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

      const prevTotalRevenue = prevOrders.reduce((s, o) => s + (o.total || 0), 0);
      const prevTotalOrders = prevOrders.length;
      const prevAOV = prevTotalOrders > 0 ? prevTotalRevenue / prevTotalOrders : 0;

      // Customers in range
      const customersInRange = customers.filter(c => c.created_at >= startISO && c.created_at <= endISO);
      const prevCustomersInRange = customers.filter(c => c.created_at >= prevStart && c.created_at < startISO);

      // Repeat purchase rate
      const customerOrderCounts: Record<string, number> = {};
      orders.forEach(o => {
        if (o.customer_id) {
          customerOrderCounts[o.customer_id] = (customerOrderCounts[o.customer_id] || 0) + 1;
        }
      });
      const uniqueCustomers = Object.keys(customerOrderCounts).length;
      const repeatCustomers = Object.values(customerOrderCounts).filter(c => c > 1).length;
      const repeatRate = uniqueCustomers > 0 ? (repeatCustomers / uniqueCustomers) * 100 : 0;

      const kpis: AnalyticsKPIs = {
        totalRevenue,
        totalOrders,
        avgOrderValue,
        totalCustomers: uniqueCustomers,
        newCustomers: customersInRange.length,
        repeatRate,
        prevRevenue: prevTotalRevenue,
        prevOrders: prevTotalOrders,
        prevAOV,
        prevCustomers: prevCustomersInRange.length,
      };

      // ---- Daily Metrics ----
      const dailyMap: Record<string, { revenue: number; orders: number }> = {};
      const dayCount = Math.ceil((dateRange.end.getTime() - dateRange.start.getTime()) / 86400000);
      for (let i = 0; i < Math.min(dayCount, 365); i++) {
        const d = new Date(dateRange.start.getTime() + i * 86400000);
        const key = d.toISOString().split('T')[0];
        dailyMap[key] = { revenue: 0, orders: 0 };
      }
      orders.forEach(o => {
        const key = getDateKey(o.created_at);
        if (dailyMap[key]) {
          dailyMap[key].revenue += o.total || 0;
          dailyMap[key].orders += 1;
        }
      });
      const dailyMetrics: DailyMetric[] = Object.entries(dailyMap).sort().map(([date, d]) => ({
        date,
        revenue: d.revenue,
        orders: d.orders,
        aov: d.orders > 0 ? d.revenue / d.orders : 0,
      }));

      // ---- Weekly Metrics ----
      const weeklyMap: Record<string, { revenue: number; orders: number }> = {};
      orders.forEach(o => {
        const key = getWeekKey(o.created_at);
        if (!weeklyMap[key]) weeklyMap[key] = { revenue: 0, orders: 0 };
        weeklyMap[key].revenue += o.total || 0;
        weeklyMap[key].orders += 1;
      });
      const weeklyMetrics: WeeklyMetric[] = Object.entries(weeklyMap).sort().map(([week, d]) => ({
        week,
        revenue: d.revenue,
        orders: d.orders,
        aov: d.orders > 0 ? d.revenue / d.orders : 0,
      }));

      // ---- Monthly Metrics ----
      const monthlyMap: Record<string, { revenue: number; orders: number }> = {};
      orders.forEach(o => {
        const key = getMonthKey(o.created_at);
        if (!monthlyMap[key]) monthlyMap[key] = { revenue: 0, orders: 0 };
        monthlyMap[key].revenue += o.total || 0;
        monthlyMap[key].orders += 1;
      });
      const monthlyMetrics: MonthlyMetric[] = Object.entries(monthlyMap).sort().map(([month, d]) => ({
        month,
        revenue: d.revenue,
        orders: d.orders,
        aov: d.orders > 0 ? d.revenue / d.orders : 0,
      }));

      // ---- Customer Acquisition ----
      const acqMap: Record<string, number> = {};
      customers.forEach(c => {
        const key = getDateKey(c.created_at);
        if (key >= getDateKey(startISO) && key <= getDateKey(endISO)) {
          acqMap[key] = (acqMap[key] || 0) + 1;
        }
      });
      let cumulative = 0;
      const customerAcquisition: CustomerAcquisition[] = Object.entries(acqMap).sort().map(([date, count]) => {
        cumulative += count;
        return { date, newCustomers: count, cumulative };
      });

      // ---- Top Products ----
      const orderIdsInRange = new Set(orders.map(o => o.id));
      const itemsInRange = orderItems.filter(i => orderIdsInRange.has(i.order_id));
      const productMap: Record<string, { name: string; revenue: number; quantity: number; orderIds: Set<string> }> = {};
      itemsInRange.forEach(item => {
        const key = item.product_name || item.product_id;
        if (!productMap[key]) {
          productMap[key] = { name: item.product_name, revenue: 0, quantity: 0, orderIds: new Set() };
        }
        productMap[key].revenue += item.total || 0;
        productMap[key].quantity += item.quantity || 0;
        productMap[key].orderIds.add(item.order_id);
      });
      const topProducts: TopProduct[] = Object.values(productMap)
        .map(p => ({ product_name: p.name, revenue: p.revenue, quantity: p.quantity, orders: p.orderIds.size }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10);

      // ---- Geographic (State) Data ----
      const stateMap: Record<string, { revenue: number; orders: number; customerIds: Set<string> }> = {};
      orders.forEach(o => {
        const state = o.shipping_address?.state || o.shipping_address?.region || '';
        if (!state) return;
        const stateUpper = state.toUpperCase().trim();
        if (!stateMap[stateUpper]) stateMap[stateUpper] = { revenue: 0, orders: 0, customerIds: new Set() };
        stateMap[stateUpper].revenue += o.total || 0;
        stateMap[stateUpper].orders += 1;
        if (o.customer_id) stateMap[stateUpper].customerIds.add(o.customer_id);
      });
      const stateData: StateData[] = Object.entries(stateMap)
        .map(([state, d]) => ({ state, revenue: d.revenue, orders: d.orders, customers: d.customerIds.size }))
        .sort((a, b) => b.revenue - a.revenue);

      // ---- CLV Distribution ----
      const clvMap: Record<string, number> = {};
      allOrders.forEach(o => {
        if (o.customer_id) {
          clvMap[o.customer_id] = (clvMap[o.customer_id] || 0) + (o.total || 0);
        }
      });
      const clvValues = Object.values(clvMap);
      const maxCLV = Math.max(...clvValues, 1);
      const bucketSize = Math.max(Math.ceil(maxCLV / 100 / 10) * 100, 500); // in cents, round to nice number
      const buckets: Record<string, { count: number; min: number; max: number }> = {};
      for (let i = 0; i * bucketSize < maxCLV + bucketSize; i++) {
        const min = i * bucketSize;
        const max = (i + 1) * bucketSize;
        const label = `$${(min / 100).toFixed(0)}-$${(max / 100).toFixed(0)}`;
        buckets[label] = { count: 0, min, max };
      }
      clvValues.forEach(v => {
        const idx = Math.floor(v / bucketSize);
        const min = idx * bucketSize;
        const max = (idx + 1) * bucketSize;
        const label = `$${(min / 100).toFixed(0)}-$${(max / 100).toFixed(0)}`;
        if (buckets[label]) buckets[label].count += 1;
      });
      const clvDistribution: CLVBucket[] = Object.entries(buckets)
        .map(([range, d]) => ({ range, count: d.count, min: d.min, max: d.max }))
        .filter(b => b.count > 0 || b.min === 0)
        .slice(0, 12);

      // ---- Cohort Retention ----
      // Group customers by first purchase month
      const customerFirstOrder: Record<string, string> = {};
      const customerOrdersByMonth: Record<string, Set<string>> = {};
      allOrders.forEach(o => {
        if (!o.customer_id) return;
        const monthKey = getMonthKey(o.created_at);
        if (!customerFirstOrder[o.customer_id] || monthKey < customerFirstOrder[o.customer_id]) {
          customerFirstOrder[o.customer_id] = monthKey;
        }
        const key = `${o.customer_id}_${monthKey}`;
        if (!customerOrdersByMonth[key]) customerOrdersByMonth[key] = new Set();
        customerOrdersByMonth[key].add(o.id);
      });

      // Build cohorts
      const cohortCustomers: Record<string, Set<string>> = {};
      Object.entries(customerFirstOrder).forEach(([custId, month]) => {
        if (!cohortCustomers[month]) cohortCustomers[month] = new Set();
        cohortCustomers[month].add(custId);
      });

      const sortedCohortMonths = Object.keys(cohortCustomers).sort().slice(-8); // last 8 cohorts
      const allMonths = [...new Set(allOrders.map(o => getMonthKey(o.created_at)))].sort();

      const cohortData: CohortRow[] = sortedCohortMonths.map(cohortMonth => {
        const custIds = cohortCustomers[cohortMonth];
        const cohortSize = custIds.size;
        const cohortMonthIdx = allMonths.indexOf(cohortMonth);
        const retention: number[] = [];

        for (let i = 0; i < Math.min(6, allMonths.length - cohortMonthIdx); i++) {
          const targetMonth = allMonths[cohortMonthIdx + i];
          if (!targetMonth) break;
          let activeCount = 0;
          custIds.forEach(custId => {
            const key = `${custId}_${targetMonth}`;
            if (customerOrdersByMonth[key]) activeCount++;
          });
          retention.push(cohortSize > 0 ? (activeCount / cohortSize) * 100 : 0);
        }

        return {
          cohort: cohortMonth,
          cohortSize,
          retention,
        };
      });

      setData({
        kpis,
        dailyMetrics,
        weeklyMetrics,
        monthlyMetrics,
        customerAcquisition,
        topProducts,
        stateData,
        clvDistribution,
        cohortData,
        loading: false,
        error: null,
      });
    } catch (err: any) {
      console.error('Analytics fetch error:', err);
      setData(prev => ({ ...prev, loading: false, error: err.message || 'Failed to load analytics data' }));
    }
  }, [dateRange.start.getTime(), dateRange.end.getTime()]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { ...data, refetch: fetchData };
}
