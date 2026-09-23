import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

async function cropFace() {
  const input = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\lena_standard_portrait.jpg';
  const meta = await sharp(input).metadata();
  console.log('Original dimensions:', meta.width, 'x', meta.height);

  if (!meta.width || !meta.height) return;

  // Lena's head is located in the upper center of the sitting photo
  // Let's extract a 1:1 square crop centered on her head/face/neck
  const cropWidth = Math.round(meta.width * 0.55);
  const cropHeight = cropWidth;
  const left = Math.round((meta.width - cropWidth) / 2);
  const top = Math.round(meta.height * 0.05);

  console.log('Crop region:', { left, top, width: cropWidth, height: cropHeight });

  const cropOutput = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\lena_face_crop.jpg';

  await sharp(input)
    .extract({ left, top, width: cropWidth, height: cropHeight })
    .resize(1024, 1024, { fit: 'cover' })
    .jpeg({ quality: 95 })
    .toFile(cropOutput);

  console.log('✅ Face crop created:', cropOutput);
}

cropFace().catch(console.error);
