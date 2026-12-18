import type { RoleLine } from '../../core/roles/roleLine';
import type { ClipboardAccess } from '../platform/clipboard';
import { Observable, Signal } from './observable';
import { RoleLineViewModel } from './roleLineViewModel';

/** Los mensajes del rol y cuáles se han copiado ya de la ficha actual. */
export class RoleLines extends Observable {
  /** Se ha copiado un mensaje. */
  readonly lineCopied = new Signal();
  /** Se ha copiado el último, el único que lleva todos los datos de la ficha. */
  readonly fichaCopied = new Signal();
  readonly lines: readonly RoleLineViewModel[];
  private copied: ReadonlySet<number> = new Set();

  /**
   * hasFicha dice si hay una ficha de la que copiar: sin ella, solo puede ir el siguiente uno que no la use.
   * canCopy, si se puede copiar ahora: mientras se lee otra captura, no.
   */
  constructor(
    lines: readonly RoleLine[],
    clipboard: ClipboardAccess,
    copyFailed: () => void,
    private readonly hasFicha: () => boolean,
    canCopy: () => boolean,
  ) {
    super();
    this.lines = lines.map((line, i) => new RoleLineViewModel(i + 1, line, clipboard, copyFailed, canCopy));
    for (const line of this.lines) {
      line.copied.add(() => this.onCopied(line));
      this.relay(line, 'lines');
    }

    this.updateNext();
  }

  /** Los números de los mensajes ya copiados. */
  get copiedLines(): ReadonlySet<number> {
    return this.copied;
  }

  update(lines: readonly RoleLine[]): void {
    lines.forEach((line, i) => this.lines[i].update(line));
    this.updateNext();
  }

  /** El primer mensaje que aún no se ha copiado, si está listo. Tras el último, nada. */
  async copyNext(): Promise<void> {
    await this.lines.find((line) => line.isNext)?.copyAsync();
  }

  /** Un mensaje que ha cambiado después de copiarlo vuelve a estar por copiar. */
  uncopy(number: number): void {
    if (this.copied.has(number)) {
      this.setCopied(new Set([...this.copied].filter((copied) => copied !== number)));
    }
  }

  /** Otra ficha: todos los mensajes vuelven a estar por copiar. */
  forget(): void {
    this.setCopied(new Set());
  }

  private onCopied(line: RoleLineViewModel): void {
    this.setCopied(new Set([...this.copied, line.number]));
    this.lineCopied.emit();
    if (line.number === this.lines.length) {
      this.fichaCopied.emit();
    }
  }

  private setCopied(copied: ReadonlySet<number>): void {
    this.copied = copied;
    this.notify('copiedLines');
    this.updateNext();
  }

  // El protagonista es el primer mensaje que aún no se ha copiado desde la última lectura, esté listo
  // o no: en el chat van en orden, y si le falta un dato se dice cuál en vez de saltárselo. Sin ficha,
  // solo si no la usa: el inicio del rol se puede ir copiando mientras se busca a la persona.
  private updateNext(): void {
    const first = this.lines.find((line) => !this.copied.has(line.number));
    const next = first && (this.hasFicha() || first.isReady) ? first : undefined;
    for (const line of this.lines) {
      line.isNext = line === next;
    }
  }
}
