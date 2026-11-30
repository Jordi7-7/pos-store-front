import { numeroALetras } from 'numero-a-letras-es';
import type { ClosingTicketData, TicketExchangeData, TicketFormat, TicketSaleData } from '../../domain/entities/ticket';
import { ticketMoney } from '../../domain/rules/ticket-money';
import { withLeadingMinus } from '@/shared/domain/rules/format-money';
import {
  CALIBRATION_LENGTHS,
  isWideLayout,
  marginToDots,
  resolvePrintLayout,
  type PaperWidth,
  type PrintLayout,
} from '../../domain/rules/print-layout';
import { PaymentMethodType } from '@/shared/domain/enums/payments';

export type { PaperWidth };

export interface EscPosOptions {
  paperWidth?: PaperWidth;
  /** Caracteres por línea (si falta, el estándar del papel: 32 en 58 mm, 48 en 80 mm). */
  columns?: number;
  /** Margen izquierdo en milímetros (0 = sin margen). */
  leftMarginMm?: number;
  /** Líneas en blanco antes del corte. */
  feedLines?: number;
  openDrawer?: boolean;
  cutPaper?: boolean;
  tenantName?: string;
  tenantRuc?: string;
}

/** Los tickets con importes exigen el formato de la tienda: no hay moneda por defecto. */
export type TicketOptions = EscPosOptions & { format: TicketFormat };

/**
 * Generador nativo de comandos ESC/POS en formato Uint8Array sin dependencias externas.
 * Soporta 58 mm y 80 mm con columnas configurables (por defecto 32 y 48) y caracteres en español.
 */
export class EscPosBuilder {
  private buffer: number[] = [];
  private readonly maxCols: number;
  private readonly feedLines: number;

  constructor(paperWidth: PaperWidth = '58mm', layout: Omit<Partial<PrintLayout>, 'paperWidth'> = {}) {
    const resolved = resolvePrintLayout({ paperWidth, ...layout });
    this.maxCols = resolved.columns;
    this.feedLines = resolved.feedLines;
    this.init();
    this.leftMargin(resolved.leftMarginMm);
  }

  /** Margen izquierdo (GS L nL nH), en puntos. Con 0 no se envía nada. */
  private leftMargin(mm: number): void {
    const dots = marginToDots(mm);
    if (dots > 0) this.buffer.push(0x1d, 0x4c, dots & 0xff, (dots >> 8) & 0xff);
  }

  getMaxCols(): number {
    return this.maxCols;
  }

  /** Inicializar impresora (ESC @) */
  init(): this {
    this.buffer.push(0x1b, 0x40);
    return this;
  }

  /** Seleccionar tabla de caracteres Multilingual CP850 (ESC t 2) */
  setCodePage(): this {
    this.buffer.push(0x1b, 0x74, 0x02);
    return this;
  }

  /** Alineación (ESC a n: 0=Left, 1=Center, 2=Right) */
  align(alignment: 'left' | 'center' | 'right'): this {
    const val = alignment === 'center' ? 1 : alignment === 'right' ? 2 : 0;
    this.buffer.push(0x1b, 0x61, val);
    return this;
  }

  /** Modo Negrita (ESC E n) */
  bold(enable: boolean): this {
    this.buffer.push(0x1b, 0x45, enable ? 1 : 0);
    return this;
  }

  /** Tamaño de texto (GS ! n) */
  textSize(width: 1 | 2 = 1, height: 1 | 2 = 1): this {
    const n = ((width - 1) << 4) | (height - 1);
    this.buffer.push(0x1d, 0x21, n);
    return this;
  }

  /** Normaliza texto en español para impresoras térmicas (reemplaza acentos problemáticos) */
  private sanitizeText(text: string): string {
    return text
      .replace(/[áàäâ]/gi, 'a')
      .replace(/[éèëê]/gi, 'e')
      .replace(/[íìïî]/gi, 'i')
      .replace(/[óòöô]/gi, 'o')
      .replace(/[úùüû]/gi, 'u')
      .replace(/ñ/g, 'n')
      .replace(/Ñ/g, 'N');
  }

  /** Escribe una cadena cruda en el buffer seguida de Line Feed (0x0A) */
  private rawLine(clean: string): this {
    for (let i = 0; i < clean.length; i++) {
      this.buffer.push(clean.charCodeAt(i) & 0xff);
    }
    this.buffer.push(0x0a); // Line Feed
    return this;
  }

