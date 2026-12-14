# Pulso Demo — Estado a 2026-12-10

## 1) Qué hay

- **Vía nativa Swift:** proyecto en `work/LarpLocal/`, IPA **sin firmar** preparado para Sideloadly en la raíz del proyecto (`MiApp.ipa`; copia antigua en `outputs/PulsoDemo-unsigned.ipa`). GitHub Actions genera ambos en el artefacto `PulsoDemo-iPhone-ARM64`. Guía completa en `INSTALAR.md` (raíz, con copias iguales en `outputs/` y `work/LarpLocal/`): descarga, firma con Apple ID gratuito, renovación automática por daemon y alternativa SideStore. En `outputs/` siguen `PulsoDemo-iPhone-proyecto.zip`, el QR y las copias de la guía.
- **Vía Expo (preview):** proyecto en `work/pulso-expo/` (Expo ~58.1.2, React Native 0.88.2, según `package.json`) para probar con Snack/QR. En `outputs/` están `PulsoDemo-Expo-Go-QR.png` (Expo Go) y `PulsoDemo-QR-descarga.png` (descarga).

## 2) Fuente de verdad y contrato DEMO

- `PRODUCT.md` manda en producto: en el iPhone se preparan y programan avisos **de demostración** de pedido (Shopify), pago (Stripe) y dinero recibido (Revolut y Santander); el caso principal es editar, comprobar y ensayar una secuencia **sin conexión**, con vista previa junto a las acciones de prueba y programación, SF Pro y modo oscuro inicial. La identidad es propia de Pulso; Shopify, Stripe, Revolut y Santander solo identifican las categorías de contenido.
- El contrato DEMO ejecutable de la vía Expo está en `pulso.js` y lo fijan los tests: plataformas `Shopify`/`Stripe`/`Revolut`/`Santander`, títulos sin prefijo `DEMO ·` (Shopify: `<detalle> <pedido>`, p. ej. `Nuevo pedido #1042`; Stripe: `Pago recibido`; Revolut y Santander: `Dinero recibido`), subtítulo con tienda y artículos (en Stripe/Revolut/Santander, el concepto) y pedido con orden `#1042` (antes `DEMO-1042`, migrado al cargar). Revolut y Santander son editables como las demás. `outputs/INSTALAR.md` manda para la vía nativa (GitHub Actions → IPA → Sideloadly). El editor avanzado ofrece «Pedido incremental» en Shopify: avisos consecutivos y pedido final guardado.

## 3) Hecho en la vía Expo

- Carga: `sanitizeSaved()`/`cleanTemplate()`/`cleanConfig()` en `App.js` validan tipos y valores (moneda, modo de importe, posición, separador, tipo/grupo/cadencia) y, al restaurar, limitan plantillas a 200 e historial a 600.
- Carga: si el JSON guardado no valida, queda respaldo en `pulso-demo-expo/v1/respaldo` y se abren los valores de muestra; si falla la lectura, `saveBlocked` impide sobrescribir lo guardado.
- Notificaciones: `permitNotifications()` pide permiso en iOS (alerta y sonido, sin badge) con `deadline()` de 45 s, acepta el estado provisional y, si no hay permiso, indica la ruta en Ajustes.
- Notificaciones: `schedule()` descuenta los avisos ya pendientes (tope de 60 en `pulso.js`), prepara los adjuntos con timeout, programa con `Promise.allSettled` (admite éxito parcial) y respeta el `sound` de la plantilla; en web simula con temporizadores.
- Historial: `reconcileHistory()` cruza pendientes y presentadas del sistema y marca «Visible en el centro de notificaciones», «Hora pasada · entrega sin verificar» o «Ya no figura como pendiente»; `clearHistory()` conserva solo los programados futuros.
- Plantillas: guardar avisa al llegar a 200, la búsqueda filtra por nombre o plataforma y eliminar pide confirmación en nativo (`removeTemplate`).
- Tests: `npm test` ejecuta `tests/*.test.mjs` (`defaults`, `demo-contract`, `formatted`, `notification`, `plan`); verificado hoy: 115 tests, 115 pass, 0 fail.

## 4) Pendiente

- **Probar en iPhone real** con `work/pulso-expo/QA-IPHONE.md` (18 pasos: QR, permisos, «Enviar prueba», programar/cancelar una sesión corta, sonido off, silencio/Concentración, foto personalizada, título con el pedido `#1042`, plantillas, historial, prueba web y persistencia tras reiniciar). La hoja está sin rellenar: no consta prueba ejecutada.
- **Firmar `MiApp.ipa` con Sideloadly:** el IPA está sin firmar; la firma gratuita dura **7 días** y se renueva con la misma cuenta de Apple y el mismo identificador (`com.pulsodemo.local`). Renovación automática con el daemon de Sideloadly (marcar *automatic refresh* + Wi‑Fi sync) y alternativa SideStore; no hay CLI oficial (`INSTALAR.md` §4).
- **Commits en `pulso-expo`:** rama `master` limpia en `ededb07` («feat(preview): remitente de la tarjeta = plataforma y adjunto contain», 2026-12-10) sobre `dc3781c` y `0d0ecda`. **Sin remoto**: nada subido a GitHub. Nativa en `origin/main`: `7bcbea9`.
- **Build EAS si se quiere app propia:** `eas.json` ya define perfiles `development`, `preview` y `production`, pero no consta ningún build ejecutado.

## 5) Cómo retomar

```powershell
# Vía Expo: tests y preview (Snack/QR)
cd C:\Users\MiguelRedondoOrillan\Documents\Codex\2026-12-09\files-pasted-by-the-user-aqu\work\pulso-expo
npm test
npm start            # o: npm run ios | npm run web
git status --short --branch

# Vía nativa: comprobar el IPA y seguir INSTALAR.md (§1–4)
Get-FileHash .\MiApp.ipa -Algorithm SHA256
python work\LarpLocal\Scripts\verify_ipa.py .\MiApp.ipa
# Después: firmar e instalar con Sideloadly (INSTALAR.md §3) y renovar a los 7 días (§4)
```
