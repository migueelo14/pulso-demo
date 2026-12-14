# CONTINUAR — Pulso Demo (documento para seguir desde otro chat)

> Documento de traspaso creado el 2026-12-10. Léelo entero antes de tocar código.
> Si algo de aquí contradice lo que veas en disco, manda el disco (y actualiza este documento).

## 1. Qué es esto

**Pulso Demo**: app para que los creadores preparen y programen en su iPhone avisos
de pedido (Shopify), de pago (Stripe) y de dinero recibido (Revolut y Santander) **con aspecto
real**, sin conexión una vez instalados. Spec corta en `PRODUCT.md` (raíz del proyecto):
plataforma iOS, identidad propia, contenido editable y sin marca demo.

Dos vías conviven en este proyecto:

| Vía | Ruta | Estado |
|---|---|---|
| Nativa iOS (Swift) | `work\LarpLocal\` | Fuente de verdad de producto. GitHub Actions genera `MiApp.ipa` (sin firmar, en la raíz) y el artefacto `PulsoDemo-iPhone-ARM64`. Ver `work\LarpLocal\TECNICA.md` y `INSTALAR.md` (raíz). |
| Expo (React Native) | `work\pulso-expo\` | Preview en Expo Go/Snack, donde se hizo todo el trabajo de esta sesión. No es una segunda app: es la maqueta/prototipo de la misma demo. |

Raíz del proyecto:
`C:\Users\MiguelRedondoOrillan\Documents\Codex\2026-12-09\files-pasted-by-the-user-aqu`

## 2. Estado verificado (2026-12-10, al cerrar)

- `work\pulso-expo`: **115/115 tests** (`npm test`), `expo export` web e iOS sin errores.
- Commits de Expo: **`dc3781c`** «feat(pulso): avisos que se leen como reales con logos de Shopify y Stripe» y **`ededb07`** «feat(preview): remitente de la tarjeta = plataforma y adjunto contain», sobre `0d0ecda`, rama `master`. Árbol limpio. **Sin remoto**: nada está subido a GitHub.
- Nativa (`work\LarpLocal`, `origin/main`): `49bd5ae` + `8e880c6` + **`7bcbea9`** pusheados. `build-ios.yml` dispara en push a `main` y corre pruebas por defecto. Los runs de `49bd5ae` y `8e880c6` fallaron al compilar (`let` pasado como `inout` y `title` no mutable en `migrateLegacyTexts`); arreglado en `7bcbea9`.
- Servidor Snack **vivo** al cerrar: node `work\expo-tools\share-preview.cjs`
  (PID en `work\expo-tools\snack.pid`; compruébalo, puede haber cambiado).
  URL/canal estable reutilizado; el QR válido es `outputs\PulsoDemo-Expo-Go-QR.png`.
- Captura web actual sin recorte: `work\expo-tools\pulso-web-current.png` (500 px).
- Assets verificados por hash/dimensiones contra la nativa (Pedido/Pago 512, sonidos wav, icono 1024).
- **Avisos que se leen como reales (2026-12-10, ampliado con Revolut).** Contrato sin `DEMO · ` en ambas vías
  (`pulso.js: notification()` y `NotificationPreview.swift`): título Shopify
  `<detalle> <pedido>` (`Nuevo pedido #1042`), subtítulo `tienda · artículos` o concepto
  de Stripe/Revolut/Santander; Revolut y Santander usan por defecto «Dinero recibido» / «Transferencia recibida»
  y son editables. Logos oficiales de Shopify/Stripe/Revolut/Santander
  (SVG de `Downloads\` convertidos con `work\expo-tools\svg-to-png.cjs`) como mosaico de
  la vista previa y adjunto por defecto; campo `visibleName` eliminado. Datos guardados
  migrados al cargar (pedido `DEMO-1042` → `#1042`, subtítulos y títulos `DEMO · ` del
  historial reescritos). Tests Expo **115/115**; nativo sin compilar en Windows (el CI de
  `7bcbea9` está en curso).
- Memoria larga de la sesión en la bóveda de Obsidian:
  `Chats\2026-12-10 - Pulso avisos que se leen como reales.md` y entradas en `MEMORY.md` (2026-12-10).

## 3. Decisiones cerradas (no reabrir sin decirlo)

1. **Identidad**: «Pulso Demo», bundle `com.pulsodemo.local` en ambas vías
   (`app.json` ya alineado con la nativa). Nombre de paquete y slug Expo se mantienen.
2. **Avisos que se leen como reales (decisión 2026-12-10)**: sin prefijo `DEMO · `; el
   título de Shopify es `<detalle> <pedido>` (`Nuevo pedido #1042`) y el subtítulo manda
   la tienda (o el concepto de Stripe/Revolut/Santander); la etiqueta «Demo» salió de la tarjeta de la
   vista previa y el remitente de esa tarjeta es la plataforma (Shopify/Stripe/Revolut/Santander),
   coherente con el logo — «Pulso Demo» queda solo como identidad de la app. En el iOS
   real el emisor sigue siendo Expo Go, o «Pulso Demo» en un build propio (iOS no
   permite suplantar el remitente). Los datos guardados bajo el contrato antiguo se
   migran al cargar en ambas vías.
   - Excepción deliberada de realismo: el pedido por defecto es **`#1042`** en Expo
     (la nativa usaba `DEMO-1042`); hay migración de datos guardados en ambos sentidos según el caso.
