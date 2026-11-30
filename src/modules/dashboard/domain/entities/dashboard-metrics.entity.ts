import type { PaymentMethodType } from '@/shared/domain/enums/payments';

/** Métricas del panel: solo datos; los importes y porcentajes se escriben al mostrarlos. */

export interface DashboardMetrics {
  today: {
    totalSales: number;
    itemsCount: number;
    netSales?: number;
    netItemsCount?: number;
    refunds?: {
      totalRefunded: number;
      itemsCount: number;
      count: number;
    };
    /** Cambios de prenda, aparte de las devoluciones; un servidor anterior no los manda. */
    exchanges?: {
      count: number;
      itemsCount: number;
      charged: number;
      returned: number;
    };
  };
  paymentMethods: {
    total: number;
    cash: {
      amount: number;
      percentage: number;
    };
    card: {
      amount: number;
      percentage: number;
    };
    /** Cada método con ventas; un servidor anterior no lo manda. */
    methods?: Array<{ code: string; name: string; type: PaymentMethodType; amount: number; percentage: number }>;
  };
  topProducts: Array<{
    variantId: string;
    productName: string;
    sku: string;
    imageUrl: string | null;
    quantitySold: number;
  }>;
  lowStockProducts: Array<{
    variantId: string;
    productName: string;
    sku: string;
    stock: number;
  }>;
  yesterdaySoldProducts: Array<{
    variantId: string;
    productName: string;
    sku: string;
    currentStock: number;
  }>;
  weekSummary: {
    totalWeek: number;
    changePercentage: number;
    dailyBreakdown: Array<{
      dayKey: string;
      label: string;
      total: number;
    }>;
  };
}
