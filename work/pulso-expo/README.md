# Pulso Demo (Expo)

Preview en Expo de avisos de **Shopify** (pedidos) y **Stripe** (pagos) que se leen como reales: plantillas, sesiones, historial y notificaciones locales con el logo de la plataforma como adjunto, sin datos reales.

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

## Preview por Snack y QR

- Herramientas de Snack/Expo: `work/expo-tools` (desde aquí: `../expo-tools`).
- QR para Expo Go: [`../../outputs/PulsoDemo-Expo-Go-QR.png`](../../outputs/PulsoDemo-Expo-Go-QR.png).
- Reinicio de la preview de Snack: `work/expo-tools/restart-snack.ps1` (desde aquí: `../expo-tools/restart-snack.ps1`).

## QA en iPhone

Checklist paso a paso en [`QA-IPHONE.md`](QA-IPHONE.md) (18 pasos): escanear el QR, permisos de notificaciones, «Enviar prueba», programar/cancelar sesiones, sonido y modo silencio/Concentración, foto personalizada, título «Nuevo pedido #1042» y remitente de la plataforma, plantillas (buscar/favorita/duplicar/editar/borrar), historial (Actualizar/Limpiar), prueba web y persistencia tras reiniciar la app.

## Estructura

| Fichero/carpeta | Qué es |
|---|---|
| `App.js` | Pantalla principal de la preview (Inicio, Plantillas, Historial, Ajustes) |
| `pulso.js` | Datos de ejemplo Shopify/Stripe y lógica compartida (importes, sesiones, notificaciones) |
| `tests/` | Tests automáticos (`npm test`) |
| `assets/` | Iconos, logos de Shopify/Stripe, ilustraciones de pedido/pago y sonidos de aviso |
| `QA-IPHONE.md` | Checklist de prueba en iPhone real con Expo Go |
| `package.json` / `app.json` / `eas.json` | Configuración de Expo y scripts (`start`, `web`, `ios`, `test`) |