3. **Contenido del aviso** (contrato en `pulso.js: notification()`, espejo en la nativa
   `NotificationPreview.swift`): título `<detalle> <pedido>` en Shopify (sin duplicar el
   pedido si ya viene en el detalle) y `<detalle>` en Stripe, Revolut y Santander; Revolut y Santander usan por
   defecto «Dinero recibido» con concepto «Transferencia recibida» (editable). Subtítulo =
   `tienda · artículos` o concepto («Información adicional»/«Subtítulo» solo de rescate); cuerpo
   `importe \n details \n body` donde details Shopify = `tienda · pedido · artículos` y
   Stripe/Revolut/Santander = concepto. El subtítulo ya se envía al aviso real (`content.subtitle`) y los
   avisos de una sesión se agrupan con `threadIdentifier: pulso-<batch>`.
   - **Pedido incremental** (editor avanzado, solo Shopify): campo booleano `incrementalOrder` (default
     false). Cada aviso de una tanda usa un pedido consecutivo (`#1042`, `#1043`…), conservando prefijo y
     ceros; el pedido final queda guardado tras enviar/programar con éxito. La vista previa no incrementa.
4. **Assets**: la identidad visual de los avisos son los **logos oficiales de Shopify,
   Stripe, Revolut y Santander** (SVG de `Downloads\`, simpleicons y Wikimedia, convertidos
   a PNG 512 px con `work\expo-tools\svg-to-png.cjs` y `santander-png.py`), usados como mosaico de la vista previa y adjunto
   por defecto sin suplantar el remitente. Las ilustraciones propias 512 de la nativa
   (Pedido/Pago) siguen existiendo como opciones «Ilustración de pedido/pago», junto con
   PulsoMark propio, icono 1024 de la nativa, splash oscuro generado
   (`assets\splash-pulso.png`) y adaptativos Android regenerados (traza de pulso).
5. **Sonidos por plataforma** (2026-12-14): cada plataforma tiene su WAV en ROM
   extraído de la app oficial cuando existe: `shopify.wav` (`order_notification.m4a`
   oficial, el cha-ching real), `santander.wav` (`bell.wav` oficial, único audio del
   APK de Santander ES); Stripe y Revolut no tienen sonido propio (usan el del
   teléfono, verificado en APK y docs), así que usan los defaults del sistema:
   `stripe.wav` = «Rebound» de iOS (desde iOS 17) y `revolut.wav` = «Argon» de AOSP.
   Generados por `work\expo-tools\make-platform-sounds.py` y copiados en
   `work\pulso-expo\assets\sounds\` y `work\LarpLocal\LarpLocal\Sounds\`. En la nativa
   son el `SoundKind` por defecto de cada plataforma (los antiguos `.order`/`.payment`
   se migran al leer). En Expo Go suena el de sistema (`'default'`); en build propio
   se usa el fichero de la plataforma. `pedido.wav`/`pago.wav` genéricos se conservan
   por compatibilidad.
6. **Límites**: sesión máx. 60 avisos, plantillas máx. 200, historial máx. 600.
   La prueba cuenta pendientes reales (tope iOS 64) antes de enviar.
7. **Persistencia Expo**: un solo JSON en AsyncStorage (`pulso-demo-expo/v1`) **saneado
   al cargar** (`sanitizeSaved`); si lo guardado es inválido se deja respaldo en
   `pulso-demo-expo/v1/respaldo` y no se sobrescribe a ciegas. Fotos nativas a fichero
   (`Paths.document`, se guarda la URI); en web siguen como data-URI base64.

## 4. Cómo retomar (comandos PowerShell, desde la raíz del proyecto)

```powershell
cd work\pulso-expo
npm test                                   # 115 tests con node --test "tests/*.test.mjs"
npx expo export --platform web --output-dir "$env:TEMP\pulso-check"   # humo web
npx expo export --platform ios --output-dir "$env:TEMP\pulso-check-ios"
npm start                                  # Metro local (alternativa al Snack)
```

Preview en Expo Go (vía Snack, sin Metro): el proceso ya debería estar vivo.
Si no responde o tras cambiar dependencias de `package.json`:

```powershell
powershell -ExecutionPolicy Bypass -File work\expo-tools\restart-snack.ps1
```

El script verifica el PID y su línea de comandos antes de parar nada y reutiliza
el mismo canal/URL. Con el watcher activo, los cambios en `App.js`/`pulso.js`/PNG
se republican solos (400 ms); los de dependencias exigen reinicio.

## 5. Pendiente (solo humano / decisión del usuario)

1. **Probar en iPhone real** siguiendo `work\pulso-expo\QA-IPHONE.md` (18 pasos:
   QR, permisos, prueba, sesión, silencio/Concentración, foto, título DEMO/`#1042`,
   plantillas, historial, web, persistencia). Nada de esto está marcado como ejecutado.
