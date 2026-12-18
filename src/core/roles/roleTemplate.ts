import { ChatText } from './chatText';

const defaultProgram = 'ODIN';
const defaultUser = 'A.W465';

/** Lo que cambia de un agente a otro: el nombre del sistema y el usuario con el que entra. */
export class RoleTemplate {
  static readonly default = new RoleTemplate(defaultProgram, defaultUser);

  readonly program: string;

  /** Se usa en la pantalla de inicio de sesión: "S.O. {program} Usuario: {user}". */
  readonly user: string;

  constructor(program: string, user: string) {
    this.program = orDefault(ChatText.clean(program, 30), defaultProgram);
    this.user = orDefault(ChatText.clean(user, 30), defaultUser);
  }

  /** La igualdad por valor del record de escritorio: la página no guarda una plantilla que no cambia. */
  equals(other: RoleTemplate): boolean {
    return this.program === other.program && this.user === other.user;
  }
}

function orDefault(value: string, fallback: string): string {
  return value.length > 0 ? value : fallback;
}
