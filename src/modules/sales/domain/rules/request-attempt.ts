/**
 * Un "intento" = una misma operación (cobro, devolución o cambio) que se manda al servidor. Su `clientRequestId` es la
 * clave de idempotencia del backend: si se reintenta (doble clic, corte de red tras enviar) con la MISMA clave,
 * devuelve lo ya registrado en vez de repetirlo.
 *
 * Regla: la clave se conserva mientras el contenido no cambie y no haya terminado; si el cajero cambia algo es otra
 * operación y recibe una clave nueva (el backend rechaza reutilizar una clave con algo distinto); al confirmarse se
 * descarta. Varios intentos pueden estar pendientes a la vez.
 */
export class RequestAttempt {
  /** Intentos pendientes por huella; se acota para que los abandonados no se acumulen. */
  private readonly pending = new Map<string, string>();

  constructor(
    private readonly newId: () => string,
    private readonly maxPending = 20,
  ) {}

  /** Clave para esta operación: la misma si es el mismo contenido que un intento pendiente. */
  idFor(fingerprint: string): string {
    const existing = this.pending.get(fingerprint);
    if (existing) return existing;
    const id = this.newId();
    this.pending.set(fingerprint, id);
    if (this.pending.size > this.maxPending) {
      const oldest = this.pending.keys().next().value;
      if (oldest !== undefined) this.pending.delete(oldest);
    }
    return id;
  }

  /** La operación se confirmó: la siguiente (aunque sea idéntica) es otra. */
  complete(fingerprint: string): void {
    this.pending.delete(fingerprint);
  }
}