2. **Firmar `MiApp.ipa`** con Sideloadly (cuenta Apple gratuita, 7 días) según
   `INSTALAR.md` (descarga del artefacto, renovación automática y manual), o seguir usando Expo Go según `INSTALAR-EXPO.md`.
3. **GitHub/EAS si se quiere**: crear remoto para `pulso-expo` y push; para build propio,
   cuenta Expo + `eas login`/`eas init` (perfiles ya definidos en `work\pulso-expo\eas.json`;
   falta `projectId`/`owner`). Guía completa en `IOS-BUILD.md`. En Windows no hay prebuild local (exige macOS).
4. ~~**Theme del «full real»**~~ **Cerrado el 2026-12-10**: el usuario eligió avisos que
   se leen como reales con los logos oficiales de Shopify/Stripe (ver §3.2 y §3.4).
   Técnicamente el remitente real seguirá siendo la app contenedora («Expo Go» en Expo
   Go, «Pulso Demo» en un build propio).

## 6. Mapa rápido de ficheros

| Ruta | Qué es |
|---|---|
| `PRODUCT.md` | Spec corta del producto (iOS, identidad propia, demo identificada) |
| `ESTADO.md` | Foto del proyecto y pendientes (doc de estado, no de traspaso) |
| `INSTALAR-EXPO.md` / `IOS-BUILD.md` | Probar vía Expo Go / generar build EAS |
| `INSTALAR.md` + `MiApp.ipa` (raíz) | Ruta IPA/Sideloadly: guía de instalación y renovación, IPA sin firmar |
| `work\pulso-expo\App.js` | Toda la UI Expo + servicios (~1000 líneas) |
| `work\pulso-expo\pulso.js` | Lógica pura: importes, `notification()`, planificador de sesiones |
| `work\expo-tools\santander-png.py` | Genera `SantanderLogo.png` 512 px (llama blanca sobre rojo) desde el SVG oficial |
| `work\expo-tools\svg-to-png.cjs` | Convierte los SVG de Shopify/Stripe/Revolut en PNG 512 px (necesita `sharp`, devDep de `expo-tools`) |
| `work\pulso-expo\assets\ShopifyLogo.png` / `StripeLogo.png` / `RevolutLogo.png` / `SantanderLogo.png` | Logos de categoría: mosaico de la vista previa y adjunto por defecto |
| `work\pulso-expo\tests\` | 115 tests: `defaults`, `demo-contract`, `formatted`, `notification`, `plan` |
| `work\pulso-expo\QA-IPHONE.md` | Checklist de validación en iPhone (18 pasos) |
| `work\pulso-expo\assets\sounds\` | wav de pedido/pago (para build futuro) |
| `work\expo-tools\share-preview.cjs` | Publica/edita la preview en Snack (con watcher) |
| `work\expo-tools\restart-snack.ps1` | Reinicio seguro del servidor Snack |
| `work\LarpLocal\` | App nativa Swift (fuente de verdad) + `TECNICA.md` |

## 7. Limitaciones conocidas (no sorpresas, están asumidas)

- Swift no se compila en este Windows: la nativa solo se verifica por lectura/CI.
- La preview Banner/Bloqueo/Expandida es maqueta: el modo lo decide iOS (el aviso llega
  colapsado; Bloqueo no se puede forzar con la app abierta).
- El placeholder de la vista previa en Aleatorio usa el punto medio del rango; el aviso
  real usa un importe aleatorio por aviso (en web el banner ya muestra el generado).
- Fallback de foto: si falla la copia a fichero en nativo, `asset.base64` no se pidió
  al picker, así que no hay rescate real (queda el error claro).
- El watcher de Snack no detecta errores de sintaxis al recargar (valida dependencias,
  no el código): tras editar a lo bestia, mira `snack-error.log` y la consola de Expo Go.
- `saveBlocked`: si la lectura inicial falla dos veces, la app no guarda hasta reiniciar
  (protección deliberada para no sobrescribir lo guardado).
- Capturas web: usar viewport ≥500 px o emulación CDP; con `--window-size=390` Chrome
  recorta por la derecha (layout mínimo ~500 px).

## 8. Primera acción sugerida en el próximo chat

1. Comprobar que el Snack sigue vivo (`snack.pid`) y que `npm test` sigue en 115.
2. Preguntar al usuario si ya probó en iPhone (QA) o si quiere primero el remoto/build.
3. Si se toca `App.js`, exportar web+iOS y dejar que el watcher republique (o reiniciar Snack).
4. Actualizar este documento y la nota de la bóveda al cerrar.
