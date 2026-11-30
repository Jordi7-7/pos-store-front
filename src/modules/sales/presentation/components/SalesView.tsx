import React, { useState } from 'react';
import { Calendar as CalendarIcon, Loader2, Receipt, Printer } from 'lucide-react';
import { format } from 'date-fns';
import { type DateRange } from 'react-day-picker';
import { usePaginatedSales } from '../hooks/useSalesList';
import { usePaymentMethods } from '@/modules/payment-methods';
import { SaleDetailModal } from './SaleDetailModal';
import { ThermalTicketModal, type TicketSaleData } from '../../../printing/presentation/components/ThermalTicketModal';
import { useSaleByInvoice } from '../hooks/useSaleDetail';
import { toTicketSaleData } from '../view-models/sale.vm';
import { SaleOutcomeBadges } from '@/shared/presentation/components/SaleOutcomeBadges';
import { useFormatters } from '@/modules/auth/presentation/hooks/useFormatters';
import { useTenant } from '@/modules/auth/presentation/hooks/useSession';
import { useLayoutContext } from '@/providers/LayoutContext';
import { PaginationControls } from '@/shared/presentation/components/PaginationControls';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Field } from '@/components/ui/field';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { requireDateRange, type RequiredDateSpan } from '@/shared/domain/rules/date-range';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/shared/presentation/components/PageHeader';

export const SalesView: React.FC = () => {
  const { selectedBranchId } = useLayoutContext();
  const [dateRange, setDateRange] = useState<RequiredDateSpan>({
    from: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    to: new Date(),
  });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [selectedInvoice, setSelectedInvoice] = useState<string>();
  const [ticketSaleData, setTicketSaleData] = useState<TicketSaleData | null>(null);
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [printingInvoice, setPrintingInvoice] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState('');
  const { methods } = usePaymentMethods();

  const { fetchSale } = useSaleByInvoice();
  const publicTenant = useTenant();
  const fmt = useFormatters();
  const startDate = dateRange?.from ? format(dateRange.from, 'yyyy-MM-dd') : undefined;
  const endDate = dateRange?.to ? format(dateRange.to, 'yyyy-MM-dd') : undefined;
  const isAllBranches = !selectedBranchId;
  const { sales, meta, isLoading } = usePaginatedSales({
    startDate,
    endDate,
    page,
    limit,
    branchId: selectedBranchId || undefined,
    paymentMethod: paymentMethod || undefined,
  });

  const updateDateRange = (range: DateRange | undefined) => {
    setDateRange((current) => requireDateRange(range, current));
    setPage(1);
  };

  const handlePrintDirect = async (e: React.MouseEvent, invoiceNumber: string) => {
    e.stopPropagation();
    try {
      setPrintingInvoice(invoiceNumber);
      const detail = await fetchSale(invoiceNumber);
      if (detail) {
        setTicketSaleData(toTicketSaleData(detail, fmt));
        setIsTicketModalOpen(true);
      }
    } catch (err) {
      console.error('Error fetching sale for ticket reprint:', err);
    } finally {
      setPrintingInvoice(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Ventas" description="Consulta las ventas registradas en el período seleccionado." />

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <CardTitle className="text-sm font-bold flex items-center gap-2"><Receipt className="w-4 h-4 text-primary" />Historial de ventas</CardTitle>
            <div className="flex flex-wrap items-end gap-3">
            <select
              aria-label="Método de pago"
              value={paymentMethod}
              onChange={(e) => {
                setPaymentMethod(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-lg border border-border-card bg-bg-card px-3 text-[13px] text-secondary"
            >
              <option value="">Todos los métodos</option>
              {methods.map((method) => (
                <option key={method.code} value={method.code}>{method.name}</option>
              ))}
            </select>
            <Field className="w-64">
              <Popover>
                <PopoverTrigger render={
                  <Button
                    variant="outline"
                    id="sales-date-picker-range"
                    className="w-full justify-start px-3 py-2 text-xs font-semibold bg-bg-dark border border-border-card rounded-xl h-9 hover:bg-muted text-secondary"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4 text-neutral" />
                    {dateRange?.from ? (
                      dateRange.to ? `${format(dateRange.from, 'dd/MM/yyyy')} - ${format(dateRange.to, 'dd/MM/yyyy')}` : format(dateRange.from, 'dd/MM/yyyy')
                    ) : <span>Selecciona un rango</span>}
                  </Button>
                } />
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="range"
                    defaultMonth={dateRange?.from}
                    selected={dateRange}
                    onSelect={updateDateRange}
                    numberOfMonths={2}
                  />
                </PopoverContent>
              </Popover>
            </Field>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <PaginationControls meta={meta} onPageChange={setPage} onLimitChange={(nextLimit) => { setLimit(nextLimit); setPage(1); }} />
          {isLoading ? (
            <div className="py-16 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
          ) : sales.length === 0 ? (
            <div className="py-16 text-center text-sm text-muted-foreground">No hay ventas en el período seleccionado.</div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-muted/50 border-b border-border">
                    <th className="p-3">Factura</th>
                    <th className="p-3">Fecha</th>
                    {isAllBranches && <th className="p-3">Sucursal</th>}
                    <th className="p-3">Cliente</th>
                    <th className="p-3 text-right">Total</th>
                    <th className="p-3">Estado</th>
                    <th className="p-3 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {sales.map((sale) => (
                    <tr
                      key={sale.id}
                      onClick={() => sale.invoiceNumber && setSelectedInvoice(sale.invoiceNumber)}
                      className="border-b border-border/60 last:border-0 hover:bg-muted/30 cursor-pointer"
                    >
                      <td className="p-3 font-mono font-semibold text-primary">{sale.invoiceNumber}</td>
                      <td className="p-3 text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <CalendarIcon className="w-3.5 h-3.5" />
                          {sale.dateFormatted}
                        </span>
                      </td>
                      {isAllBranches && (
                        <td className="p-3 font-medium text-foreground">
                          <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md bg-muted border border-border">
                            {sale.branchName}
                          </span>
                        </td>
                      )}
                      <td className="p-3">{sale.customerName}</td>
                      <td className="p-3 text-right font-mono font-bold">{sale.totalFormatted}</td>
                      <td className="p-3">
                        <SaleOutcomeBadges status={sale.status} units={sale.units} fromExchange={sale.fromExchange} />
                      </td>
                      <td className="p-3 text-right">
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          title="Imprimir ticket"
                          disabled={printingInvoice === sale.invoiceNumber}
                          onClick={(e) => handlePrintDirect(e, sale.invoiceNumber)}
                          className="hover:bg-primary/10 hover:text-primary transition-colors cursor-pointer"
                        >
                          {printingInvoice === sale.invoiceNumber ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Printer className="w-3.5 h-3.5" />
                          )}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <SaleDetailModal invoiceNumber={selectedInvoice} isOpen={!!selectedInvoice} onClose={() => setSelectedInvoice(undefined)} />

      {isTicketModalOpen && (
        <ThermalTicketModal
          isOpen={isTicketModalOpen}
          onClose={() => {
            setIsTicketModalOpen(false);
            setTicketSaleData(null);
          }}
          saleData={ticketSaleData}
          tenantRuc={publicTenant?.ruc || ''}
        />
      )}
    </div>
  );
};

export default SalesView;