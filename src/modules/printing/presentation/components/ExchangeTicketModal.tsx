import React, { useCallback } from 'react';
import { buildExchangeReceiptBytes, type TicketOptions } from '../../infrastructure/escpos/escpos-builder';
import type { TicketExchangeData } from '../../domain/entities/ticket';
import { ReceiptPreviewModal, type ReceiptPreviewModalProps } from './ReceiptPreviewModal';

type ExchangeTicketModalProps = Pick<ReceiptPreviewModalProps, 'onClose' | 'tenantRuc' | 'returnFocusTo'> & { exchange: TicketExchangeData };

/** Comprobante de un cambio de prenda. */
export const ExchangeTicketModal: React.FC<ExchangeTicketModalProps> = ({ exchange, ...modal }) => {
  const buildBytes = useCallback((options: TicketOptions) => buildExchangeReceiptBytes(exchange, options), [exchange]);
  return (
    <ReceiptPreviewModal {...modal} isOpen title="Comprobante de Cambio" reference={exchange.newInvoiceNumber} fileName={`cambio-${exchange.newInvoiceNumber}`} buildBytes={buildBytes} />
  );
};
