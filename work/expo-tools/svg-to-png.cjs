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
  {
    source: path.join(__dirname, 'revolut.svg'),
    background: '#f4f5f7',
    padding: 56,
    targets: ['work/pulso-expo/assets/RevolutLogo.png', 'work/LarpLocal/LarpLocal/Resources/RevolutLogo.png'],
  },

];

(async () => {
  for (const job of jobs) {
    const size = 512 - 2 * (job.padding ?? 0);
    const image = sharp(job.source)
      .resize(size, size, { fit: 'contain', background: job.background });
    const tile = job.padding
      ? await image.extend({ top: job.padding, bottom: job.padding, left: job.padding, right: job.padding, background: job.background }).png().toBuffer()
      : await image.png().toBuffer();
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