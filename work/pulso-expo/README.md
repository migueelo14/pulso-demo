# Pulso Demo (Expo)

Preview en Expo de avisos de **Shopify** (pedidos), **Stripe** (pagos), **Revolut** (transferencias) y **Santander** (transferencias) que se leen como reales: plantillas, sesiones, historial y notificaciones locales con el logo de la plataforma como adjunto, sin datos reales. En Revolut y Santander, el aviso por defecto es «Dinero recibido» con el subtítulo «Transferencia recibida».

## Relación con la app nativa

- La app nativa en Swift, en [`../LarpLocal`](../LarpLocal), es la **fuente de verdad del producto** (funciones, textos y comportamiento).
- Esta carpeta (`work/pulso-expo`) es solo una **preview en Expo Go** para probar la interfaz y los avisos rápidamente en móvil y web. Si hay una diferencia, manda la app nativa.

## Cómo ejecutar

Desde esta carpeta:

```bash
npm install
npm start
```

Otras formas de arranque (definidas en `package.json`):

```bash
npm run web
npm run ios
```

Con `npm start` Expo muestra un QR para abrir el proyecto con Expo Go en el móvil.

## Tests

```bash
npm test
```

Ejecuta los tests de `tests/*.test.mjs` con el runner integrado de Node.

## Sonidos por plataforma

Cada plataforma tiene su tono: Shopify usa el cha-ching oficial de su app (`order_notification.m4a` → `shopify.wav`); Santander, la campanita oficial de su app (`bell.wav` → `santander.wav`); Stripe y Revolut no tienen sonido propio (usan el del teléfono), así que usan los defaults del sistema (`stripe.wav` = «Rebound» de iOS, `revolut.wav` = «Argon» de Android). El interruptor **Sonido del aviso** del editor sigue siendo el on/off: si está apagado, el aviso se programa sin sonido. En Expo Go sonará el predeterminado de iOS, porque Expo Go no incluye los sonidos personalizados en el bundle; el tono de cada plataforma sí sonará en un build propio, fuera de Expo Go. En Android el canal de notificaciones se mantiene con el sonido predeterminado.

## Pedido incremental (solo Shopify)

En el **Editor avanzado**, cuando la plataforma es **Shopify**, aparece el interruptor **Pedido incremental** («Suma 1 al pedido en cada aviso»). Al enviar una prueba o programar una sesión, cada aviso de Shopify usa un pedido consecutivo en orden cronológico (`#1042`, `#1043`, …) y, si la tanda termina bien, se guarda el pedido siguiente para la próxima vez. La **vista previa no incrementa**: muestra siempre el pedido actual de la plantilla. Si falla el envío o la programación, el pedido guardado no avanza. Stripe, Revolut y Santander no se ven afectados. El interruptor se guarda con la plantilla y las copias antiguas sin el campo arrancan en `false`.

## Preview por Snack y QR

- Herramientas de Snack/Expo: `work/expo-tools` (desde aquí: `../expo-tools`).
- QR para Expo Go: [`../../outputs/PulsoDemo-Expo-Go-QR.png`](../../outputs/PulsoDemo-Expo-Go-QR.png).
- Reinicio de la preview de Snack: `work/expo-tools/restart-snack.ps1` (desde aquí: `../expo-tools/restart-snack.ps1`).

## QA en iPhone

Checklist paso a paso en [`QA-IPHONE.md`](QA-IPHONE.md) (19 pasos): escanear el QR, permisos de notificaciones, «Enviar prueba», programar/cancelar sesiones, sonido y modo silencio/Concentración, foto personalizada, títulos «Nuevo pedido #1042» (Shopify), «Pago recibido» (Stripe) y «Dinero recibido» (Revolut y Santander, con subtítulo «Transferencia recibida») y remitente de la plataforma, plantillas (buscar/favorita/duplicar/editar/borrar), historial (Actualizar/Limpiar), prueba web, pedido incremental y persistencia tras reiniciar la app.

## Estructura

| Fichero/carpeta | Qué es |
|---|---|
| `App.js` | Pantalla principal de la preview (Inicio, Plantillas, Historial, Ajustes) |
| `pulso.js` | Datos de ejemplo Shopify/Stripe/Revolut/Santander y lógica compartida (importes, sesiones, notificaciones) |
| `tests/` | Tests automáticos (`npm test`) |
| `assets/` | Iconos, logos de Shopify/Stripe/Revolut/Santander, ilustraciones de pedido/pago y sonidos de aviso |
| `QA-IPHONE.md` | Checklist de prueba en iPhone real con Expo Go |
| `package.json` / `app.json` / `eas.json` | Configuración de Expo y scripts (`start`, `web`, `ios`, `test`) |