  /** Escribe texto dividiéndolo limpiamente por palabras si supera el ancho de columna de la impresora */
  wrappedLines(text: string): this {
    const clean = this.sanitizeText(text).trim();
    if (!clean) {
      return this.rawLine('');
    }

    if (clean.length <= this.maxCols) {
      return this.rawLine(clean);
    }

    const words = clean.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      if (!currentLine) {
        currentLine = word;
      } else if (currentLine.length + 1 + word.length <= this.maxCols) {
        currentLine += ' ' + word;
      } else {
        this.rawLine(currentLine);
        currentLine = word;
      }
    }

    if (currentLine) {
      this.rawLine(currentLine);
    }

    return this;
  }

  /** Escribe texto con salto de línea. Si el texto supera el ancho de la impresora, lo divide por palabras */
  line(text: string = ''): this {
    const clean = this.sanitizeText(text);
    if (clean.length > this.maxCols && clean.includes(' ')) {
      return this.wrappedLines(clean);
    }
    return this.rawLine(clean);
  }

  /** Imprime una línea divisoria de guiones de ancho exacto */
  separator(): this {
    return this.line('-'.repeat(this.maxCols));
  }

  /** Imprime dos columnas perfectamente justificadas (izquierda y derecha) */
  row(left: string, right: string, padChar: string = ' '): this {
    const cleanLeft = this.sanitizeText(left);
    const cleanRight = this.sanitizeText(right);
    const totalLen = cleanLeft.length + cleanRight.length;

    if (totalLen >= this.maxCols) {
      // Truncar izquierda para dejar espacio a la derecha
      const maxLeftLen = Math.max(1, this.maxCols - cleanRight.length - 1);
      const truncatedLeft = cleanLeft.substring(0, maxLeftLen);
      const spaces = this.maxCols - (truncatedLeft.length + cleanRight.length);
      return this.line(truncatedLeft + padChar.repeat(Math.max(1, spaces)) + cleanRight);
    }

    const spaces = this.maxCols - totalLen;
    return this.line(cleanLeft + padChar.repeat(spaces) + cleanRight);
  }

  /** Cortar papel (GS V 0) */
  cut(): this {
    for (let i = 0; i < this.feedLines; i++) this.buffer.push(0x0a); // Avanzar antes de cortar
    this.buffer.push(0x1d, 0x56, 0x00);
    return this;
  }

  /** Abrir cajón monedero (ESC p 0 25 250) */
  openCashDrawer(): this {
    this.buffer.push(0x1b, 0x70, 0x00, 0x19, 0xfa);
    return this;
  }

  /** Devuelve el buffer binario final listo para enviar al puerto USB */
  encode(): Uint8Array {
    return new Uint8Array(this.buffer);
  }
}

/**
 * Convierte los datos de una venta en un buffer ESC/POS optimizado.
 */
