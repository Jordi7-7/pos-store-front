# Estado de la web

**Esto caduca.** Es una foto con fechas, no una regla; contrástala con `git log` / `git status`. Las reglas viven en `../CLAUDE.md`. Última revisión: 2026-11-22.

## Cifras medidas
| Comprobación | Resultado | Fecha |
|---|---|---|
| `pnpm typecheck` | limpio | 2026-11-30 |
| `pnpm test` | 793 tests, 123 archivos | 2026-11-30 |
| `pnpm lint` | 45 avisos (tope 45, solo baja) | 2026-11-30 |
| `any` escritos a mano (sin `components/ui` ni `routeTree.gen.ts`) | 0 | 2026-11-26 |
| `pnpm e2e` (Playwright) | **36 en verde contra el backend real** (`confirm-dialog` falló una vez en una tanda anterior y pasa solo) (base de desarrollo `pos_store`), incluidos el filtro de existencias, «Buscar» con Enter, el foco del POS, la vista por documentos, crear con variantes y la importación por Excel | 2026-11-25 |

Al empezar el refactor: 22 tests, tope de lint 265, 202 `any`. Si una cifra empeora, algo se rompió.

## Dónde está
**El refactor a cuatro capas está terminado** (el plan por etapas se retiró; su historia queda en git). Contrastado con el código y los commits del 2026-11-05 al 11-09:
- todos los módulos migrados al patrón de capas;
- `HttpClient`/`ApiError` y catálogo `code → mensaje` completo;
- sesión con refresh token en cookie `HttpOnly` y access token en memoria;
- guardas de ruta con permisos (`ROUTE_PERMISSIONS`);
- `clientRequestId` por intento de cobro;
- carrito, arqueo y devoluciones como reglas puras con test (paridad con el backend);
- casos de uso con puertos; tickets con la moneda de la tienda; `POSView`, `CierreModal` y editores troceados.

Pruebas contra el backend real: recorrido por API (2026-11-05) y 14 specs de Playwright en `e2e/`. Desde el 2026-11-09: devoluciones por línea (`saleItemId`), filtro de lotes por tipo y fecha obligatoria en los filtros por fecha (`shared/domain/rules/date-range.ts`).

**Hecho el 2026-11-30, segunda parte (comiteado en `dev`, sin publicar al escribir esto):**
- **Costo de ventas y Existencias valuadas exportan Excel real (`.xlsx`)** en vez de CSV (en su Excel salía todo en una celda). Cantidades, importes y fechas son números y fechas, con filtro y totales; costo de ventas lleva dos hojas (por venta y por producto). Se corrigió de paso que en el Excel con fotos las cantidades enteras podían verse «5.». Se abrió con LibreOffice, no con Microsoft Excel.
- Existencias valuadas: «Actualizar» recargaba sin la sucursal ni la página elegidas, y si fallaba la carga completa el PDF y el Excel salían solo con la página visible sin avisar. **Corregido** (ahora avisa y no genera el archivo), con test.

**Hecho el 2026-11-30 (comiteado en `dev`, sin publicar al escribir esto):**
- **Reportes → Inventario con fotos** (`/reportes/inventario-fotos`): tarjetas con foto grande y cantidades (variantes juntas por foto o separadas; con 1–2 atributos, tabla cruzada o lista; con 3 o más, una columna por atributo, también en el Excel), filtros por categorías, existencias, texto y con/sin foto, precio de venta opcional (nunca el costo), PDF de 4 o 9 fotos por hoja y Excel con las fotos dentro (una fila por variante). Dependencia nueva: `exceljs` (se descarga solo al exportar, ~256 KB comprimido). Probado en Chromium con la compilación real, las cabeceras de seguridad de producción y una API simulada; **sin probar contra el backend real, con fotos de R2, en una impresora ni en Microsoft Excel** (el archivo se abrió con LibreOffice). **Desplegar antes el backend.**

