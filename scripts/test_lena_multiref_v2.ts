import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import { GoogleGenAI, HarmCategory, HarmBlockThreshold } from '@google/genai';
import { createSideBySide } from './create_comparison';

const SAFETY_SETTINGS = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
];

const faceCropPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\lena_face_crop.jpg';
const fullbodyPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\lena_standard_fullbody.jpg';
const originalPortraitPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\lena_standard_portrait.jpg';
const outputPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\test_lena_ergebnis_v2.jpg';
const comparisonPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\vergleich_lena_nebeneinander_v2.jpg';

async function main() {
  console.log('=== TEST-RENDER V2: LENA MIT FORMATFÜLLENDEM CROP + BREITEM MUND & KINN ===');

  if (!fs.existsSync(faceCropPath) || !fs.existsSync(fullbodyPath)) {
    console.error('Testbilder nicht gefunden!');
    process.exit(1);
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    console.error('Kein API-Key gefunden!');
    process.exit(1);
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'the-vibe-studio-lena-v2' } }
  });

  const faceBase64 = fs.readFileSync(faceCropPath).toString('base64');
  const fullbodyBase64 = fs.readFileSync(fullbodyPath).toString('base64');

  console.log('Referenzen geladen:');
  console.log(`- Bild 1 (1024px Headshot-Crop): ${faceCropPath}`);
  console.log(`- Bild 2 (Ganzkörper-Statur): ${fullbodyPath}`);

  const scenePrompt = "Ganzkörper-High-End-Fashion-Fotografie in einem modernen, minimalistischen Edelstahl-Aufzug mit vertikalen kühlen LED-Lichtleisten. Elegantes Styling in schwarzem tailliertem Designer-Hosenanzug aus feinem Leder, schwarze High Heels mit glitzernden Kristall-Knöchelriemchen. Selbstbewusste, elegante Pose, cooler Blick.";

  const multiReferenceDirective = `MULTI-REFERENZ FÜHRUNG (KOPF AUS BILD 1, KÖRPER AUS BILD 2):
- BILD 1 IST DER FORMATFÜLLENDE MASTER-HEADSHOT (KOPF & GESICHT): Die unverfälschte Gesichtsidentität von Lena, ihre markanten Wangenknochen, Augenform, Augenfarbe, die Form der Nase, die blonde Kurzhaarfrisur, der echte Gesichtsausdruck und die echten Hautporen MÜSSEN zu 100% aus Bild 1 stammen. Auch die feine Halskette und die geometrischen Ohrringe detailgetreu beibehalten.
- BILD 2 IST DIE STATUR- & PROPORTIONS-REFERENZ: Übernimm die schlanke, elegante Statur, den realen Körperbau, die Beinlänge sowie die schwarzen Absatzschuhe mit den funkelnden Kristall-Riemchen aus Bild 2.
- GESAMTERGEBNIS: Ein einzelnes, zusammenhängendes, unkomprimiertes High-End-Mittelformat-Foto (keine Collage, kein doppelter Kopf, keine Comic-Verzerrung).`;

  const identityInstruction = `ABSOLUTE ANATOMISCHE KONSTANTEN & KIEFER-LOCK (MAXIMALE IDENTITÄT):
- STRIKTE MUND- & LIPPENBREITE: Die Lippen und der Mund von Lena sind markant und horizontal breit. Niemals den Mund künstlich verkleinern oder zu einem schmalen Kussmund/Schmollmund stauchen. Die volle, natürliche horizontale Spannweite der Lippen von Mundwinkel zu Mundwinkel aus Bild 1 muss zu 100% beibehalten werden. Lippen bleiben natürlich geschlossen wie auf der Vorlage.
- STRIKTE KINN- & KIEFERBREITE (ANTI-V-SHAPE): Das Kinn und die Kieferpartie von Lena sind substanziell, markant und breit mit einer leicht eckigen, festen Basis. Strengstes Verbot von V-Shape-Morphing, Kinn-Verschlankung oder spitzem Dreieckskinn! Die untere Gesichtshälfte darf nicht schmaler gezeichnet werden als auf Bild 1. Der kräftige, breite Kieferknochen und das markante Kinn müssen voll erhalten bleiben.
- ANTI-VERDECKUNG: Niemals Sonnenbrillen oder verdunkelte Gläser aufsetzen. Beide Augen vollständig sichtbar und scharf.
- Echte Poren, natürliche Wimpern und Hauttextur unverändert beibehalten.`;

  const photorealismDirective = "Gestochen scharfe Mittelformat-Fotografie, unkomprimierte Sensor-Mikroschärfe, natürliche Tiefenschärfe mit Fokus auf Augen und Gesicht. Authentic 35mm photography, natural micro-pores, strict facial geometry preservation, zero beauty filter.";

  const fullPrompt = `Professionelle Fotografie: ${scenePrompt}.

${multiReferenceDirective}

${identityInstruction}

${photorealismDirective}`;

  const parts = [
    {
      inlineData: {
        mimeType: 'image/jpeg',
        data: faceBase64
      }
    },
    {
      inlineData: {
        mimeType: 'image/jpeg',
        data: fullbodyBase64
      }
    },
    {
      text: fullPrompt
    }
  ];

  console.log('\nStarte V2-Generierung mit gemini-3.1-flash-image (2K native Auflösung)...');
  const startTime = Date.now();

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-image',
      contents: { parts },
      config: {
        safetySettings: SAFETY_SETTINGS,
        imageConfig: { imageSize: "2K" }
      }
    });

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`Antwort erhalten nach ${elapsed}s.`);

    if (response.candidates && response.candidates.length > 0) {
      const candidate = response.candidates[0];
      console.log(`Finish Reason: ${candidate.finishReason}`);

      if (candidate.content && Array.isArray(candidate.content.parts)) {
        for (const part of candidate.content.parts) {
          if (part.inlineData && part.inlineData.data) {
            const outBuffer = Buffer.from(part.inlineData.data, 'base64');
            fs.writeFileSync(outputPath, outBuffer);
            console.log(`\n✅ ERFOLG: V2-Bild gespeichert unter:\n${outputPath} (${(outBuffer.length / 1024).toFixed(1)} KB)`);

            // Jetzt automatischen Side-by-Side-Vergleich V2 erzeugen!
            console.log('\nErstelle Side-by-Side-Vergleich V2...');
            await createSideBySide(
              [
                { path: originalPortraitPath, label: 'ORIGINAL: PORTRÄT' },
                { path: faceCropPath, label: 'MASTER-CROP (1024px)' },
                { path: fullbodyPath, label: 'ORIGINAL: GANZKÖRPER' }
              ],
              { path: outputPath, label: 'V2: BREITERER MUND & KINN (2K)' },
              comparisonPath,
              1600
            );

            return;
          } else if (part.text) {
            console.log('Textausgabe:', part.text);
          }
        }
      }
    }
    console.error('Keine Bilddaten im Kandidaten gefunden.');
  } catch (err: any) {
    console.error('Fehler bei der Generierung:', err?.message || err);
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Fataler Fehler:', err);
  process.exit(1);
});
