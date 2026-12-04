/** Qué responde una impresora TSPL a la consulta de estado (`ESC !?`): un byte con una señal por bit. */
export interface LabelPrinterStatus {
  /** Sin ningún aviso: lista para imprimir. */
  ready: boolean;
  /** Texto para la persona. */
  summary: string;
}

const SIGNALS: Array<{ bit: number; text: string }> = [
  { bit: 0x01, text: 'tapa o cabezal abierto' },
  { bit: 0x02, text: 'atasco de papel' },
  { bit: 0x04, text: 'sin papel' },
  { bit: 0x08, text: 'sin cinta' },
  { bit: 0x10, text: 'en pausa' },
  { bit: 0x20, text: 'imprimiendo' },
  { bit: 0x80, text: 'otro error' },
];

export function describeTsplStatus(byte: number): LabelPrinterStatus {
  if (byte === 0) return { ready: true, summary: 'Lista: la impresora no reporta ningún aviso.' };
  const active = SIGNALS.filter((signal) => (byte & signal.bit) !== 0).map((signal) => signal.text);
  const unknown = byte & ~SIGNALS.reduce((all, signal) => all | signal.bit, 0);
  if (unknown !== 0) active.push(`código desconocido ${unknown}`);
  return { ready: false, summary: `La impresora reporta: ${active.join(', ')}.` };
}