export function buildSaleReceiptBytes(
  saleData: TicketSaleData,
  options: TicketOptions
): Uint8Array {
  const money = ticketMoney(options.format);
  const width = options.paperWidth || '58mm';
  const builder = new EscPosBuilder(width, options);
  const wide = isWideLayout(builder.getMaxCols());

  // Apertura de cajón monedero si está habilitado
  if (options.openDrawer !== false) {
    builder.openCashDrawer();
  }

  // 1. Encabezado
  builder
    .align('center')
    .bold(true)
    .textSize(1, 2)
    .line(saleData.branchName.toUpperCase())
    .textSize(1, 1);

  if (options.tenantRuc) {
    builder.line(`RFC: ${options.tenantRuc}`);
  }
  if (saleData.branchAddress) {
    builder.line(saleData.branchAddress.toUpperCase());
  }

  builder.bold(false).separator();

  // 2. Metadatos
  builder
    .align('left')
    .row('FOLIO:', saleData.invoiceNumber)
    .row('VENDEDOR:', saleData.userName || '01000001')
    .row('FECHA:', saleData.createdAt)
    .row('CLIENTE:', saleData.clientName)
    .separator();

  // 3. Encabezado de Productos
  builder.bold(true);
  if (wide) {
    builder.row('CANT  DESCRIPCION', 'TOTAL');
  } else {
    builder.row('CANT DESCRIPCION', 'TOTAL');
  }
  builder.bold(false).separator();

  // 4. Lista de Ítems
  saleData.items.forEach((item) => {
    const qty = Number(item.quantity || 1);
    const unitPrice = Number(item.price || 0);
    const totalLinePrice = unitPrice * qty;
    const totalLineDiscount = Number(item.lineDiscount || 0);

    const titleLine = `${item.variantSku ? item.variantSku + ' ' : ''}${item.productName}`.toUpperCase();
    builder.line(titleLine);

    builder.row(` ${qty} x ${money(unitPrice)}`, `${money(totalLinePrice)}`);

    if (totalLineDiscount > 0) {
      const pct = totalLinePrice > 0 ? Math.round((totalLineDiscount / totalLinePrice) * 100) : 0;
      const discountLabel = pct > 0
        ? (qty > 1 ? `   Desc. (-${pct}% x${qty}):` : `   Desc. (-${pct}%):`)
        : (qty > 1 ? `   Desc. Ítem (x${qty}):` : `   Desc. Ítem:`);
      builder.row(discountLabel, `-${money(totalLineDiscount)}`);
    }
  });

  builder.separator();

  // 5. Totales
  const totalPieces = saleData.items.reduce((acc, item) => acc + Number(item.quantity || 0), 0);
  const grossSubtotal = Number(saleData.subtotal || saleData.total);
  const itemsDiscount = Number(saleData.itemsDiscountAmount || 0);
  const globalDiscount = Number(saleData.globalDiscountAmount || 0);
  const totalDiscount = Number(saleData.discountAmount || (itemsDiscount + globalDiscount));
  const totalToPay = Number(saleData.total);

  // Porcentaje del descuento global
  const netSubtotalBase = Math.max(0, grossSubtotal - itemsDiscount);
  const globalPct = netSubtotalBase > 0 && globalDiscount > 0
    ? Math.round((globalDiscount / netSubtotalBase) * 100)
    : 0;
  const globalDescLabel = globalPct > 0 ? `DESC. GENERAL (-${globalPct}%):` : 'DESC. GENERAL:';

  builder.row('Piezas:', `${totalPieces}`);
  builder.separator();

  // Caso 1: Tiene AMBOS descuentos (por producto Y global de venta)
  if (itemsDiscount > 0 && globalDiscount > 0) {
    builder
      .row('SUBTOTAL BRUTO:', `${money(grossSubtotal)}`)
      .row('DESC. PRODUCTOS:', `-${money(itemsDiscount)}`)
      .separator()
      .row('SUBTOTAL NETO:', `${money(netSubtotalBase)}`)
      .row(globalDescLabel, `-${money(globalDiscount)}`)
      .separator();
  }
  // Caso 2: Solo descuento de productos
  else if (itemsDiscount > 0) {
    builder
      .row('SUBTOTAL:', `${money(grossSubtotal)}`)
      .row('DESC. PRODUCTOS:', `-${money(itemsDiscount)}`)
      .separator();
  }
  // Caso 3: Solo descuento global de venta
  else if (globalDiscount > 0) {
    builder
      .row('SUBTOTAL:', `${money(grossSubtotal)}`)
      .row(globalDescLabel, `-${money(globalDiscount)}`)
      .separator();
  }
  // Caso 4: Descuento genérico (si solo viene discountAmount)
  else if (totalDiscount > 0) {
    builder
      .row('SUBTOTAL:', `${money(grossSubtotal)}`)
      .row('DESCUENTO:', `-${money(totalDiscount)}`)
      .separator();
  }
  // Caso 5: Sin descuentos
  else {
    builder
      .row('SUBTOTAL:', `${money(grossSubtotal)}`)
      .separator();
  }

  // TOTAL A PAGAR (Destacado)
  builder.bold(true);
  builder.row('TOTAL A PAGAR:', `${money(totalToPay)}`);
  builder.bold(false);

  // Leyenda de Ahorro
  if (totalDiscount > 0) {
    builder
      .align('center')
      .line(`¡Su ahorro total fue de ${money(totalDiscount)}!`);
  }

  // Texto en letras
  const currency = options.format.currencyCode.toUpperCase();
  try {
    const letras = numeroALetras(totalToPay, { moneda: currency, mayusculas: true });
    builder.align('center').line(`Son: ${letras}`);
  } catch {
    // Fallback silencioso si numeroALetras falla
  }

  builder.separator();

  // 6. Pie de Ticket
  builder
    .align('center')
    .bold(true)
    .line('NO SE ACEPTAN CAMBIOS NI DEVOLUCIONES')
    .line('CONSERVA ESTE TICKET PARA CUALQUIER ACLARACION');

  // Corte de papel
  if (options.cutPaper !== false) {
    builder.cut();
  }

  return builder.encode();
}

