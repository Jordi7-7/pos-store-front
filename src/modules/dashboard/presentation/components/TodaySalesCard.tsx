import React from 'react';
import { ArrowLeftRight, DollarSign, Package, RotateCcw } from 'lucide-react';
import { formatMoney } from '@/modules/auth/presentation/hooks/useSession';
import type { DashboardMetrics } from '../../domain/entities/dashboard-metrics.entity';

interface TodaySalesCardProps {
  totalSales: number;
  itemsCount: number;
  netSales?: number;
  netItemsCount?: number;
  refunds?: DashboardMetrics['today']['refunds'];
  exchanges?: DashboardMetrics['today']['exchanges'];
}

type Exchanges = NonNullable<DashboardMetrics['today']['exchanges']>;

/** Lo que movieron los cambios: lo pagado encima, lo devuelto, o nada. */
const ExchangeMoney: React.FC<{ exchanges: Exchanges }> = ({ exchanges: { charged, returned } }) => {
  if (charged === 0 && returned === 0) return <span className="font-bold text-indigo-600">Sin diferencia</span>;
  return (
    <>
      {charged > 0 && <span className="font-bold text-indigo-600 block">+{formatMoney(charged)} cobrado</span>}
      {returned > 0 && <span className="font-bold text-indigo-600 block">-{formatMoney(returned)} devuelto</span>}
    </>
  );
};

const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`;

export const TodaySalesCard: React.FC<TodaySalesCardProps> = ({
  totalSales,
  itemsCount,
  netSales,
  netItemsCount,
  refunds,
  exchanges,
}) => {
  const hasRefunds = (refunds?.totalRefunded || 0) > 0;
  const hasExchanges = (exchanges?.count || 0) > 0;
  const effectiveNetSales = netSales !== undefined ? netSales : totalSales;
  // Con algo devuelto (en devoluciones o en cambios) lo neto y lo bruto ya no son lo mismo
  const showsGross = effectiveNetSales !== totalSales;

  const formatCurrency = formatMoney;

  return (
    <div className="bg-bg-card border border-border-card rounded-2xl p-4 shadow-sm flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
        <h3 className="text-sm font-bold text-secondary">Ventas de hoy</h3>
        <div className="flex items-center gap-1.5">
          {hasRefunds && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap px-2 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 border border-amber-500/20">
              {refunds?.count || 1} dev. hoy
            </span>
          )}
          {hasExchanges && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-600 border border-indigo-500/20">
              {plural(exchanges?.count ?? 0, 'cambio', 'cambios')}
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2 my-auto">
        {/* Total Neto o Principal */}
        <div className="p-3 rounded-xl bg-bg-dark/50 border border-border-card/60 flex items-center justify-between">
          <div>
 <p className="text-xs text-neutral font-medium ">
              {showsGross ? 'Venta Neta' : 'Total vendido'}
            </p>
            <p className="text-xl font-black text-secondary tracking-tight">
              {formatCurrency(effectiveNetSales)}
            </p>
            {showsGross && (
              <p className="text-xs text-neutral mt-0.5">
                Bruto: {formatCurrency(totalSales)}
              </p>
            )}
          </div>
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
            <DollarSign className="w-4 h-4" />
          </div>
        </div>

        {/* Breakdown de Devoluciones (si hubo hoy) */}
        {hasRefunds && (
          <div className="px-3 py-2 rounded-xl bg-rose-500/5 border border-rose-500/15 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 text-rose-500 font-medium">
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Devoluciones:</span>
            </div>
            <div className="text-right">
              <span className="font-bold text-rose-500">
                -{formatCurrency(refunds?.totalRefunded || 0)}
              </span>
              <span className="text-xs text-rose-400 block leading-tight">
                {refunds?.itemsCount || 0} {refunds?.itemsCount === 1 ? 'unidad' : 'unidades'} dev.
              </span>
            </div>
          </div>
        )}

        {/* Cambios de prenda: aparte de las devoluciones */}
        {exchanges && hasExchanges && (
          <div aria-label="Cambios de hoy" className="px-3 py-2 rounded-xl bg-indigo-500/5 border border-indigo-500/15 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 text-indigo-600 font-medium">
              <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
              <span>Cambios:</span>
            </div>
            <div className="text-right">
              <ExchangeMoney exchanges={exchanges} />
              <span className="text-xs text-indigo-400 block leading-tight">{plural(exchanges.itemsCount, 'prenda cambiada', 'prendas cambiadas')}</span>
            </div>
          </div>
        )}

        {/* Sold Items Box */}
        <div className="p-2.5 rounded-xl bg-bg-dark/50 border border-border-card/60 flex items-center justify-between">
          <div>
 <p className="text-xs text-neutral font-medium ">
              Productos vendidos
            </p>
            <p className="text-base font-black text-secondary tracking-tight">
              {netItemsCount ?? (itemsCount || 0)} <span className="text-xs font-normal text-neutral">unidades</span>
            </p>
          </div>
          <div className="w-7 h-7 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600">
            <Package className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>
    </div>
  );
};
