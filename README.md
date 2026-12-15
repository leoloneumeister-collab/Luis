# PDLr · revisión de la versión española

Generación estática con Node 18+ (recomendado 22), HTML y CSS. No se instala nada para compilar o servir. El HTML raíz histórico de Luis no es la web: sirve exclusivamente `dist/`. No actives Pages en la raíz.

## Arranque

Desde el ZIP descomprimido abre la carpeta del proyecto. En el clon original de Luis, usa `git switch pdlr-redesign` y `git pull --ff-only` y conserva `inventario.json` en la raíz. Una copia nueva necesita ese archivo del ZIP. No está versionado en GitHub. No vuelvas a ejecutar el capturador sobre tu única copia.

```sh
node build.mjs
node serve.mjs
```

Abre http://127.0.0.1:4321/ . Detén el servidor con Ctrl+C. Al editar, recompila y recarga. `inventario.json` es la fuente: `text` contiene los textos, `blocks` identifica encabezados y botones y `links` los destinos. Si cambias un título o etiqueta actualiza también su referencia en blocks o links. `content-overrides.json` conserva ajustes editoriales explícitos: `homeMemberCount` fija la cifra de miembros, `homeWorkingGroupCount` junto con `homeWorkingGroupLabel` fijan el total y la etiqueta de los grupos de trabajo, y `homeActiveInitiativesCount` fija la cifra de iniciativas activas en portada. Para capturas repetidas se toma la primera vista ES por URL. `dist.inventory.json` registra las diez rutas originales, títulos, idioma original y corregido, texto, enlaces, controles omitidos y destino; es de auditoría, no publicar.

## Lenguaje de movimiento

La primera pantalla de la portada es negra y vacía, tal como se pidió. El desplazamiento sigue siendo manual y nativo: no hay avance automático, captura de rueda ni saltos. Cada bloque de texto se revela una vez con uno de cinco gestos, y los de los valores tienen significado propio:

- **brote** (Ecología): el texto crece desde abajo, como un tallo.
- **aliento** (Paz): sale de un desenfoque suave y se asienta.
- **latido** (Amor): aparece con un pequeño rebote.
- **marea** y **cinta**: se alternan en el resto de bloques; la marea barre de izquierda a derecha y la cinta se despliega desde arriba.

Otras capas, todas ligeras y sin dependencias: las líneas de un bloque se separan en profundidad al desplazarse (`--sp`, `translate`); una luz cálida sigue al puntero y las tiras de texto cercanas se tiñen con el color del valor (verde, azul, rosa; solo con ratón); las tres cifras de la portada cuentan desde cero al aparecer; el título respira con lentitud; y, donde el navegador lo admite (`animation-timeline: scroll()`), una barra fina indica el avance. El escalonado entre líneas usa `--line`.

El HTML contiene todo el texto desde la respuesta inicial y las cifras finales. Sin JavaScript el contenido sigue en orden, tras la apertura negra. Con `prefers-reduced-motion: reduce` se muestra todo sin transiciones, sin luz, sin barra y sin contadores. Si el script falla, se muestra todo. Las transiciones permanecen declaradas al revelar, para que la animación no se corte. La apertura vacía puede no resultar obvia para todas las personas; se puede quitar eliminando el `div.opening` del generador y su estilo.

## Pruebas

```sh
npm install --no-save --package-lock=false cheerio@1.0.0 marked@15.0.12 playwright@1.56.1
node test.cjs
npx playwright install chromium
# Con el servidor activo en otra terminal:
node browser.cjs
```

Ejecutado en la revisión inicial: compilación, comparación HTML/Markdown con análisis de ambos formatos, enlaces internos y anclas, títulos y descripciones únicos, canónicas, Open Graph, estructura JSON-LD, sitemap, comprobación básica de robots y llms, cabeceras declaradas y modificación temporal de la fuente. Siete pares, 112 enlaces internos. Contraste calculado 18,93:1. Se probó el manejador de respuestas localmente sin conexión de red; no se comprobaron servidores externos.

Pendiente: Chromium a 320, 390, 768 y 1440 px con teclado, foco, reducción de movimiento y sin JS. El script aproxima el reflujo al 200 % reduciendo el ancho CSS, no sustituye el zoom real. Revisar también en Safari y Chrome al 200 %, lectura con VoiceOver, foco no oculto, espaciado de texto, enlaces y recortes línea a línea. Medir Lighthouse sobre cada ruta local. No se certifica WCAG 2.2 AA.

## Rutas y límites editoriales

Mantener `/`, `/about`, `/values`, `/initiatives`, `/get-involved`, `/news` y `/contact` sin redirecciones. Mantener `#donate`, `#ecology`, `#peace`, `#love`. No redirigir `/privacy` a la portada: falta su texto; integrar la captura ES con h1 y revisar el enlace al recibirlo. `/robots.txt` y `/sitemap.xml` se regeneran porque las capturas solo incluían cabecera y pie. No hay traducciones verificadas: no se genera hreflang ni selector; para añadir idiomas se necesitan exportaciones por idioma y relación de equivalencias recíprocas. `llms.txt` es solo un índice opcional.

No hay envíos ni cobros. Se conservan como texto los rótulos de campos y cantidades, no como formularios. Confirmar antes de publicar privacidad y consentimiento, inicio de sesión, alta, donaciones, RSVP, boletín, envíos, descargas, detalles de iniciativas, propuestas, noticias completas y respuestas de preguntas frecuentes. Faltan destinos o vistas desplegadas. La navegación de voluntariado cruza a iniciativas y al bloque de voluntariado; los enlaces de correo usan direcciones de la captura. El enlace vacío # no se reproduce. Validar editorialmente cifras incompatibles (12 miembros frente a 67 y 33 locales; 2 iniciativas frente a ocho activas), eventos sin año frente a portada sin eventos, y rechazo de donaciones. No corregir cifras sin aprobación.

## Despliegue futuro, solo tras revisión

1. Confirmar reglas privadas con el administrador: incorporar las directivas aplicables a `User-agent: *` en `private-rules.txt` antes de compilar y conservar la configuración de acceso y reglas específicas existentes del servidor. No usar robots como control de acceso.
2. Compilar desde un directorio limpio, probar y copiar únicamente `dist/` a un entorno de revisión protegido. Raíz de dominio, no subcarpeta. Las canónicas apuntan al dominio original previsto. Configurar rutas sin extensión a sus `.html`, `/` a `index.html` y 301 de `.html` al nombre limpio. En plataformas compatibles incluir `_headers`; en otras replicar cada regla Markdown. No usar fallback de SPA. El servidor local es de desarrollo.
3. Verificar respuestas reales, p. ej. `curl -I http://127.0.0.1:4321/values.md` debe indicar `text/markdown` y `Link: <https://www.pdlr.es/values>; rel="canonical"`. Comprobar también mapa, robots, 404 y todos los destinos. No sustituir la web original sin autorización y copia de reversión.
