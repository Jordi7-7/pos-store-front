import React, { useState } from 'react';
import { Layers } from 'lucide-react';
import { useFormatters } from '@/modules/auth/presentation/hooks/useFormatters';
import type { CashSessionExchangeVM, CashSessionExpenseVM, CashSessionRefundVM, CashSessionSaleVM } from '@/modules/cash-sessions/presentation/view-models/cash-session.vm';
import { SaleStatus } from '@/modules/sales/domain/enums';
import type { ProductSummaryItem } from '@/modules/cash-sessions/domain/rules/closing-summary';

type TabType = 'sales' | 'products' | 'expenses' | 'refunds' | 'exchanges';

/** Desglose de ventas, artículos, gastos, devoluciones y cambios del turno, por pestañas. */
interface ClosingMovementsProps {
  sales: CashSessionSaleVM[];
  expenses: CashSessionExpenseVM[];
  refunds: CashSessionRefundVM[];
  exchanges: CashSessionExchangeVM[];
  productsSummary: ProductSummaryItem[];
}

export const ClosingMovements: React.FC<ClosingMovementsProps> = ({ sales: activeSessionSales, expenses: activeSessionExpenses, refunds: activeSessionRefunds, exchanges, productsSummary }) => {
  const [activeTab, setActiveTab] = useState<TabType>('sales');
  const fmt = useFormatters();

  return (
    <div className="border border-border-card rounded-xl bg-bg-dark/30 p-2.5 space-y-2">
      <div className="flex items-center justify-between border-b border-border-card/60 pb-1.5">
 <span className="text-xs text-neutral font-bold flex items-center gap-1">
          <Layers className="w-3.5 h-3.5 text-primary" /> Desglose de Movimientos
        </span>

        {/* Botones de Pestañas */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('sales')}
            className={`px-2 py-0.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              activeTab === 'sales'
                ? 'bg-primary text-primary-foreground'
                : 'text-neutral hover:text-secondary'
            }`}
          >
            Ventas ({activeSessionSales.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`px-2 py-0.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              activeTab === 'products'
                ? 'bg-primary text-primary-foreground'
                : 'text-neutral hover:text-secondary'
            }`}
          >
            Artículos ({productsSummary.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('expenses')}
            className={`px-2 py-0.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              activeTab === 'expenses'
                ? 'bg-primary text-primary-foreground'
                : 'text-neutral hover:text-secondary'
            }`}
          >
            Gastos ({activeSessionExpenses.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('refunds')}
            className={`px-2 py-0.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              activeTab === 'refunds'
                ? 'bg-primary text-primary-foreground'
                : 'text-neutral hover:text-secondary'
            }`}
          >
            Devoluciones ({activeSessionRefunds.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('exchanges')}
            className={`px-2 py-0.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              activeTab === 'exchanges'
                ? 'bg-primary text-primary-foreground'
                : 'text-neutral hover:text-secondary'
            }`}
          >
            Cambios ({exchanges.length})
          </button>
        </div>
      </div>

      {/* Contenido de cada pestaña */}
      <div className="max-h-36 overflow-y-auto pr-1">

        {/* Pestaña: Ventas */}
        {activeTab === 'sales' && (
          activeSessionSales.length === 0 ? (
            <span className="text-xs text-neutral italic block py-2 text-center">
              Sin ventas en este turno
            </span>
          ) : (
            <div className="space-y-1.5">
              {activeSessionSales.map((sale) => {
                return (
                  <div
                    key={sale.id}
                    className="flex justify-between items-center text-xs border-b border-border-card/40 pb-1 last:border-b-0 last:pb-0 font-mono"
                  >
                    <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      <span className="text-neutral">[{sale.createdAtFormatted}]</span>
                      <span className="text-secondary font-semibold">{sale.invoiceNumber}</span>
                      <span className="text-xs px-1 py-0.2 rounded bg-bg-dark text-neutral border border-border-card">
                        {sale.paymentMethodsLabel}
                      </span>
                      {sale.exchangeNote && <span className="text-xs px-1 rounded bg-indigo-500/10 text-indigo-600 font-sans font-bold">Cambio · {sale.exchangeNote}</span>}
                      {sale.status === SaleStatus.REFUNDED && !sale.exchangeNote && (
                        <span className="text-xs px-1 rounded bg-rose-500/10 text-rose-500 font-sans font-bold">
                          Reembolsada
                        </span>
                      )}
                    </div>
                    <span className="font-bold text-secondary">
                      {sale.totalFormatted}
                    </span>
                  </div>
                );
              })}
            </div>
          )
        )}

        {/* Pestaña: Artículos Vendidos */}
        {activeTab === 'products' && (
          productsSummary.length === 0 ? (
            <span className="text-xs text-neutral italic block py-2 text-center">
              Sin artículos vendidos en este turno
            </span>
          ) : (
            <div className="space-y-1.5">
              {productsSummary.map((prod) => (
                <div
                  key={prod.sku}
                  className="flex justify-between items-center text-xs border-b border-border-card/40 pb-1 last:border-b-0 last:pb-0"
                >
                  <div className="truncate max-w-[280px]">
                    <span className="font-mono font-bold text-primary mr-1.5">{prod.sku}</span>
 <span className="text-secondary ">{prod.name}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 font-mono">
                    <span className="text-neutral text-xs">x{prod.quantity}</span>
                    <span className="font-bold text-secondary">{fmt.money(prod.total)}</span>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* Pestaña: Gastos */}
        {activeTab === 'expenses' && (
          activeSessionExpenses.length === 0 ? (
            <span className="text-xs text-neutral italic block py-2 text-center">
              Sin gastos en este turno
            </span>
          ) : (
            <div className="space-y-1.5">
              {activeSessionExpenses.map((exp) => {
                return (
                  <div
                    key={exp.id}
                    className="flex justify-between items-center text-xs border-b border-border-card/40 pb-1 last:border-b-0 last:pb-0 font-mono"
                  >
                    <div className="truncate max-w-[280px]">
                      <span className="text-neutral mr-1.5">[{exp.createdAtFormatted}]</span>
                      <span className="text-secondary font-sans">{exp.description}</span>
                    </div>
                    <span className="font-bold text-rose-500">
                      {exp.amountFormatted}
                    </span>
                  </div>
                );
              })}
            </div>
          )
        )}

        {/* Pestaña: Cambios */}
        {activeTab === 'exchanges' &&
          (exchanges.length === 0 ? (
            <span className="text-xs text-neutral italic block py-2 text-center">Sin cambios en este turno</span>
          ) : (
            <div className="space-y-1.5">
              {exchanges.map((exchange) => (
                <div key={exchange.id} className="flex justify-between items-center gap-3 text-xs border-b border-border-card/40 pb-1 last:border-b-0 last:pb-0 font-mono">
                  <div className="min-w-0">
                    <span className="text-neutral mr-1.5">[{exchange.createdAtFormatted}]</span>
                    <span className="text-secondary">
                      {exchange.originalInvoiceNumber} → {exchange.newInvoiceNumber}
                    </span>
                  </div>
                  <span className="shrink-0 font-bold text-indigo-600">{exchange.settlement}</span>
                </div>
              ))}
            </div>
          ))}

        {/* Pestaña: Devoluciones */}
        {activeTab === 'refunds' && (
          activeSessionRefunds.length === 0 ? (
            <span className="text-xs text-neutral italic block py-2 text-center">
              Sin devoluciones en este turno
            </span>
          ) : (
            <div className="space-y-1.5">
              {activeSessionRefunds.map((refund) => {
                return (
                  <div
                    key={refund.id}
                    className="flex justify-between items-center text-xs border-b border-border-card/40 pb-1 last:border-b-0 last:pb-0 font-mono"
                  >
                    <div className="min-w-0">
                      <span className="text-neutral mr-1.5">[{refund.createdAtFormatted}]</span>
                      <span className="text-secondary font-sans">{refund.reason || 'Devolución de prendas'}</span>
                      <span className="text-neutral ml-1.5 whitespace-nowrap">· {refund.paymentMethodName}</span>
                    </div>
                    <span className="font-bold text-amber-600">
                      {refund.totalRefundedFormatted}
                    </span>
                  </div>
                );
              })}
            </div>
          )
        )}

      </div>
    </div>
  );
};
