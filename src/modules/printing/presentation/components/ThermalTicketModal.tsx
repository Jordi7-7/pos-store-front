import React, { useCallback } from 'react';
import { buildSaleReceiptBytes, type TicketOptions } from '../../infrastructure/escpos/escpos-builder';
import type { TicketSaleData } from '../../domain/entities/ticket';
import { ReceiptPreviewModal, type ReceiptPreviewModalProps } from './ReceiptPreviewModal';
export type { TicketSaleData, TicketSaleItem } from '../../domain/entities/ticket';

export type ThermalTicketModalProps = Pick<ReceiptPreviewModalProps, 'isOpen' | 'onClose' | 'tenantRuc' | 'returnFocusTo'> & {
  saleData: TicketSaleData | null;
};

const SaleReceiptModal: React.FC<Omit<ThermalTicketModalProps, 'saleData'> & { saleData: TicketSaleData }> = ({ saleData, ...modal }) => {
  const buildBytes = useCallback((options: TicketOptions) => buildSaleReceiptBytes(saleData, options), [saleData]);
  return <ReceiptPreviewModal {...modal} title="Ticket de Venta" reference={saleData.invoiceNumber} fileName={`ticket-${saleData.invoiceNumber}`} buildBytes={buildBytes} />;
};

/** Ticket de una venta. */
export const ThermalTicketModal: React.FC<ThermalTicketModalProps> = ({ saleData, ...modal }) =>
  saleData ? <SaleReceiptModal {...modal} saleData={saleData} /> : null;

export default ThermalTicketModal;
