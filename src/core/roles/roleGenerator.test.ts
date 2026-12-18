import { describe, expect, it } from 'vitest';
import { Ficha, FichaField, Sex } from '../fichas/ficha';
import { RoleGenerator } from './roleGenerator';
import { RoleTemplate } from './roleTemplate';

const dario = new Ficha({
  name: 'Dario Fuentes',
  code: '#PLMX',
  sex: Sex.Male,
  age: 21,
  ethnicity: 'Caucásica',
  residence: 'Adams',
  activeByC: 0,
  bolos: 0,
  arrests: 6,
});

describe('RoleGenerator', () => {
  it('writes the ten messages used in game', () => {
    const lines = new RoleGenerator().generate(dario).map((l) => l.chatMessage);

    expect(lines).toEqual([
      '/me accede con sus credenciales al ordenador.',
      '/do En esta podrías ver una pantalla con el inicio de sesión y se leería en el "S.O. ODIN Usuario: A.W465 Contraseña: **"',
      '/me introduce un Pendrive en el ordenador para cargar la imagen',
      '/do se abriría una ventana externa donde se vería una imagen PNG.',
      '/me copiaría la foto en una carpeta dedicada a fotos llamada “Fotos RF”.',
      '/me Abre la aplicación ODIN y lleva el puntero hasta la opción “Reconocimiento facial” tras esto hizo “Doble Click” sobre este, arrastraría la foto desde la carpeta hasta esta.',
      '/do Vería en la pantalla la foto ya subida en el ODIN',
      '/me Hace “Doble Click” sobre el botón de reconocimiento facial.',
      '/do ODIN realizaría una búsqueda con los algoritmos biométricos donde se capturan los datos vitales del individuo y se los envía al sistema de búsqueda para una comparación de uno a uno. El sistema compara matemáticamente la plantilla de las muestras biométricas a través de grafos imposibilitando el uso de análisis de retina por las gafas que lleva el sujeto en la imagen y busca la comparación con las plantillas del MDC y base de datos de la ciudad.',
      '/do La Ficha Gubernamental mostraría: Dario Fuentes, #PLMX, masculino, 21 años, caucásica, residencia Adams. Constaría 0 ByC activos, 0 BOLO y 6 arrestos. Archivos guardados en la carpeta de la causa.',
    ]);
  });

  it('adapts to a woman, whether or not her photo loads', () => {
    const marta = dario.with({
      name: 'Marta Vidal',
      code: '#ZBNA',
      sex: Sex.Female,
      age: 28,
      arrests: 1,
      photoLoaded: false,
    });

    const lines = new RoleGenerator().generate(marta);

    expect(lines[8].text).toContain('por las gafas que lleva la sujeta en la imagen');
    expect(lines[8].text).not.toContain('el sujeto');
    expect(lines[9].text).toMatch(
      /Constaría 0 ByC activos, 0 BOLO y 1 arresto\. Archivos guardados en la carpeta de la causa\.$/,
    );
    expect(lines.map((l) => l.chatMessage)).toEqual(
      new RoleGenerator().generate(marta.with({ photoLoaded: true })).map((l) => l.chatMessage),
    );
  });

  it('uses singular when there is only one', () => {
    const text = new RoleGenerator().generate(dario.with({ age: 1, activeByC: 1, bolos: 1, arrests: 1 }))[9].text;

    expect(text).toContain(', 1 año,');
    expect(text).toContain('Constaría 1 ByC activo, 1 BOLO y 1 arresto.');
  });

  it('leaves a visible gap for each missing field', () => {
    const lines = new RoleGenerator().generate(dario.with({ code: '', age: null, sex: Sex.Unknown }));

    expect(lines[8].isReady).toBe(false);
    expect(lines[8].missing).toEqual([FichaField.Sex]);
    expect(lines[8].text).toContain('por las gafas que lleva el sujeto en la imagen');
    expect(lines[9].missing).toEqual([FichaField.Sex, FichaField.Age, FichaField.Code]);
    expect(lines[9].text).toContain('[género], [?] años');
    expect(lines[9].text).toContain('[código]');
  });

  it('the first eight messages are ready even without a ficha', () => {
    const lines = new RoleGenerator().generate(new Ficha());

    for (const line of lines.slice(0, 8)) {
      expect(line.isReady).toBe(true);
      expect(line.missing).toEqual([]);
    }
    expect(lines[8].isReady).toBe(false);
    expect(lines[9].isReady).toBe(false);
  });

  it('never splits a message even if a field tries to', () => {
    const sneaky = dario.with({ name: 'Dario\r\n/ooc hola', residence: 'Adams\u2028/me baila' });

    for (const line of new RoleGenerator().generate(sneaky)) {
      expect(line.chatMessage).not.toMatch(/[\n\r\u2028]/);
    }
  });

  it('uses the program and user of the template', () => {
    const lines = new RoleGenerator(new RoleTemplate('ROC', 'B.X123')).generate(dario);

    expect(lines[1].text).toMatch(/"S\.O\. ROC Usuario: B\.X123 Contraseña: \*\*"$/);
    expect(lines[5].text).toMatch(/^Abre la aplicación ROC y lleva el puntero/);
    expect(lines[6].text).toBe('Vería en la pantalla la foto ya subida en el ROC');
    expect(lines[8].text).toMatch(/^ROC realizaría una búsqueda con los algoritmos biométricos/);
    expect(lines.map((l) => l.chatMessage).join('\n')).not.toMatch(/ODIN|A\.W465/);
  });

  it('an empty template falls back to ODIN and A.W465', () => {
    const template = new RoleTemplate(' ', '\n');

    expect([template.program, template.user]).toEqual(['ODIN', 'A.W465']);
    expect(template).toEqual(RoleTemplate.default);
    expect(template.equals(RoleTemplate.default)).toBe(true);
  });
});
