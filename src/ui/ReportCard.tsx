import type { MainViewModel } from '../app/viewModels/mainViewModel';
import { classes, perform } from './binding';
import { Labeled, TextInput } from './fields';
import { Icon } from './icons';

/** «Informe ERT»: quién lo firma, quién lo pide y el número de la solicitud; el resto sale de la ficha. */
export function ReportCard({ main, onView }: { main: MainViewModel; onView: () => void }) {
  const { report } = main;
  return (
    <section className="document-section" aria-labelledby="report-title">
      <div className="section-head">
        <h2 id="report-title" className="section">
          Informe ERT
        </h2>
        <p className="hint">El Informe Oficial del Evidence Response Team, relleno con la ficha.</p>
      </div>

      <div className="card report">
        <div className="report-grid">
          <Labeled label="Agente a cargo">
            <TextInput
              lazy
              review={report.needsAgent}
              placeholder="Nombre Apellido"
              title="Tu nombre, como firmas. Se guarda para la próxima vez."
              value={report.agent}
              onValue={(value) => (report.agent = value)}
            />
          </Labeled>
          <Labeled label="Solicitante" className="wide">
            <TextInput
              lazy
              placeholder="LSSD - Nombre Apellido"
              title="Quién pide el reconocimiento y de qué departamento. Se guarda para la próxima vez."
              value={report.requester}
              onValue={(value) => (report.requester = value)}
            />
          </Labeled>
          <Labeled label="Tipo de solicitud y N°">
            <TextInput placeholder="RF- 969" value={report.ticket} onValue={(value) => (report.ticket = value)} />
          </Labeled>
        </div>

        <div className="actions">
          <button
            type="button"
            className={classes('button', main.reportIsPrimary && 'primary')}
            aria-disabled={report.isBusy}
            onClick={() => perform(main, report.copyCommand.execute())}
            title="Ctrl+5"
            aria-keyshortcuts="Control+5"
          >
            <Icon name="copy" />
            Copiar informe
          </button>
          <button
            type="button"
            className="button"
            aria-disabled={report.isBusy}
            onClick={() => perform(main, report.savePdfAsync())}
            title="Guarda el informe como PDF de una página (Ctrl+S)"
          >
            <Icon name="document" />
            Guardar PDF…
          </button>
          <button type="button" className="button" onClick={onView}>
            <Icon name="image" />
            Ver informe
          </button>
        </div>
        <p className="hint">
          Copiado sale como imagen para pegar con Ctrl+V. En «Ver informe» puedes cambiar cualquier campo o la foto.
        </p>
      </div>
    </section>
  );
}