**Hecho el 2026-11-25 (sin comitear al escribir esto):**
- **Crear con variantes en una sola pantalla** (ya no hay asistente de 3 pasos): datos del producto, opciones y tabla de variantes que se arma sola al marcar opciones y **conserva lo escrito** (`syncRows`). SKU derivados de los valores (`PLY-NEGRO-M`), avisos por fila (SKU repetido, venta en 0, bajo el costo, stock con costo 0), Enter baja de fila, se puede pegar desde Excel, y una combinación que no vendes se quita (y se restaura). Reglas en `domain/rules/variable-wizard.ts`; estado en `useVariableProductForm`.
- **Importar productos con variantes desde Excel** (`VariantImportModal`, botón en esa pantalla): lectura tolerante de columnas (`domain/rules/variants-import.ts`), informe por fila antes de guardar y plantilla descargable con ejemplos.
- Vista por documentos en Movimientos (lista de documentos con filtros; se comiteó el 2026-11-25).
- Los atributos se agregan a demanda (buscador + máximo 4 por producto): con decenas de atributos en el catálogo ya no se despliegan todos. Los errores de precios y stock solo se pintan tras el primer intento de guardar.
- `products-wizard.spec.ts` (reescrito) y `products-import-variants.spec.ts` (nuevo) pasan contra el backend real.
- Editar un producto con variantes: cada fila de la tabla muestra qué falla (SKU vacío o repetido, precios negativos) y «Guardar» ya no cierra la ventana si algo no se guardó; «Nueva variante» exige todos los atributos del producto, avisa si la combinación o el SKU ya existen y propone el SKU a partir del SKU base y las opciones (`domain/rules/variant-edit.ts`).
- Fotos por lote (2026-11-27): «Subir fotos por lote» en Galería (`products/presentation/components/bulk-images`). Hasta 200 JPG/PNG/WebP de 7 MB (sin HEIC; el tope de tamaño solo lo aplica la web); los JPG se vuelven a guardar a calidad 0,9 sin cambiar medidas si así ahorran un 10 %. Empareja por SKU, SKU base, nombre del producto o nombre + valores (`POST /products/image-files/match`) y agrega sin borrar (`/assign`). **Desplegar antes el backend. Sin probar en pantalla.**
- Etiquetas, envíos largos (2026-11-27): por Bluetooth la impresora del dueño dejaba de recibir tras 20–28 etiquetas y la web quedaba en «Enviando…». Ahora el envío directo va en tandas de 8 con una pausa de 0,2 s por etiqueta (la impresora del dueño es de 160 mm/s por defecto, intensidad 8, según su autodiagnóstico), permite elegir velocidad e intensidad (TSPL `SPEED`/`DENSITY`), muestra el avance, se puede detener y, si un bloque no se escribe en 30 s, avisa cuántas envió. La causa (memoria de la impresora llena) **no está confirmada y el cambio está sin probar en la impresora**.
- Subida de imágenes en producción (2026-11-27): la `Content-Security-Policy` (`connect-src 'self'`, desde el 2026-11-06) bloqueaba el envío directo a Cloudflare R2; en local no se veía porque Vite no pone cabeceras. Corregido en `security-headers.conf` (con test). **Falta desplegar la web y comprobarlo.**
- Impresoras (2026-11-26): la de tickets y la de etiquetas ya no comparten puerto. El navegador da una sola lista de impresoras vinculadas al sitio y antes cada servicio tomaba «la primera» o «la última»: al vincular solo la de etiquetas, el POS creía tener impresora de tickets y mandaba el ticket por ahí. Ahora cada rol recuerda cuál es la suya (`printing/domain/rules/port-assignment.ts`, `port-registry.ts`; se identifica por fabricante/modelo USB o servicio Bluetooth). Las de tickets vinculadas antes siguen funcionando; la de etiquetas hay que vincularla una vez en «Mi impresora». Con dos impresoras idénticas y sin datos distintos en el navegador (p. ej. dos Bluetooth iguales) se distinguen solo por el orden: no probado con hardware real.
- Etiquetas, segunda impresión (2026-11-26): fallaba con «An unknown system error has occurred» porque el puerto quedaba abierto tras la primera y la conexión Bluetooth ya no servía. Ahora cada envío abre el puerto, escribe, espera a que salga todo y lo cierra (`label-printer.service.ts`). **Pendiente de confirmar con la impresora real.** La impresora de tickets no se tocó.
- Impresión de etiquetas por Bluetooth (2026-11-26): el puerto se cierra solo entre 1,5 y 8 s después de enviar, no en el acto (cortaba el último trabajo: la prueba sacaba solo la regla y una etiqueta suelta no salía) ni se deja abierto (Brave quedaba con el puerto tomado y fallaba «Failed to open serial port»). Si al reabrir el sistema aún está soltando la conexión, se reintenta (5 intentos en unos 9 s) y cada fallo queda en la consola del navegador. **Sin probar en la impresora.**
- Etiquetas por cable USB (2026-11-26): se imprimen con «el controlador del sistema». La web borraba la página a imprimir a los 2 s y la ventana de impresión se quedaba en «Cargando vista previa»; ahora se conserva hasta la siguiente impresión. El Bluetooth de la impresora del dueño sigue fallando (tras cerrar la conexión macOS no la recupera, también sin navegador).
- Importación de variantes por Excel (2026-11-26): la plantilla y la lectura admiten 5 pares atributo/valor (antes 4). La pantalla «Crear con variantes» sigue en 4.
- Etiquetas «solo código de barras» (2026-11-26): en «Imprimir etiquetas» se elige entre etiqueta completa o solo el código con su número pequeño, y en ese modo 2 códigos por etiqueta (arriba y abajo, con línea de corte; la mitad que sobra de un producto se completa con el siguiente). Se guarda por navegador. Para barras de 2 puntos en 50 mm a 203 dpi, SKU de hasta 12 caracteres; si es más largo se avisa en pantalla. **Sin probar en papel.**
- Escáner con la cámara (2026-11-26): botón junto a la búsqueda del POS (continuo: agrega al carrito y sigue; si hay varias coincidencias se cierra para elegir), del listado de productos (busca al instante), del ingreso de compras (suma el producto o una unidad más) y de los formularios de entradas/salidas y conteo de inventario. Usa el lector nativo del navegador (`BarcodeDetector`, Chrome en Android) y, si no hay, ZXing (iPhone, iPad, computadora), que se descarga solo al abrir el escáner (~120 KB comprimido). Exige HTTPS (o localhost). Código en `shared/` (`useBarcodeScanner`, `BarcodeScannerDialog`, `ScanButton`). El escáner muestra sobre la cámara qué se agregó o si el código no existe (borde verde/rojo, pitido distinto, lista de las últimas lecturas con «×2»), deja teclear un código que no lee, ofrece zoom y linterna si el dispositivo los tiene, recuerda la cámara elegida y mantiene la pantalla encendida. Probado con una cámara falsa de Chromium; **sin probar con un teléfono real**.
- Etiquetas adhesivas con código de barras (2026-11-26): un solo diseño (`printing/domain/rules/label-layout.ts`, escala con el tamaño y la resolución 203/300 dpi) dibujado en un canvas; esa misma imagen es la vista previa, lo que se manda a la impresora (TSPL `BITMAP` o ZPL `^GFA`) y lo que se imprime por el controlador del sistema. Se quitó el modo de texto con fuentes de la impresora (salía distinto a la vista previa). La etiqueta de una variante lleva su combinación (`M · Rojo`); una variante sin SKU ya no genera etiqueta. Diálogos rediseñados («Imprimir etiquetas» y «Mi impresora de etiquetas»: tamaños comunes, girar, resolución, conectar, etiqueta de prueba, calibrar rollo). **Pendiente de probar con la impresora real** tras el cambio (la polaridad del bitmap TSPL y la calibración).
- Orden de las opciones: en el catálogo de atributos, el botón «Ordenar las opciones» abre un diálogo con flechas ↑ ↓, «Ordenar como tallas» (XS…3XL o números) y «A–Z»; el orden vale para crear, importar, editar y el selector de variante (el editor de un producto también ordena sus variantes así). Reglas en `domain/rules/option-order.ts`.
- Catálogo de atributos: se pueden eliminar atributos y opciones (con confirmación; el servidor rechaza los que usa alguna variante). Los e2e de variantes ya borran el atributo que crean; las categorías «E2E …» siguen acumulándose (no hay borrado de categorías). El producto simple y su importador no se tocaron.

