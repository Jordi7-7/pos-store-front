import { describe, expect, it } from 'vitest';
import { describeTsplStatus } from './label-status';

describe('estado de una impresora TSPL', () => {
  it('cero es lista y sin avisos', () => {
    expect(describeTsplStatus(0)).toMatchObject({ ready: true });
  });

  it.each([
    [0x01, 'tapa o cabezal abierto'],
    [0x02, 'atasco de papel'],
    [0x04, 'sin papel'],
    [0x08, 'sin cinta'],
    [0x10, 'en pausa'],
    [0x20, 'imprimiendo'],
    [0x80, 'otro error'],
  ])('el byte %i dice «%s» y no está lista', (byte, text) => {
    const status = describeTsplStatus(byte);
    expect(status.ready).toBe(false);
    expect(status.summary).toContain(text);
  });

  it('varias señales a la vez se nombran todas', () => {
    expect(describeTsplStatus(0x12).summary).toContain('atasco de papel');
    expect(describeTsplStatus(0x12).summary).toContain('en pausa');
  });

  it('un bit que no conocemos se avisa en vez de callarlo', () => {
    expect(describeTsplStatus(0x40).summary).toContain('desconocido');
  });
});
