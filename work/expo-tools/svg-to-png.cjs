// Convierte los SVG de Shopify y Stripe en mosaicos PNG de 512×512 con el fondo
// de la categoría horneado, para usarlos como identidad visual de los avisos
// (mosaico de la vista previa y adjunto de la notificación).
// Uso: node work/expo-tools/svg-to-png.cjs
const sharp = require('sharp');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const downloads = 'C:/Users/MiguelRedondoOrillan/Downloads';
const jobs = [
  {
    source: `${downloads}/shopify-logo.svg`,
    background: '#f2f8ee',
    targets: ['work/pulso-expo/assets/ShopifyLogo.png', 'work/LarpLocal/LarpLocal/Resources/ShopifyLogo.png'],
  },
  {
    source: `${downloads}/stripe.svg`,
    background: '#635bff',
    targets: ['work/pulso-expo/assets/StripeLogo.png', 'work/LarpLocal/LarpLocal/Resources/StripeLogo.png'],
  },
];

(async () => {
  for (const job of jobs) {
    const tile = await sharp(job.source)
      .resize(512, 512, { fit: 'contain', background: job.background })
      .png()
      .toBuffer();
    for (const target of job.targets) {
      const destination = path.join(root, target);
      await sharp(tile).toFile(destination);
      console.log('OK', destination);
    }
  }
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});