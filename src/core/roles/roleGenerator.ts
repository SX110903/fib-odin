import { type Ficha, FichaField, Sex } from '../fichas/ficha';
import { ChatText } from './chatText';
import { RoleLine } from './roleLine';
import { RoleTemplate } from './roleTemplate';

/**
 * Escribe los mensajes del reconocimiento facial con ODIN, del inicio de sesión al resultado, y
 * por último la ficha con sus datos. Cada uno es una sola línea para pegar en el chat.
 */
export class RoleGenerator {
  constructor(private readonly template: RoleTemplate = RoleTemplate.default) {}

  generate(ficha: Ficha): readonly RoleLine[] {
    const { program, user } = this.template;
    const fixed = (command: string, text: string) => new Slots().line(command, text);

    return [
      fixed('/me', 'accede con sus credenciales al ordenador.'),
      fixed(
        '/do',
        `En esta podrías ver una pantalla con el inicio de sesión y se leería en el "S.O. ${program} Usuario: ${user} Contraseña: **"`,
      ),
      fixed('/me', 'introduce un Pendrive en el ordenador para cargar la imagen'),
      fixed('/do', 'se abriría una ventana externa donde se vería una imagen PNG.'),
      fixed('/me', 'copiaría la foto en una carpeta dedicada a fotos llamada “Fotos RF”.'),
      fixed(
        '/me',
        `Abre la aplicación ${program} y lleva el puntero hasta la opción “Reconocimiento facial” tras esto hizo “Doble Click” sobre este, ` +
          'arrastraría la foto desde la carpeta hasta esta.',
      ),
      fixed('/do', `Vería en la pantalla la foto ya subida en el ${program}`),
      fixed('/me', 'Hace “Doble Click” sobre el botón de reconocimiento facial.'),
      this.search(ficha),
      RoleGenerator.showFicha(ficha),
    ];
  }

  private search(ficha: Ficha): RoleLine {
    const slots = new Slots();
    const subject =
      ficha.sex === Sex.Female ? 'la sujeta' : ficha.sex === Sex.Male ? 'el sujeto' : slots.missing(FichaField.Sex, 'el sujeto');

    return slots.line(
      '/do',
      `${this.template.program} realizaría una búsqueda con los algoritmos biométricos donde se capturan los datos vitales del individuo ` +
        'y se los envía al sistema de búsqueda para una comparación de uno a uno. El sistema compara matemáticamente la plantilla de ' +
        'las muestras biométricas a través de grafos imposibilitando el uso de análisis de retina por las gafas que lleva ' +
        `${subject} en la imagen y busca la comparación con las plantillas del MDC y base de datos de la ciudad.`,
    );
  }

  private static showFicha(ficha: Ficha): RoleLine {
    const slots = new Slots();

    const sex =
      ficha.sex === Sex.Male
        ? 'masculino'
        : ficha.sex === Sex.Female
          ? 'femenino'
          : slots.missing(FichaField.Sex, '[género]');

    const age = slots.count(FichaField.Age, ficha.age, 'año', 'años');
    const ethnicity = slots.text(FichaField.Ethnicity, ficha.ethnicity.toLowerCase());
    const byc = slots.count(FichaField.ActiveByC, ficha.activeByC, 'ByC activo', 'ByC activos');
    const bolos = slots.count(FichaField.Bolos, ficha.bolos, 'BOLO', 'BOLO');
    const arrests = slots.count(FichaField.Arrests, ficha.arrests, 'arresto', 'arrestos');

    return slots.line(
      '/do',
      `La Ficha Gubernamental mostraría: ${slots.text(FichaField.Name, ficha.name)}, ${slots.text(FichaField.Code, ficha.code)}, ` +
        `${sex}, ${age}, ${ethnicity}, residencia ${slots.text(FichaField.Residence, ficha.residence)}. ` +
        `Constaría ${byc}, ${bolos} y ${arrests}. Archivos guardados en la carpeta de la causa.`,
    );
  }
}

const placeholders: Record<FichaField, string> = {
  name: '[nombre]',
  code: '[código]',
  sex: '[género]',
  age: '[edad]',
  ethnicity: '[raza]',
  residence: '[residencia]',
  activeByC: '[ByC]',
  bolos: '[BOLO]',
  arrests: '[arrestos]',
};

/** Rellena los huecos de una línea y apunta los que se quedan vacíos. */
class Slots {
  private readonly missingFields: FichaField[] = [];

  text(field: FichaField, value: string): string {
    const clean = ChatText.clean(value);
    return clean.length > 0 ? clean : this.missing(field, placeholders[field]);
  }

  count(field: FichaField, value: number | null, singular: string, plural: string): string {
    if (value === null) {
      return this.missing(field, `[?] ${plural}`);
    }

    return value === 1 ? `1 ${singular}` : `${value} ${plural}`;
  }

  missing(field: FichaField, shown: string): string {
    if (!this.missingFields.includes(field)) {
      this.missingFields.push(field);
    }

    return shown;
  }

  line(command: string, text: string): RoleLine {
    return new RoleLine(command, text, this.missingFields);
  }
}
