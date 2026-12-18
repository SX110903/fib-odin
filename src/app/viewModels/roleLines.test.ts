import { describe, expect, it, vi } from 'vitest';
import { FichaReader } from '../../core/fichas/fichaReader';
import { MdcCapture } from '../../core/fichas/mdcCapture';
import { RoleGenerator } from '../../core/roles/roleGenerator';
import { Workbench } from '../testing/workbench';
import { StatusKind } from './statusKind';

const sampleLines = (capture = new MdcCapture()) => new RoleGenerator().generate(FichaReader.read(capture.toPage()).ficha);

describe('Copy next', () => {
  it('copyNext copies 1 to 10 in order and then nothing', async () => {
    const bench = Workbench.withCapture();
    await bench.readSampleAsync();
    const expected = sampleLines().map((line) => line.chatMessage);
    expect(expected).toHaveLength(10);

    for (let i = 0; i < expected.length; i++) {
      await bench.main.copyNext();
      expect(bench.clipboard.text).toBe(expected[i]);
      expect(bench.main.copiedLines.has(i + 1)).toBe(true);
    }

    bench.clipboard.text = null;
    await bench.main.copyNext();

    expect(bench.clipboard.text).toBeNull();
    expect(bench.main.lines.some((line) => line.isNext)).toBe(false);
  });

  it('copyNext does not skip a line that is not ready: it says what it lacks and copies nothing', async () => {
    const bench = Workbench.withCapture(new MdcCapture({ gender: '' }));
    await bench.readSampleAsync();
    // Sin género no se pueden escribir ni la búsqueda de ODIN ni la ficha, los dos últimos.
    expect(bench.main.lines.map((line) => line.isReady)).toEqual([true, true, true, true, true, true, true, true, false, false]);
    for (let i = 0; i < 8; i++) {
      await bench.main.copyNext();
    }
    expect(bench.main.lines[8].isNext).toBe(true);
    bench.clipboard.text = null;

    await bench.main.copyNext();

    expect(bench.clipboard.text).toBeNull();
    expect(bench.main.copiedLines.size).toBe(8);
    expect(bench.main.statusKind).toBe(StatusKind.Warning);
    expect(bench.main.status).toBe('Falta el género.');

    bench.main.isFemale = true;
    for (const line of bench.main.lines.slice(8)) {
      await bench.main.copyNext();
      expect(bench.clipboard.text).toBe(`${line.command} ${line.text}`);
    }

    expect([...bench.main.copiedLines]).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('without a ficha only the messages that do not use it are next, until one is typed by hand', async () => {
    const bench = Workbench.withCapture();
    const { main } = bench;
    const expected = sampleLines().map((line) => line.chatMessage);
    expect(main.lines[0].isNext).toBe(true);

    for (let i = 0; i < 8; i++) {
      await main.copyNext();
      expect(bench.clipboard.text).toBe(expected[i]);
    }

    // El noveno ya dice si es el sujeto o la sujeta: sin ficha no va.
    expect(main.lines.some((line) => line.isNext)).toBe(false);
    await main.copyNext();
    expect(bench.clipboard.text).toBe(expected[7]);

    main.isMale = true;

    expect(main.lines[8].isNext).toBe(true);
    await main.copyNext();
    expect(bench.clipboard.text).toBe(expected[8]);
  });

  it('what was copied before the first ficha is kept when it is read', async () => {
    const bench = Workbench.withCapture();
    for (let i = 0; i < 8; i++) {
      await bench.main.copyNext();
    }

    await bench.readSampleAsync();

    expect([...bench.main.copiedLines]).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(bench.main.lines[8].isNext).toBe(true);
  });

  it('the hint says what is missing in plain Spanish', () => {
    const { main } = Workbench.withCapture();
    main.name.value = 'Dario Fuentes';
    expect(main.lines[0].missingHint).toBeNull();
    expect(main.lines[8].missingHint).toBe('Falta el género.');

    main.age.value = '21';
    main.ethnicity.value = 'Caucásica';
    main.residence.value = 'Adams';
    main.activeByC.value = '0';
    main.bolos.value = '0';
    main.arrests.value = '6';
    expect(main.lines[9].missingHint).toBe('Faltan el género y el código.');

    main.code.value = '#PLMX';
    expect(main.lines[9].missingHint).toBe('Falta el género.');
  });

  it('nothing is copied while another capture is being read: the lines are still of the previous one', async () => {
    const bench = Workbench.withCapture();
    await bench.readSampleAsync();
    let open = () => {};
    bench.engine.gate = new Promise((resolve) => (open = resolve));
    const reading = bench.readSampleAsync(300);
    await vi.waitFor(() => expect(bench.main.isReading).toBe(true));

    await bench.main.copyNext();
    await bench.main.lines[9].copyCommand.execute();

    expect(bench.clipboard.text).toBeNull();
    expect(bench.main.lines.map((line) => line.copyCommand.canExecute())).toEqual(bench.main.lines.map(() => false));

    open();
    await reading;
    expect(bench.main.lines.map((line) => line.copyCommand.canExecute())).toEqual(bench.main.lines.map(() => true));
  });

  it('the sex typed before the first ficha does not make it start over', async () => {
    const bench = Workbench.withCapture();
    for (let i = 0; i < 8; i++) {
      await bench.main.copyNext();
    }

    bench.main.isMale = true;
    await bench.main.copyNext();
    await bench.readSampleAsync();

    expect(bench.main.copiedLines.size).toBe(9);
    expect(bench.main.lines[9].isNext).toBe(true);
  });

  it('another capture starts the copies again', async () => {
    const bench = Workbench.withCapture();
    await bench.readSampleAsync();
    await bench.main.copyNext();

    await bench.readSampleAsync();

    expect(bench.main.copiedLines.size).toBe(0);
    expect(bench.main.lines[0].isNext).toBe(true);
  });
});
