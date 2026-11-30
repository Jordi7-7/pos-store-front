import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { formatMoney } from '@/modules/auth/presentation/hooks/useSession';
import { PaymentMethodIcon } from '@/modules/payment-methods';
import { PaymentMethod, PaymentMethodType } from '@/shared/domain/enums/payments';
import type { DashboardMetrics } from '../../domain/entities/dashboard-metrics.entity';

interface PaymentMethodsCardProps {
  data: DashboardMetrics['paymentMethods'];
}

const COLORS = ['#10B981', '#3B82F6', '#8B5CF6', '#F59E0B', '#EC4899', '#14B8A6'];

/** Los métodos que muestra el panel; con un servidor anterior, efectivo y tarjeta. */
function listOf(data: DashboardMetrics['paymentMethods']) {
  const methods = data.methods ?? [
    { code: PaymentMethod.EFECTIVO, name: 'Efectivo', type: PaymentMethodType.CASH, ...data.cash },
    { code: PaymentMethod.TARJETA, name: 'Tarjeta', type: PaymentMethodType.CARD, ...data.card },
  ];
  return methods.map((method, index) => ({ ...method, color: COLORS[index % COLORS.length] }));
}

export const PaymentMethodsCard: React.FC<PaymentMethodsCardProps> = ({ data }) => {
  const methods = listOf(data);
  // La dona solo dibuja lo que entró; un método en negativo (se devolvió más de lo cobrado) sale en la lista
  const collected = methods.filter((m) => m.amount > 0).map((m) => ({ name: m.name, value: m.amount, color: m.color }));
  const hasData = collected.length > 0;
  const slices = hasData ? collected : [{ name: 'Sin ventas', value: 1, color: '#E2E8F0' }];

  return (
    <div className="bg-bg-card border border-border-card rounded-2xl p-4 shadow-sm flex flex-col justify-between h-full">
      <h3 className="text-sm font-bold text-secondary mb-2">Métodos de pago</h3>

      <div className="flex flex-wrap items-center justify-center gap-4 my-auto">
        {/* Donut Chart with Center Text */}
        <div className="relative w-32 h-32 flex items-center justify-center flex-shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={slices} innerRadius={38} outerRadius={54} paddingAngle={hasData ? 3 : 0} dataKey="value" stroke="none">
                {slices.map((slice) => (
                  <Cell key={slice.name} fill={slice.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-1">
            <span className="text-xs font-bold text-neutral">Total</span>
            <span className="text-xs font-black text-secondary tracking-tight truncate max-w-[70px]">{formatMoney(data.total)}</span>
          </div>
        </div>

        {/* Legend / Breakdown */}
        <ul className="flex-1 min-w-[11rem] max-h-40 space-y-2 overflow-y-auto">
          {methods.map((method) => (
            <li key={method.code} className="flex items-center justify-between gap-2 p-2 rounded-xl bg-bg-dark/40 border border-border-card/40">
              <div className="flex min-w-0 items-center gap-2">
                <span className="w-2 h-2 shrink-0 rounded-full" style={{ backgroundColor: method.color }} />
                <PaymentMethodIcon type={method.type} className="w-3 h-3" />
                <span className="truncate text-xs font-medium text-secondary">{method.name}</span>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs font-bold text-secondary">{formatMoney(method.amount)}</p>
                <p className="text-xs text-neutral font-medium">{method.percentage}%</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
