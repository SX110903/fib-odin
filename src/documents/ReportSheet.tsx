import type { ClipboardEvent, DragEvent, ReactNode, Ref, SyntheticEvent } from 'react';
import { CaptureSource } from '../ocr/captureSource';
import { Signature, Value, type ValueProps } from './Hoja';
import type { ReportField, ReportSheetData } from './sheetData';

// Alto máximo de la foto: crece o mengua hasta llenar el ancho o este alto, como la Image de escritorio.
const photoMaxHeight = 150;

export interface ReportSheetProps {
  data: ReportSheetData;
  /** En pantalla: cada texto se escribe sobre la hoja, con sus pistas. Sin él, la hoja de la imagen. */
  editable?: boolean;
  onEdit?: (field: ReportField, value: string) => void;
  /** Otra foto, pegada con Ctrl+V o arrastrada a la hoja editable. */
  onPhoto?: (file: Blob) => void;
  ref?: Ref<HTMLDivElement>;
}

/** La hoja del Informe Oficial del Evidence Response Team del FIB, como su plantilla. */
export function ReportSheet({ data, editable = false, onEdit, onPhoto, ref }: ReportSheetProps) {
  const value = (field: ReportField, hint?: string, props?: Partial<ValueProps>) => (
    <Value value={data[field]} hint={hint} edit={editable ? (text) => onEdit?.(field, text) : undefined} {...props} />
  );
  const photoHolder = editable && onPhoto !== undefined;

  // Ctrl+V con una imagen copiada cambia la foto; con texto, pega en el campo como siempre. Como en
  // la ventana de escritorio, lo que se pega en el documento no le llega a la página de debajo.
  const paste = (event: ClipboardEvent) => {
    event.stopPropagation();
    const image = Array.from(event.clipboardData.files).find(isPhoto);
    const inField = event.target instanceof HTMLTextAreaElement;
    if (image !== undefined && !(inField && event.clipboardData.types.includes('text/plain'))) {
      event.preventDefault();
      onPhoto!(image);
    }
  };

  // Como en escritorio, se arrastra una sola imagen. Mientras se arrastra no siempre se sabe su tipo
  // (un .webp puede llegar sin él): el nombre se mira al soltarla.
  const dragOver = (event: DragEvent) => {
    const { items } = event.dataTransfer;
    const type = items.length === 1 && items[0].kind === 'file' ? items[0].type : null;
    if (type !== null && (type === '' || CaptureSource.isSupportedType(type))) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
    }
  };

  // Un archivo soltado aquí es para el documento: si no es una foto que sirva, no se abre en la pestaña.
  const drop = (event: DragEvent) => {
    const { files } = event.dataTransfer;
    if (files.length > 0) {
      event.preventDefault();
      event.stopPropagation();
    }

    if (files.length === 1 && isPhoto(files[0])) {
      onPhoto!(files[0]);
    }
  };

  return (
    <div
      ref={ref}
      className={editable ? 'hoja ert editable' : 'hoja ert'}
      tabIndex={photoHolder ? -1 : undefined}
      onPaste={photoHolder ? paste : undefined}
      onDragOver={photoHolder ? dragOver : undefined}
      onDrop={photoHolder ? drop : undefined}
    >
      <div className="cabecera-ert">
        <img src="/img/ert.png" alt="" width={152} height={152} />
        <div className="titulos">
          <div>EVIDENCE RESPONSE TEAM</div>
          <div>FEDERAL INVESTIGATION BUREAU</div>
          <div className="oficial">INFORME OFICIAL</div>
        </div>
        <img src="/img/fib.png" alt="" width={158} height={158} />
      </div>
      <hr />

      <div className="tabla-ert">
        <Field label="TIPO DE SOLICITUD Y N°">{value('ticket', 'RF- 969')}</Field>
        <Field label="FECHA DE EMISIÓN">{value('date', 'MM/DD/AAAA')}</Field>
        <Field label="AGENTE A CARGO">{value('agent', 'Nombre Apellido', { lazy: true })}</Field>
        <Field label="SOLICITANTE">{value('requester', 'LSSD - Nombre Apellido', { lazy: true })}</Field>
      </div>

      <div className="elementos">ELEMENTOS UTILIZADOS</div>
      {value('resources', undefined, { className: 'recursos', label: 'Elementos utilizados' })}

      <div className="barra-ert">RESULTADO DEL ESTUDIO</div>
      <div className="resultado-ert">
        <div className="foto-ert">
          {data.photo !== null && (
            <span className="marco-foto">
              <img src={data.photo} alt="" onLoad={fitPhoto} />
            </span>
          )}
          {editable && data.photo === null && (
            <span className="sin-foto">Sin foto. Pega una con Ctrl+V o arrástrala a esta ventana.</span>
          )}
        </div>
        <div className="identidad">
          <div>
            <span>
              <span className="dorado">Nombre y apellido</span>:
            </span>
            {value('firstName', 'Nombre', { label: 'Nombre' })}
            {value('lastName', 'Apellido', { label: 'Apellido' })}
          </div>
          <div>
            <span className="dorado">HASH:</span>
            {value('id', '#ABCD', { label: 'HASH' })}
          </div>
        </div>
      </div>

      <div className="firmas-ert">
        <div className="barra-ert">FIRMA RESOLUTOR</div>
        <div className="barra-ert">FIRMA MANAGER ERT</div>
        <div>
          <Signature top={0} size={34} name={data.agent} role="AGENTE A CARGO" pending={data.needsAgent} />
        </div>
        <div>
          <img src="/img/firma-manager.png" alt="Firma del manager del ERT" width={224} height={80} />
        </div>
      </div>

      <div className="agencia">
        <span>Agency: Federal Investigation Bureau</span>
        <span>FIB TLF Núm 269</span>
      </div>

      <p className="confidencial-ert">
        La siguiente información proporcionada es completamente confidencial por parte del F.I.B. La divulgación y mal uso
        de este informe podría poner en riesgo una investigación o algunas de las personas mencionadas en este archivo.
      </p>
      <img className="pie-ert" src="/img/pie-fib.png" alt="" width={767} height={36} />
    </div>
  );
}

/** Una fila de la tabla: la etiqueta en blanco sobre gris y el valor en la celda de al lado. */
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="fila-ert">
      <span className="etiqueta-ert">{label}</span>
      <span className="celda-ert">{children}</span>
    </label>
  );
}

// Con el ancho que le toca a ese alto y el alto libre, max-width la encoge sin deformarla si no cabe.
function fitPhoto(event: SyntheticEvent<HTMLImageElement>) {
  const image = event.currentTarget;
  image.style.width = `${(photoMaxHeight * image.naturalWidth) / image.naturalHeight}px`;
  image.style.height = 'auto';
}

// Las imágenes que lee ODIN, por su tipo o, si no lo trae, por su extensión.
function isPhoto(file: File): boolean {
  return CaptureSource.isSupportedType(file.type) || CaptureSource.isSupportedFile(file.name);
}
