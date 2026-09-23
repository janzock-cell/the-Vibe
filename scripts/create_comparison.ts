import fs from 'fs';
import path from 'path';
import sharp, { OverlayOptions } from 'sharp';

export async function createSideBySide(
  inputImages: { path: string; label: string }[],
  generatedImage: { path: string; label: string },
  outputPath: string,
  targetHeight: number = 1920
) {
  console.log(`Erstelle Side-by-Side-Vergleich nach: ${outputPath}`);

  const allImages = [...inputImages, generatedImage];
  const processedBuffers: { buffer: Buffer; width: number; height: number; label: string }[] = [];

  for (const img of allImages) {
    if (!fs.existsSync(img.path)) {
      throw new Error(`Bild nicht gefunden: ${img.path}`);
    }

    // Resize to fixed height while maintaining aspect ratio
    const resized = await sharp(img.path)
      .resize({ height: targetHeight, fit: 'inside' })
      .toBuffer({ resolveWithObject: true });

    processedBuffers.push({
      buffer: resized.data,
      width: resized.info.width,
      height: resized.info.height,
      label: img.label
    });
  }

  // Calculate total canvas width + padding
  const separatorWidth = 8;
  const headerHeight = 70;
  const totalWidth = processedBuffers.reduce((sum, img) => sum + img.width, 0) + (processedBuffers.length - 1) * separatorWidth;
  const canvasHeight = targetHeight + headerHeight;

  // Create composite operations
  let currentX = 0;
  const compositeOps: OverlayOptions[] = [];

  // Generate SVG overlays for banners/labels
  for (let i = 0; i < processedBuffers.length; i++) {
    const item = processedBuffers[i];
    const isGenerated = i === processedBuffers.length - 1;
    const bannerColor = isGenerated ? '#10b981' : '#3b82f6';
    const textColor = '#ffffff';
    const safeLabel = item.label.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    // SVG Banner
    const labelSvg = Buffer.from(`
      <svg width="${item.width}" height="${headerHeight}" xmlns="http://www.w3.org/2000/svg">
        <rect width="${item.width}" height="${headerHeight}" fill="#0f172a" />
        <rect x="0" y="${headerHeight - 4}" width="${item.width}" height="4" fill="${bannerColor}" />
        <text x="50%" y="42" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="bold" fill="${textColor}" text-anchor="middle" letter-spacing="1">
          ${safeLabel}
        </text>
      </svg>
    `);

    // Place Banner at top
    compositeOps.push({
      input: labelSvg,
      top: 0,
      left: currentX
    });

    // Place Image below banner
    compositeOps.push({
      input: item.buffer,
      top: headerHeight,
      left: currentX
    });

    currentX += item.width;

    // Add separator if not last
    if (i < processedBuffers.length - 1) {
      const sepSvg = Buffer.from(`
        <svg width="${separatorWidth}" height="${canvasHeight}" xmlns="http://www.w3.org/2000/svg">
          <rect width="${separatorWidth}" height="${canvasHeight}" fill="#334155" />
        </svg>
      `);
      compositeOps.push({
        input: sepSvg,
        top: 0,
        left: currentX
      });
      currentX += separatorWidth;
    }
  }

  // Base canvas with dark background
  await sharp({
    create: {
      width: totalWidth,
      height: canvasHeight,
      channels: 4,
      background: { r: 15, g: 23, b: 42, alpha: 1 }
    }
  })
    .composite(compositeOps)
    .jpeg({ quality: 92 })
    .toFile(outputPath);

  console.log(`✅ Side-by-Side-Vergleich fertig: ${outputPath} (${totalWidth}x${canvasHeight})`);
}

async function run() {
  // 1. Lena Vergleich (Porträt + Statur vs Generiert)
  const lenaPortrait = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\lena_standard_portrait.jpg';
  const lenaFullbody = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\lena_standard_fullbody.jpg';
  const lenaResult = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\test_lena_ergebnis.jpg';
  const lenaOutput = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\vergleich_lena_nebeneinander.jpg';

  if (fs.existsSync(lenaPortrait) && fs.existsSync(lenaFullbody) && fs.existsSync(lenaResult)) {
    await createSideBySide(
      [
        { path: lenaPortrait, label: 'ORIGINAL: PORTRÄT' },
        { path: lenaFullbody, label: 'ORIGINAL: GANZKÖRPER' }
      ],
      { path: lenaResult, label: 'GENERIERTE SZENE (2K)' },
      lenaOutput,
      1600
    );
  }

  // 1b. Lena V2 Vergleich (Korrektur Kinn & Mund)
  const lenaResultV2 = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\test_lena_ergebnis_v2.jpg';
  const lenaOutputV2 = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\vergleich_lena_nebeneinander_v2.jpg';

  if (fs.existsSync(lenaPortrait) && fs.existsSync(lenaFullbody) && fs.existsSync(lenaResultV2)) {
    await createSideBySide(
      [
        { path: lenaPortrait, label: 'ORIGINAL: PORTRÄT' },
        { path: lenaFullbody, label: 'ORIGINAL: GANZKÖRPER' }
      ],
      { path: lenaResultV2, label: 'V2: KORREKTUR KINN & MUND (2K)' },
      lenaOutputV2,
      1600
    );
  }

  // 2. Markus Vergleich (Original vs Generiert)
  const markusOriginal = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\original Foto.jpg';
  const markusResult = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\test_phase1_2_ergebnis.jpg';
  const markusOutput = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\vergleich_markus_nebeneinander.jpg';

  if (fs.existsSync(markusOriginal) && fs.existsSync(markusResult)) {
    await createSideBySide(
      [
        { path: markusOriginal, label: 'ORIGINAL: REFERENZ' }
      ],
      { path: markusResult, label: 'GENERIERTE SZENE (2K)' },
      markusOutput,
      1600
    );
  }
}

run().catch(err => {
  console.error('Fehler bei Side-by-Side:', err);
});
