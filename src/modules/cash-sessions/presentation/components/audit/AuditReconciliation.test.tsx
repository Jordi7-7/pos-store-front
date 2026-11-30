import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createFormatters } from '@/shared/presentation/formatting/formatters';
import { PaymentMethodType } from '@/shared/domain/enums/payments';
import { CashSessionDifferenceStatus, CashSessionStatus } from '../../../domain/enums';
import type { CashSessionDetailsEntity } from '../../../domain/entities/cash-session.entity';
import { toCashSessionDetailsVM } from '../../view-models/cash-session.vm';
import { AuditReconciliation } from './AuditReconciliation';

const mxn = createFormatters({ currencyCode: 'MXN', locale: 'es-MX', timezone: 'America/Mexico_City' });

/** Se cobraron 100 (70 en efectivo y 30 con tarjeta) y se devolvieron 25. */
const entity: CashSessionDetailsEntity = {
  session: {
    id: 's1', openingBalance: 50, closingBalance: null, expectedBalance: 95, difference: null, differenceStatus: CashSessionDifferenceStatus.PENDING,
    status: CashSessionStatus.OPEN, isClosed: false, openedAt: '2026-11-26T16:00:00Z', closedAt: null, openedByName: 'Cajero', branchName: 'Centro',
    branchAddress: '', cashRegisterName: 'Caja 1', cashRegisterCode: '1', totalSales: 75,
  },
  kpis: {
    grossSales: 100, netSales: 75, cashSales: 70, cardSales: 30, totalExpenses: 0, totalRefunds: 25, cashRefunds: 25, salesCount: 2, expensesCount: 0, refundsCount: 1, exchanges: { count: 0, charged: 0, returned: 0 },
    methods: [
      { code: 'EFECTIVO', name: 'Efectivo', type: PaymentMethodType.CASH, sales: 70, refunds: 25 },
      { code: 'TARJETA', name: 'Tarjeta', type: PaymentMethodType.CARD, sales: 30, refunds: 0 },
    ],
  },
  sales: [],
  expenses: [],
  refunds: [],
  exchanges: [],
};

describe('resumen de ventas del arqueo', () => {
  it('muestra lo cobrado, lo devuelto y el neto, en ese orden: las cifras suman', () => {
    render(<AuditReconciliation details={toCashSessionDetailsVM(entity, mxn)} />);

    const summary = screen.getByLabelText('Resumen de ventas');
    expect(summary.textContent).toMatch(/Efectivo\$70\.00Tarjeta\$30\.00Devoluciones-\$25\.00Ventas netas\$75\.00/);
  });

  it('lo devuelto en cambios va aparte de las devoluciones y las cifras siguen sumando', () => {
    // De los 25 devueltos, 15 fueron en una devolución y 10 en un cambio
    const mixed = { ...entity, kpis: { ...entity.kpis, exchanges: { count: 2, charged: 0, returned: 10 } } };
    render(<AuditReconciliation details={toCashSessionDetailsVM(mixed, mxn)} />);

    expect(screen.getByLabelText('Resumen de ventas').textContent).toMatch(/Efectivo\$70\.00Tarjeta\$30\.00Devoluciones-\$15\.00Devuelto en cambios-\$10\.00Ventas netas\$75\.00Cambios de prenda2/);
  });
});