/** Comprobante de un cambio de prenda: lo que devuelve, lo que lleva y la diferencia. */
export function buildExchangeReceiptBytes(exchange: TicketExchangeData, options: TicketOptions): Uint8Array {
  const money = ticketMoney(options.format);
  const builder = new EscPosBuilder(options.paperWidth || '58mm', options);
  const itemName = (item: { sku: string; productName: string }) => `${item.sku ? `${item.sku} ` : ''}${item.productName}`.toUpperCase();

  if (options.openDrawer !== false) builder.openCashDrawer();

  builder.align('center').bold(true).textSize(1, 2).line(exchange.branchName.toUpperCase()).textSize(1, 1);
  if (options.tenantRuc) builder.line(`RFC: ${options.tenantRuc}`);
  if (exchange.branchAddress) builder.line(exchange.branchAddress.toUpperCase());
  builder.line('COMPROBANTE DE CAMBIO').bold(false).separator();

  builder
    .align('left')
    .row('FECHA:', exchange.createdAt)
    .row('VENDEDOR:', exchange.userName)
    .row('CLIENTE:', exchange.clientName)
    // El folio va en su propio renglón: junto a la etiqueta no cabe en 58 mm
    .line('VENTA ORIGINAL:')
    .row('', exchange.originalInvoiceNumber)
    .line('VENTA NUEVA:')
    .row('', exchange.newInvoiceNumber)
    .separator();

  builder.bold(true).line('DEVUELVE').bold(false);
  for (const item of exchange.returned) {
    builder.line(itemName(item)).row(` ${item.quantity} und.`, `-${money(item.amount)}`);
  }
  builder.separator();

  builder.bold(true).line('LLEVA').bold(false);
  for (const item of exchange.taken) {
    builder.line(itemName(item)).row(` ${item.quantity} x ${money(item.price)}`, money(item.price * item.quantity));
    if (item.lineDiscount > 0) builder.row('   Desc.:', `-${money(item.lineDiscount)}`);
  }
  builder.separator();

  builder.row('Total devuelto:', `-${money(exchange.returnedTotal)}`).row('Total nuevo:', money(exchange.newTotal)).separator();

  const settlement = exchange.difference > 0 ? 'CLIENTE PAGA:' : exchange.difference < 0 ? 'SE DEVUELVE:' : 'SIN DIFERENCIA:';
  builder.bold(true).row(settlement, money(Math.abs(exchange.difference))).bold(false).separator();

  builder.align('center').bold(true).line('CONSERVA ESTE COMPROBANTE');
  if (options.cutPaper !== false) builder.cut();

  return builder.encode();
}

function formatClosingDateTime(dateStr?: string): string {
  if (!dateStr) return '---';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '---';
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const mins = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${mins}`;
  } catch {
    return '---';
  }
}

function formatClosingTime(dateStr?: string): string {
  if (!dateStr) return '--:--';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '--:--';
    const hours = String(d.getHours()).padStart(2, '0');
    const mins = String(d.getMinutes()).padStart(2, '0');
    return `${hours}:${mins}`;
  } catch {
    return '--:--';
  }
}

function formatShiftDuration(openDateStr?: string, closeDateStr?: string): string {
  if (!openDateStr) return '---';
  try {
    const start = new Date(openDateStr).getTime();
    const end = closeDateStr ? new Date(closeDateStr).getTime() : Date.now();
    if (isNaN(start) || isNaN(end) || end < start) return '---';
    const diffMs = end - start;
    const totalMinutes = Math.floor(diffMs / (1000 * 60));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours}h ${minutes}m`;
  } catch {
    return '---';
  }
}

/**
 * Convierte los datos de un Cierre de Caja en un ticket de auditoria estructurado y profesional.
 * Separa claramente el Arqueo de Efectivo Fisico del Resumen General de Ventas, con doble firma.
 */