**Hecho el 2026-11-24 (comiteado):**
- Pantallas de movimientos de inventario (entrada, salida, conteo, traslado), historial filtrado por **categoría** con la columna **Saldo** y ventana de documento.
- Listado de productos: filtro de **existencias** (con existencias, en cero, en negativo) resuelto en el servidor, rediseño de la barra (búsqueda en vivo sin botón «Buscar», «Limpiar filtros» e «Imprimir etiquetas» en la franja de la tarjeta) y paginación arriba y abajo (`PaginationControls` admite `placement`).
- POS: la lista del carrito muestra primero lo último escaneado (el carrito y el ticket siguen en orden de escaneo) y, al completar la venta, el foco vuelve al campo de escaneo (también al cerrar la vista previa del ticket).
- Los e2e de productos pulsan Enter en el buscador (ya no hay botón «Buscar»).

## Falta
- **Catálogo para clientes** (pedido del dueño el 2026-11-30, para más adelante): generar un catálogo con **solo lo disponible**, a partir de «Reportes → Inventario con fotos». Falta decidir diseño, datos que se muestran (precio, tallas, contacto) y cómo se comparte (PDF o enlace). Nunca incluye el costo.
- Repasar a mano 429/403/409 contra el backend real.
- Quitar el último `any` y bajar los avisos de lint.
- Offline: se prepara (repositorios como puertos, `clientRequestId`) pero no se implementa; antes hay que decidir alcance, factura provisional y conflictos.
- Hallazgos abiertos de pruebas: `hallazgos-abiertos.md`.
