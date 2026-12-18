# ODIN web

ODIN lee una captura de la Ficha Gubernamental del MDC de GTAHUB y escribe los mensajes del reconocimiento facial con el sistema ODIN del FIB, listos para pegar en el chat. También prepara el Informe Oficial del Evidence Response Team con los datos de la ficha.

Está en https://fib-odin.vercel.app. La captura se lee en tu equipo, dentro del navegador, y no se sube a ningún sitio. ODIN no hace reconocimiento facial ni analiza rostros: es solo el nombre del sistema dentro del rol. No es una herramienta oficial de GTAHUB.

![Ficha Gubernamental de ejemplo con datos inventados](docs/img/ficha-ejemplo.png)

Captura de ejemplo con datos inventados. Es el tipo de imagen que espera ODIN.

## Uso

Abre la Ficha Gubernamental en el MDC y pásale la captura a ODIN de una de estas formas:

- Ctrl+V en cualquier parte de la página, con la captura en el portapapeles (por ejemplo, después de Win+Mayús+S).
- «Capturar el juego»: eliges la ventana del juego y ODIN lee la ficha en ese momento. El juego tiene que estar en modo ventana o sin bordes.
- Arrastrar el archivo a la página, o «Abrir…» para elegirlo.

Acepta PNG, JPG, BMP, GIF y WEBP de hasta 20 MB. Vale la pantalla entera: ODIN busca la ficha dentro de la captura. Rellena nombre, código, género, edad, raza, residencia, ByC activos, BOLO y arrestos, y todos se pueden corregir a mano.

### Mensajes

Son diez: el inicio de sesión en ODIN, el pendrive con la foto, la carpeta «Fotos RF», la subida a la aplicación, la búsqueda biométrica y, al final, lo que muestra la ficha. Pulsa «Copiar siguiente» o la barra espaciadora para copiarlos en orden; los puntos de al lado marcan cuántos llevas. Los ocho primeros no usan la ficha: puedes ir copiándolos mientras la buscas, y al leerla sigues por el noveno. Si a un mensaje le falta un dato, sale un hueco como `[género]` y no se copia hasta que lo rellenes.

El nombre del sistema (ODIN) y el usuario de la pantalla de inicio (A.W465) se cambian en «Plantilla» y se recuerdan en este navegador. Si la ficha es de una mujer, la búsqueda dice «la sujeta».

### Informe ERT

El Informe Oficial del Evidence Response Team, con la plantilla del FIB:

- Lo pone ODIN: nombre y apellido, HASH (el código de la ficha), la fecha de emisión en UTC (MM/DD/AAAA) y la foto recortada de la ficha.
- Se escribe una vez y se recuerda: el agente a cargo, que firma como resolutor, y el solicitante, como «LSSD - Nombre Apellido».
- Se escribe en cada caso: el tipo de solicitud y número, como «RF- 969».

Si al copiar o guardar falta algo, ODIN lo pregunta antes, todo junto. Copiar informe (Ctrl+5) lo deja como imagen en el portapapeles; Guardar PDF… lo guarda como PDF de una página A4. Ver informe lo abre para cambiar cualquier campo escribiendo encima o poner otra foto (pégala con Ctrl+V o arrástrala).

Atajos, fuera de los campos de texto: Espacio copia el siguiente mensaje, Ctrl+5 copia el informe, Ctrl+S guarda el PDF y Ctrl+V pega una captura.

## Navegadores

ODIN web está hecha para el navegador de un ordenador, con el juego en otra ventana. Se ha probado en Chrome. En Chrome y Edge, «Guardar…» deja elegir el nombre y la carpeta; en los navegadores que no lo permiten, los archivos van a la carpeta de descargas.

La primera vez la página descarga el lector de texto, unos 15 MB, y enseña el progreso. Después queda guardado en el navegador y las siguientes visitas leen desde el primer momento.

## Si ODIN no lee la captura

- Haz la captura a tamaño real, con la ficha entera dentro y sin nada encima. Las imágenes que reenvía Discord llegan reducidas: mejor la original.
- Si la ficha sale pequeña o algo tapa uno de sus extremos, ODIN lo dice en la barra de estado y marca todos los campos para revisar.
- Si un valor acaba antes que los demás, como cuando algo tapa el final de la columna, ese campo sale marcado.
- Compara los campos marcados con su recorte ampliado y corrige a mano lo que haga falta.

Pulsa «Informar de un problema». Se copia un diagnóstico con la versión, el navegador y el estado del lector de texto, y se abre la página donde puedes pegarlo y explicar qué ha pasado. El diagnóstico no lleva la captura ni los datos de la ficha.

## Privacidad

- La captura se lee con un OCR que corre en tu navegador. No sale de tu equipo: la página son archivos estáticos alojados en Vercel, sin servidor propio, sin cuentas, sin cookies y sin estadísticas.
- Lo único que se guarda está en el almacenamiento local del navegador, con la clave `odin.ajustes`: el nombre del sistema, tu usuario, el agente a cargo, el solicitante y unos valores por defecto que heredó de Tai web y aquí no se usan. Se borra al borrar los datos del sitio.

## Desarrollo

Hace falta Node.js 22.12 o posterior.

```sh
npm ci
npm run dev
npm test
npm run build
```

`npm run dev` y `npm run build` copian antes los archivos de ONNX Runtime Web a `public/ocr`. `vercel.json` pasa los tests antes de cada despliegue y pone las cabeceras que hacen falta en producción: la política de seguridad de contenidos y el aislamiento entre orígenes (COOP y COEP), sin el que el OCR lee con un solo hilo.

El banco de pruebas del OCR lee fichas dibujadas con datos conocidos en varias variantes (tal cual, reducidas, ampliadas, en JPEG, dentro de una pantalla completa, recortadas muy justas o por el borde de la pantalla, en vista previa de Discord, con filtros de color y con el chat encima) y dice cuántos campos salen bien, cuántos mal sin aviso y cuántos marcados para revisar:

```sh
TAI_BENCH=1 npx vitest run bench/smoke.test.ts
```

En PowerShell, `$env:TAI_BENCH=1; npx vitest run bench/smoke.test.ts`. Los resultados quedan en `bench/corpus/out/informe.txt`; más detalle en [bench/corpus/README.md](bench/corpus/README.md).

Para probar con capturas reales, que no se suben porque llevan datos de jugadores, ponlas en `capturas-reales/` (está en `.gitignore`) y ejecuta lo de abajo. Si junto a `foo.png` dejas un `foo.json` con los datos que debería leer, como en los tests de escritorio, compara campo a campo; si no, cuenta cuántos lee.

```sh
TAI_CAPTURAS=capturas-reales npx vitest run bench/realCaptures.test.ts
```

Falla si algún campo sale mal sin aviso. Cómo está hecha la web y por qué, en [docs/arquitectura.md](docs/arquitectura.md).

## Créditos

- Lector de texto: modelos PP-OCRv5 de [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR), con licencia Apache 2.0 (ver `public/paddle/LEEME.txt`), sobre [ONNX Runtime Web](https://onnxruntime.ai/), con licencia MIT.
- Fuentes Inter y Caveat, con licencia SIL Open Font License (`public/fonts`).
- Los escudos del FIB y del ERT, la firma del manager y el pie del informe salen de la plantilla del Informe Oficial del ERT.
- Parte del código viene de [Tai web](https://github.com/SX110903/facesdk-web).

El código de ODIN web tiene licencia MIT: ver [LICENSE](LICENSE). Los modelos, ONNX Runtime Web y las fuentes conservan sus licencias, citadas arriba.