export function buildClosingReceiptBytes(
  sessionData: ClosingTicketData,
  options: TicketOptions
): Uint8Array {
  const money = ticketMoney(options.format);
  const width = options.paperWidth || '58mm';
  const builder = new EscPosBuilder(width, options);
  const wide = isWideLayout(builder.getMaxCols());

  if (options.openDrawer !== false) {
    builder.openCashDrawer();
  }

  // 1. Cabecera Comercial (Sucursal en lugar de tenant)
  builder.align('center');
  const branchHeader = (sessionData.branchName || 'SUCURSAL').toUpperCase();
  builder
    .bold(true)
    .textSize(1, 2)
    .line(branchHeader)
    .textSize(1, 1)
    .bold(false);

  if (options.tenantRuc) {
    builder.line(`RFC/RUC: ${options.tenantRuc.toUpperCase()}`);
  }
  if (sessionData.branchAddress) {
    builder.line(sessionData.branchAddress.toUpperCase());
  }

  // Determinar si es Corte Z (Cierre definitivo) o Corte X (Arqueo Parcial)
  const isClosed = sessionData.isClosed || !!sessionData.closedAt;
  builder
    .bold(true)
    .line(isClosed ? 'CORTE Z (CIERRE)' : 'CORTE X (ARQUEO)')
    .bold(false);

  if (sessionData.cashRegisterName) {
    builder.line(`CAJA: ${sessionData.cashRegisterName.toUpperCase()}`);
  }
  builder.separator();

  // 2. Metadatos de la Sesion
  builder
    .align('left')
    .row('SESION FOLIO:', sessionData.id ? sessionData.id.slice(0, 8).toUpperCase() : '---')
    .row('CAJERO:', (sessionData.userName || 'Usuario').toUpperCase())
    .row('APERTURA:', formatClosingDateTime(sessionData.openedAt))
    .row('CIERRE:', sessionData.closedAt ? formatClosingDateTime(sessionData.closedAt) : 'TURNO ACTIVO')
    .row('DURACION:', formatShiftDuration(sessionData.openedAt, sessionData.closedAt))
    .separator();

  // 3. Arqueo de Efectivo Fisico (Cajon)
  const openingCash = Number(sessionData.openingBalance || 0);
  const cashSales = Number(sessionData.cashSales || 0);
  const expenses = Number(sessionData.expensesTotal || 0);
  const refunds = Number(sessionData.refundsTotal || 0);
  const exchangesCount = Number(sessionData.exchangesCount || 0);
  const exchangeReturned = Number(sessionData.exchangeReturnedTotal || 0);
  const cashRefunds = Number(sessionData.cashRefundsTotal ?? refunds);
  const expectedCash = Number(sessionData.expectedBalance ?? (openingCash + cashSales - expenses - cashRefunds));
  const countedCash = isClosed
    ? Number(sessionData.closingBalance ?? expectedCash)
    : expectedCash;
  const cashDiff = isClosed ? countedCash - expectedCash : 0;

  builder
    .bold(true)
    .line('ARQUEO DE EFECTIVO (CAJON)')
    .bold(false)
    .row('(+) Fondo Inicial:', `${money(openingCash)}`)
    .row('(+) Cobros Efectivo:', `${money(cashSales)}`)
    .row('(-) Gastos en Caja:', `-${money(expenses)}`);

  if (cashRefunds > 0) {
    builder.row('(-) Devoluciones Efec:', `-${money(cashRefunds)}`);
  }

  builder
    .separator()
    .bold(true)
    .row('(=) EFECTIVO ESPERADO:', `${money(expectedCash)}`);

  if (isClosed) {
    builder.row('(=) EFECTIVO CONTADO:', `${money(countedCash)}`);
    if (Math.abs(cashDiff) < 0.01) {
      builder.row('ESTADO:', `CUADRADA (${money(0)})`);
    } else if (cashDiff > 0) {
      builder.row('ESTADO:', `SOBRANTE (+${money(cashDiff)})`);
    } else {
      builder.row('ESTADO:', `FALTANTE (-${money(Math.abs(cashDiff))})`);
    }
  } else {
    builder.row('ESTADO:', 'TURNO EN CURSO');
  }

  builder.bold(false).separator();

  // 4. Resumen General de Ventas (Todos los Medios)
  const salesCount = Number(sessionData.salesCount || sessionData.salesList?.length || 0);
  const totalPieces = Number(sessionData.totalPieces || 0);
  const totalSales = Number(sessionData.salesTotal || 0);
  const avgTicket = salesCount > 0 ? Math.max(0, totalSales) / salesCount : 0;

  builder
    .bold(true)
    .line('RESUMEN GENERAL VENTAS')
    .bold(false)
    .row('Tickets Emitidos:', `${salesCount}`)
    .row('Piezas Vendidas:', `${totalPieces}`)
    .row('Ticket Promedio:', `${money(avgTicket)}`)
    .row('Ventas Efectivo:', `${money(cashSales)}`);

  // Los demás métodos, cada uno con su total
  for (const method of sessionData.methodSales) {
    if (method.type !== PaymentMethodType.CASH && method.amount > 0) {
      builder.row(`Ventas ${method.name}:`, `${money(method.amount)}`);
    }
  }

  // Si hubo devoluciones en el turno, mostrarlas como deducción de ventas
  if (refunds > 0) {
    builder.row('(-) Devoluciones/Reemb:', `-${money(refunds)}`);
  }
  // Los cambios van aparte: en las ventas ya está lo que se pagó encima; aquí, lo que se devolvió en ellos
  if (exchangeReturned > 0) {
    builder.row('(-) Devuelto en cambios:', `-${money(exchangeReturned)}`);
  }
  if (exchangesCount > 0) {
    builder.row('Cambios de Prenda:', `${exchangesCount}`);
  }

  builder
    .separator()
    .bold(true)
    .row('TOTAL VENTAS NETAS:', withLeadingMinus(totalSales, money))
    .bold(false)
    .separator();

  // 5. Cronología de Ventas (si existen ventas)
  const salesList = sessionData.salesList ?? [];
  if (salesList.length > 0) {
    builder
      .bold(true)
      .line('CRONOLOGIA DE VENTAS:')
      .bold(false);

    salesList.forEach((sale) => {
      const timeStr = `[${formatClosingTime(sale.createdAt)}]`;
      const invNum = sale.invoiceNumber || '---';
      const totalStr = money(sale.total);
      const leftText = `${timeStr} ${invNum}`;

      // Si cabe en una sola línea (ej. 80mm o folios estándar)
      if (leftText.length + totalStr.length + 1 <= builder.getMaxCols()) {
        builder.row(leftText, totalStr);
      } else {
        // En formatos angostos (58mm con folios largos)
        builder.line(leftText);
        builder.row('', totalStr);
      }
    });

    builder.separator();
  }

  // 6. Desglose de Gastos de Turno (si existen)
  if (sessionData.expensesList && sessionData.expensesList.length > 0) {
    builder.bold(true).line('DETALLE DE GASTOS').bold(false);
    sessionData.expensesList.forEach((exp) => {
      const maxDesc = wide ? 24 : 16;
      const desc = (exp.description || 'Gasto').slice(0, maxDesc);
      builder.row(` ${desc}`, `-${money(Number(exp.amount))}`);
    });
    builder
      .bold(true)
      .row('TOTAL GASTOS:', `-${money(expenses)}`)
      .bold(false)
      .separator();
  }

  // 6. Auditoria y Doble Firma
  builder.line('').line('');
  if (wide) {
    builder
      .align('center')
      .line('-----------------    -----------------')
      .line('  FIRMA CAJERO       FIRMA SUPERVISOR ')
      .line('');
  } else {
    builder
      .align('center')
      .line('-------------    -------------')
      .line('FIRMA CAJERO      FIRMA SUPERV')
      .line('');
  }

  if (options.cutPaper !== false) {
    builder.cut();
  }

  return builder.encode();
}

/**
 * Hoja de calibración: imprime líneas de largo creciente (cada una empieza con su largo).
 * La mayor que NO se parte en dos renglones es la capacidad real de la impresora.
 * Al final dibuja un marco con las columnas configuradas para comprobar el margen.
 */
export function buildCalibrationBytes(options: EscPosOptions = {}): Uint8Array {
  const builder = new EscPosBuilder(options.paperWidth || '58mm', options);
  const cols = builder.getMaxCols();

  builder.align('left').bold(true).line('CALIBRACION').bold(false);
  builder.line('Busque la linea mas larga').line('que NO se parte en dos.');
  builder.line('Su numero = columnas.').line('');

  for (const length of CALIBRATION_LENGTHS) {
    // Sin espacios: así el generador no la parte y es la impresora la que decide dónde cortar.
    builder.line(String(length) + '='.repeat(length - String(length).length));
  }

  builder.line('').line(`Marco de ${cols} columnas:`);
  builder.line('|' + '='.repeat(cols - 2) + '|');

  if (options.cutPaper !== false) builder.cut();
  return builder.encode();
}
