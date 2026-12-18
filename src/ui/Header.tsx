import type { KeyboardEvent } from 'react';
import { DiagnosticReport } from '../app/diagnostics/diagnosticReport';
import type { MainViewModel } from '../app/viewModels/mainViewModel';
import { classes, perform } from './binding';
import { Labeled, TextInput } from './fields';
import { Icon } from './icons';

/** El logo, el título y los tres botones de arriba, con la plantilla debajo cuando se abre. */
export function Header({ main }: { main: MainViewModel }) {
  // Primero se copia y luego se abre la pestaña: con la pestaña nueva delante, el portapapeles ya no deja escribir.
  // Si no se ha copiado, no se abre: no habría nada que pegar y el aviso de la barra se quedaría detrás.
  const reportProblem = async () => {
    if (await main.copyProblemReportAsync()) {
      window.open(DiagnosticReport.issueUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <>
      <header className="header">
        <img className="logo" src="/img/ert.png" width={44} height={44} alt="" />
        <div className="header-text">
          <h1 className="title">ODIN</h1>
          <p className="subtitle">Evidence Response Team · FIB. Pega la ficha del MDC, copia los roles y saca el informe.</p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className={classes('button', main.newDocumentIsPrimary && 'primary')}
            disabled={!main.newDocumentCommand.canExecute()}
            onClick={() => perform(main, main.newDocumentCommand.execute())}
            title="Limpia la ficha, los mensajes y los documentos para empezar otro caso"
          >
            <Icon name="newDocument" />
            Nuevo documento
          </button>
          <button
            type="button"
            className="button subtle"
            onClick={() => perform(main, reportProblem())}
            title="Copia un informe de diagnóstico sin datos de la ficha y abre la página para contarlo"
          >
            <Icon name="bug" />
            Informar de un problema
          </button>
          <button
            type="button"
            className="button toggle"
            aria-pressed={main.showTemplate}
            onClick={() => (main.showTemplate = !main.showTemplate)}
            title="Nombre del sistema y usuario con el que entras"
          >
            <Icon name="settings" />
            Plantilla
          </button>
        </div>
      </header>

      {main.showTemplate && (
        <section className="card template" aria-label="Plantilla">
          <Labeled label="Programa">
            <TextInput lazy value={main.program} onValue={(value) => (main.program = value)} />
          </Labeled>
          <Labeled label="Usuario">
            <TextInput lazy value={main.user} onValue={(value) => (main.user = value)} />
          </Labeled>
          <p className="subtitle template-note">Se guarda en tu equipo. Por defecto: ODIN, A.W465.</p>
        </section>
      )}
    </>
  );
}

/** La bienvenida: pide una vez cómo firma el agente los informes, hasta que lo escribe o la descarta. */
export function Welcome({ main }: { main: MainViewModel }) {
  if (!main.showWelcome) {
    return null;
  }

  // Intro da por escrito el nombre: el campo pierde el foco, se guarda y la tarjeta se va.
  const enterCommits = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.currentTarget.blur();
    }
  };

  return (
    <section className="card welcome" aria-labelledby="welcome-title">
      <div className="welcome-body">
        <h2 id="welcome-title" className="section">
          Hola. ¿Cómo firmas los informes?
        </h2>
        <p className="subtitle">
          Escribe tu nombre tal como va en el informe del ERT. Lo guardo en tu equipo y no vuelvo a preguntar. Si no
          haces informes, puedes dejarlo.
        </p>
        <TextInput
          lazy
          className="welcome-input"
          aria-label="Agente a cargo"
          placeholder="Nombre Apellido"
          value={main.report.agent}
          onValue={(value) => (main.report.agent = value)}
          onKeyDown={enterCommits}
        />
      </div>
      <button type="button" className="button subtle" onClick={() => perform(main, main.dismissWelcomeCommand.execute())}>
        Ahora no
      </button>
    </section>
  );
}
