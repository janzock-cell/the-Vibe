
import React, { useState, useEffect } from 'react';
import ImageUploader, { ImageRole } from './components/ImageUploader';
import ResultDisplay from './components/ResultDisplay';
import Spinner from './components/Spinner';
import ZoomModal from './components/ZoomModal';
import SaveOptionsModal from './components/SaveOptionsModal';
import CropModal from './components/CropModal';
import AdjustmentPanel, { Adjustments } from './components/AdjustmentPanel';
import MakeupPanel, { MakeupState } from './components/MakeupPanel';
import SceneConfigurationPanel, { FRAMING_OPTIONS } from './components/SceneConfigurationPanel';
import { editImage, generateAnimatedVideo, enhancePrompt } from './services/geminiService'; // generateAnimatedVideo importiert
import type { ReferenceImageInput } from './services/geminiService';
import type { BatchResult, GenerationVersion, SceneFraming } from './types';

const STUDIO_PRESETS: Record<string, { name: string, prompt: string, icon: string }[]> = {
    "Neu & Viral 2026": [
        {
          name: "Orient-Teppich Mercedes",
          icon: "🚗",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Ultra-realistic cinematic fashion editorial photo recreating the exact composition and atmosphere of a luxury fashion campaign, using the attached face photo as the exact identity of the stylish man. The man leans out of the driver side window of a vintage Mercedes car that is completely covered in rich, traditional patterned oriental carpet fabric, including the roof, door panels, and interior. Relaxed, confident posture with one arm resting on the car door while the other arm extends directly toward the camera holding a small white flower, creating a strong three-dimensional foreground perspective. Calm, confident expression looking directly toward the camera through narrow black sunglasses. Outfit: black oversized blazer worn without a tie, creating a minimalist modern fashion aesthetic, slightly wet textured hair giving a cinematic moody look. The carpet-covered car is parked in an open desert landscape with rolling sand dunes and distant hills under a cloudy, dramatic sky. The carpet texture is clearly visible across the entire car body and interior seats. Shallow depth of field with the flower in the foreground slightly closer to the lens. Cinematic editorial lighting with soft natural daylight and subtle shadows, high dynamic range, 35mm fashion photography lens perspective, ultra photorealistic, extremely detailed textures on carpet fabric, skin, clothing and metal surfaces. 8K ultra-detailed realism.
NEGATIVE PROMPT: distorted face, different clothing, different car design, missing carpet texture, extra accessories, cartoon style, illustration, low realism, blur, noise, artifacts, incorrect anatomy, extra limbs, deformed hands, unrealistic lighting`
        },
        {
          name: "Gigantin über Wolkenkratzern",
          icon: "🏙️",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
A high-fashion cinematic surreal editorial set in a dense urban cityscape, featuring the person from the reference photo as a colossal giant towering over skyscrapers and stepping across building rooftops like a high-fashion runway. Extreme architectural scale, unapologetic power. One sharp heel presses into a high-rise rooftop as they stride forward. Wearing an ultra-dramatic sculptural couture outfit with sharp angles and luxury materials. Fierce theatrical pose with chin raised, arm lifted. Shot from an extreme ground-level low angle looking straight up to amplify drama and monumental dominance. Cinematic golden daylight, sharp glass reflections, strong shadows, glossy highlights, hyper-sharp architectural and fabric detail. Fashion-meets-surrealism with iconic, powerful, glamorous va-va-voom energy built for high-impact social visuals.
NEGATIVE PROMPT: cartoon, 3D render, miniature effect, blurred face, distorted anatomy, extra legs, smile, plastic skin`
        },
        {
          name: "Uhrwerk-Dispersion",
          icon: "⚙️",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Edit this image to show the person from the uploaded photo walking forward on a rain-slicked urban street, positioned in the center-lower third of the frame, captured in a dramatic three-quarter view. Wearing a sophisticated charcoal gray trench coat over a black turtleneck and dark fitted trousers, with polished black leather boots. Hand is raised near the chest in a contemplative gesture, checking a wristwatch. The left side of the body is dramatically disintegrating into an explosive dispersion effect—swirling smoke tendrils, ornate clockwork gears, shattered clock fragments, scattered papers, and metallic particles erupting outward in shades of silver, gray, and slate blue. The background features a misty urban canyon with towering buildings fading into a moody, overcast sky. Cinematic depth of field with warm bokeh lights in the distance. Moody blue-gray color grading with high contrast. Photorealistic digital art style with surreal disintegration effects. 8K quality, dramatic lighting from above creating subtle highlights on the coat.
NEGATIVE PROMPT: distorted face, altered identity, cartoon, blur, oversaturated, deformed hands, extra fingers`
        },
        {
          name: "Wüsten-Badewanne & Sandregen",
          icon: "🛁",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Hyper-realistic cinematic shot in 8K, medium frame, taken with a 35mm lens in the middle of a vast desert of rolling sand under a pale midday sun. The person from the reference photo (identity strictly preserved 1:1) is sitting relaxed inside a vintage white claw-foot bathtub placed directly on the sand dunes, wearing dark round sunglasses. Surreal detail: instead of water, the bathtub is filled to the brim with fine, dry desert sand. The person is slowly pouring sand over their head from an antique silver jug, the grains cascading and sparkling like diamonds in the bright desert sunlight. Tactile desert sand texture, dry heat atmosphere, editorial fine-art surrealism.
NEGATIVE PROMPT: water, bathroom, indoor, smile, deformed limbs, blurry face, low quality, AI artifacts`
        },
        {
          name: "Salzwüste Türrahmen & Wolke",
          icon: "🚪",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Surrealistische, filmische Kunstfotografie im ultrarealistischen Stil. Die Person aus dem Referenzbild mit ruhigem, nachdenklichem Ausdruck sitzt frontal auf einem abgenutzten, roten Vintage-Sessel. Dieser steht inmitten einer weiten, weißen Salzwüste, die an eine karge, wüstenartige Landschaft erinnert. Sie trägt eine hellbraune, verwitterte Jacke, beigefarbene Hosen und dunkle Lederschuhe. In der rechten Hand hält sie eine kleine Tasse, die lässig auf der Armlehne ruht. Vor ihr steht ein hoher, freistehender, zerbrochener Beton-Türrahmen in verblasstem Hellblau ohne Tür. Exakt zentriert durch den offenen Türrahmen schwebt eine einzelne, dichte, weiße Wolke tief über einem fernen, dunklen Berggipfel. Links neben dem Sessel steht ein alter Röhrenfernseher mit rötlich-braunem Gehäuse, Drehknöpfen und Teleskopantenne. Weiches, leicht diffuses Tageslicht ohne harte Schatten. Entsättigte Farbpalette mit blassen Blautönen, staubigem Weiß und sanften Grautönen. 35mm, ultrascharfe Texturen, symbolische Komposition.
NEGATIVE PROMPT: cartoon, CGI, smile, motion blur, distorted face, fake skin`
        },
        {
          name: "Rote Telefone & Nadelstreifen",
          icon: "☎️",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Ultrarealistisches Studio-Porträt der Person aus dem Foto, frontal sitzend und zentriert vor einem tiefroten, matten Studiohintergrund. Kleidung: eleganter schwarzer Nadelstreifenanzug über einem dunkelroten Stehkragenpullover, taillierter Schnitt, dezenter Schmuck. Der Gesichtsausdruck ist ruhig, intensiv und fokussiert, der Blick direkt in die Kamera gerichtet. Um die Person herum hängen 10 bis 12 leuchtend rote Vintage-Telefonhörer an geschwungenen Kabeln frei von der Decke herab. Die Hände halten zwei der Hörer und rahmen Kopf und Schultern ein, wodurch faszinierende psychologische Spannung entsteht. Symmetrische Komposition mit starkem Negativraum. Kontrastreiche Studiobeleuchtung, weiches Hauptlicht auf dem Gesicht, kontrollierte Schatten. Geringe Schärfentiefe, redaktionelle Modeästhetik, 85mm f/2.0 Festbrennweite, ultrascharfe Poren und Stofffasern.
NEGATIVE PROMPT: modern smartphones, smile, bright background, distorted hands, extra fingers, cartoon`
        },
        {
          name: "Doppelbelichtung Teal",
          icon: "👤",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Moody editorial portrait of the person from the photo against a smooth deep teal-and-blue gradient studio background. Soft directional lighting, subtle cheekbone shadows, calm contemplative expression, minimal styling. Slow-shutter double-exposure ghost silhouette offset slightly to the side, creating an artistic psychological echo effect. Cool teal and petrol color palette, vintage film-like grain, gentle warm halation around edges, dark clothing blending seamlessly into shadows. 85mm f/1.4, high-end fine-art magazine cover aesthetic.
NEGATIVE PROMPT: smile, oversaturated colors, harsh lighting, extra limbs, deformed eyes, cartoon`
        },
        {
          name: "Schmetterlings-Metamorphose",
          icon: "🦋",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
High-fashion fine-art editorial portrait of the person from the photo transformed into an ethereal, alabaster-like porcelain aesthetic. Swarms of delicate, three-dimensional translucent white butterflies cling to their neck, shoulders, and chest, organically blending into a sculptural couture garment, with several butterflies taking flight and suspended in mid-air around the head. Minimalist light grey studio background, ultra-soft diffused ambient lighting with no harsh shadows. Ethereal, dreamlike mood, razor-sharp focus on skin texture, eyelashes, and fragile butterfly wings, shot on 85mm f/2.0.
NEGATIVE PROMPT: colorful butterflies, insect infestation, gross, horror, smile, cartoon, CGI, blurry`
        },
        {
          name: "Salzwüste & Seidenbinde",
          icon: "🏜️",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Surreal high-fashion editorial set in the vast cracked white expanse of the Badwater Basin salt flats under a clear, intense cobalt blue sky. The person from the photo is wearing an extravagant sculptural white ruffled couture top with voluminous ruffled sleeves. Their eyes are delicately wrapped in a crisp, multi-layered white silk blindfold, hands raised gracefully to touch the cheeks with neon-orange manicured nails. Hard, bright midday desert sunlight casting sharp, clean geometric shadows on the crystalline salt ground. Ultra-wide 24mm low-angle perspective, bold avant-garde high-concept fashion photography.
NEGATIVE PROMPT: dirty sand, rain, clouds, regular clothing, smile, cartoon, blurry, low resolution`
        },
        {
          name: "Noir Western: Zigarre & Pferd",
          icon: "🚬",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
A timeless cinematic black-and-white portrait of the person from the uploaded photo seated in a deep, distressed dark leather armchair out in a rugged open field. Wearing a tailored dark suit jacket over a relaxed buttoned shirt and wide-leg trousers, with round dark sunglasses. Holding leather reins casually in one hand, while the other hand holds a smoking cigar near the lips, thick smoke swirling into the air. A powerful black horse stands intimately behind the armchair, gently resting its head against the person's shoulder. High-contrast monochromatic lighting, deep velvet blacks, soft highlights, subtle film grain, editorial noir western mood, 85mm f/1.8.
NEGATIVE PROMPT: color, smile, plastic skin, distorted horse anatomy, extra fingers, cartoon, CGI`
        }
    ],
    "Editorial & High Fashion": [
        {
          name: "Whisky Lounge Chesterfield",
          icon: "🥃",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Ultra-realistic photorealistic portrait strictly based on the provided reference image. Use uploaded face 1:1. Outfit: black silk button-down shirt, partially unbuttoned. Silver chain necklace. Dark sunglasses. The person is sitting relaxed on a dark brown leather Chesterfield sofa in an upscale private lounge. Glass of amber whiskey with clear ice cubes in hand. Cigarette between lips, delicate smoke rising. Dramatic moody lighting, cinematic noir, deep shadows, warm amber to velvet blacks. High-end DSLR quality, editorial noir magazine cover portrait.
NEGATIVE PROMPT: smile, soft features, beauty filter, plastic skin, cartoon, CGI, distorted hands, extra fingers, face mismatch`
        },
        {
          name: "Nasse Haut & Sonnenbrille",
          icon: "💧",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Cinematic ultra-realistic close-up portrait of the person with wet, glossy, moisturized skin and damp hair, light rain naturally falling across the forehead. Fine water droplets cling to the face and eyelashes, enhancing realistic skin moisture and pores. The person lightly touches sleek rectangular dark sunglasses with the tip of a finger; tiny droplets are visible on the lens, catching bright light highlights. Dramatic low-key lighting with deep shadows sculpts the cheekbones and jawline. Wearing a black turtleneck sweater that blends seamlessly into a minimal dark background. The hand is highly detailed: defined knuckles, slim fingers, naturally visible veins, and a metallic silver ring with a black stone. Shot with an 85mm lens at f/1.4, ultra-shallow depth of field, razor-sharp focus on eyes and water droplets. Editorial fashion photography aesthetic, high-contrast tactile realism.
NEGATIVE PROMPT: dry skin, smile, bright colorful background, distorted fingers, extra fingers, cartoon, plastic skin`
        },
        {
          name: "Black & Red Studio",
          icon: "🔴",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Fotorealistisches High-Fashion-Editorial der Person auf dem Foto in einem eleganten schwarzen Rollkragenpullover und einer markanten, dunklen rechteckigen Sonnenbrille. Sie steht selbstbewusst vor einem makellosen, tiefroten Studiohintergrund. Dramatische Studiobeleuchtung mit scharfem Chiaroscuro-Streiflicht akzentuiert die Gesichtskonturen, Wangenknochen und Lippen. Minimalistischer, satter Kontrast zwischen tiefem Schwarz und intensivem Karminrot. 85mm Festbrennweite, Vogue-Editorial-Niveau.
NEGATIVE PROMPT: smile, teeth, faded colors, casual clothing, messy background, cartoon, 3D render`
        },
        {
          name: "Marmorbüsten Museum",
          icon: "🏛️",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Editorial fine-art portrait of the person from the uploaded photo centered tightly among antique classical white marble bust sculptures. Calm, neutral expression, soft natural skin texture, muted warm color palette. Delicate vintage blouse/shirt with tied collar. The sculpted marble heads tightly frame the subject's face, creating a serene, timeless museum atelier atmosphere. Creamy soft daylight pouring through tall atelier windows, shallow depth of field, elegant fine-art composition, dreamy minimal aesthetic, cinematic softness, 50mm f/1.8.
NEGATIVE PROMPT: modern clutter, smile, harsh flash, plastic marble, cartoon, distorted faces`
        },
        {
          name: "Orange Rimlight & Frames",
          icon: "🕶️",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Hyper-realistic studio portrait of the person from the uploaded photo wearing a high-end black designer blazer over an open black shirt. Minimalist warm burnt-orange studio backdrop. Dramatic low-key lighting with a vivid warm orange rim light outlining the jawline, shoulders, and hair, while the front features subtle shadows and sharp micro-details. Wearing modern bold black sunglasses with soft reflections. Crisp skin pores, 85mm f/1.4 portrait lens, luxurious magazine cover look.
NEGATIVE PROMPT: smile, flat lighting, bright daylight, cartoon, blurry, low resolution`
        },
        {
          name: "Gothic Horror Bride",
          icon: "🩸",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Ultra-realistic dark avant-garde horror couture fashion editorial featuring the person from the reference photo. She wears a lavish, distressed Victorian wedding gown made of antique ivory lace, silk and embroidered tulle, adorned with delicate crystal beading. Fine, artistic arterial crimson blood splatters stain the bodice and neckline in a high-fashion aesthetic. A sheer, torn lace veil frames her face, with loose strands of hair clinging to her cheekbones. Moody chiaroscuro studio lighting, pale porcelain skin, intense piercing gaze directly into the camera. Shot on 85mm f/1.4 with shallow depth of field, dark decaying cathedral background fading into soft shadow. Cinematic, poetic, haunting luxury editorial portrait.
NEGATIVE PROMPT: cheap halloween costume, zombie, gore, smile, cartoon, CGI, deformed face`
        },
        {
          name: "Sturmhaube & Winterwald",
          icon: "❄️",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
High-Fashion Porträt der Person aus dem Referenzbild in einer engen schwarzen Strick-Sturmhaube (Balaclava). Nur die ausdrucksstarken, scharf fokussierten Augen und die Lippen sind sichtbar. Eine Hand stützt sanft die Wange, mit eleganter weißer French Manicure und dezentem Silberring. Schwarzer Rollkragenpullover mit fühlbarer Garntextur. Im Hintergrund ein dunkler, verschneiter Winterwald bei Nacht. Harter, direkter On-Camera-Blitz erzeugt gestochen scharfe Kontraste auf der Strickstruktur und den Augen, zeitgenössische Editorial-Ästhetik, 8K.
NEGATIVE PROMPT: ski helmet, ski goggles, smile, blurry eyes, deformed hand, extra fingers, cartoon`
        },
        {
          name: "Y2K Rippstrick & Sonnenbrille",
          icon: "⚡",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Editorial-Porträt der Person im Y2K-Stil der frühen 2000er Jahre. Eng anliegendes weißes Rippstrick-Tanktop, dunkle Cargo-Denim, weiße sportliche Sonnenbrille mit dunklen Gläsern und kleine silberne Creolen. Minimalistisches Styling mit klar definierten Gesichtskonturen, Kopf leicht nach unten geneigt, cooler und distanzierter Blick. Monochromatische kühle blaue Studio-Farbgebung mit neonblauem Schimmer entlang der Wangenknochen und Brillenränder. Starkes analoges Filmkorn, gescannte Magazin-Textur, RAW 35mm Optik.
NEGATIVE PROMPT: warm yellow tones, smile, modern casual wear, blurry face, cartoon, CGI`
        },
        {
          name: "Studio Barhocker & Anzug",
          icon: "🪑",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Hyperrealistisches Porträt der Person auf dem Originalfoto, die in einem minimalistischen Studio auf einem hohen schwarzen Hocker sitzt. Kleidung: moderner dunkel-anthrazitblauer Anzug, dazu saubere weiße Designer-Sneaker. Der neutrale hellgraue Hintergrund lenkt den vollen Fokus auf das Motiv. Hochdetaillierte Stofftexturen, realistische Studio-Softbox-Beleuchtung, Qualität wie in einer internationalen Modezeitschrift.
NEGATIVE PROMPT: smile, colorful studio, distorted hands, extra legs, cheap suit, cartoon`
        },
        {
          name: "Studio Holzkiste Minimal",
          icon: "📦",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Studio photograph of the person from the reference photo sitting on a simple raw wooden box, leaning slightly forward toward the camera with elbows resting on knees and hands loosely clasped. Wearing an open black shirt over dark undershirt, black tailored trousers and black sneakers, subtle silver wrist jewelry. Seamless matte black studio backdrop. Eye-level shot, full-body composition, soft even studio lighting creating gentle shadows beneath the box. Shot with a 50mm lens, refined fashion magazine tone.
NEGATIVE PROMPT: smile, cluttered room, bright lights, distorted feet, extra fingers, cartoon`
        }
    ],
    "Cinematic & Filmstills": [
        {
          name: "Leica SL3 Pendlerstrom",
          icon: "📷",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Aufgenommen mit einer Leica SL3 und einem 50mm Summilux bei f/2.8, aus Brusthöhe frontal mit langer Belichtungszeit. Licht-Setup: Flaches, bedecktes Tageslicht, das als weiche Streuung dient und lange Unschärfespuren ohne harten Kontrast ermöglicht. Farbton: Gedämpfte Betongrautöne und helle Hauttöne, inspiriert von A24-Filmen. Motiv: Die Person auf dem Foto, völlig stillstehend, mit kabelgebundenen weißen Ohrhörern und olivgrünem Wollmantel über dunklem Rollkragen. Scharfe Augen, sichtbare Poren und unaufdringliche Kleidung. Menschenmenge: Hunderte von Pendlern, die in alle Richtungen eilen, ihre Körper in eine weiche horizontale und diagonale Unschärfe verzerrt. Emotion: Stille Rebellion durch Stillstand. Saubere Bewegungsphysik, feines Korn, keine Glitches, keine Gesichtsverzerrungen.
NEGATIVE PROMPT: smile, cartoon, CGI, blurry main subject, sharp crowd, oversaturated colors`
        },
        {
          name: "Starkregen & Nasses Hemd",
          icon: "🌧️",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Ein stilvolles Porträt der Person aus dem Foto im nächtlichen Starkregen. Sie steht im Regen, vollkommen durchnässt und ausdrucksstark, und trägt ein nasses weißes Hemd, das sich durch die Nässe transparent und kunstvoll an den Körper schmiegt. Sie blickt mit einem intensiven, filmischen und emotionalen Blick nach oben. Regentropfen hängen kristallklar in der Luft, dramatische Beleuchtung mit kühlen blauen Tönen und warmen Straßenlaternen-Spiegelungen. Weicher Nebel im Hintergrund, geringe Schärfentiefe, analoges Filmkorn, Editorial-Fashion-Stil in 8K.
NEGATIVE PROMPT: smile, umbrella, dry clothes, cartoon, CGI, fake water, distorted hands`
        },
        {
          name: "Rappe & Brennende Scheune",
          icon: "🔥",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
A cinematic black-and-white portrait of the person from the uploaded photo seated confidently on a rugged metal chair in an open rural field. Wearing an open black shirt, tailored black trousers, and worn leather boots. Dark sunglasses partially conceal the eyes, head tilted slightly downward expressing calm authority and fearless composure. Loosely gripping horse reins in one hand while a powerful black horse stands behind them with its head resting close to their shoulder. In the distant background, an old wooden barn is consumed by roaring flames with thick smoke, glowing sparks, and embers drifting through the air. High-contrast lighting, deep shadows, 4K ultra-detail.
NEGATIVE PROMPT: color, smile, plastic skin, distorted horse anatomy, extra fingers, cartoon, CGI`
        },
        {
          name: "Monochromer Reiter Hocker",
          icon: "🐎",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Cinematic black-and-white editorial photograph of the person from the photo sitting low on a minimalist metal stool, legs spread forward in a grounded, relaxed pose on rough uneven outdoor terrain. One hand loosely resting between the knees holding thin leather reins, head tilted downward in a calm, introspective expression. Wearing dark oversized layered clothing, wide-leg trousers, leather boots, and dark sunglasses. A strong black horse stands closely behind the seated figure, aligned protectively. Open landscape, bright overcast overexposed sky creating striking negative space. Medium-format monochrome film look, subtle grain, avant-garde luxury photography.
NEGATIVE PROMPT: color, smile, plastic skin, distorted limbs, blurry face, cartoon, illustration`
        },
        {
          name: "Schwarzer Hengst im Schnee",
          icon: "❄️",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Cinematic luxury alpine editorial photograph of the person from the photo crouched low in deep powdery white snow. Wearing a heavyweight black ribbed knit sweater, dark grey technical cargo trousers, black snow boots, and dark modern sunglasses. Holding the thin leather reins of a magnificent, muscular black Friesian horse standing proudly behind them. In the background, towering snow-capped alpine mountain peaks rise beneath a crisp azure winter sky, with light, glistening snowflakes drifting gently through the air. Crisp high-dynamic-range lighting, detailed sweater yarn and horse coat textures, 85mm f/2.2 telephoto lens.
NEGATIVE PROMPT: summer, green grass, smile, distorted horse, cartoon, blurry, low resolution`
        },
        {
          name: "Windswept Stone & Motion",
          icon: "💨",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Cinematic high-shutter motion portrait of the person from the uploaded photo outdoors against a weathered grey concrete and stone wall. Strong sudden wind whips through their hair, creating dynamic, flying strands and organic motion blur around the edges of the frame while the eyes, facial contours and expression remain razor-sharp. Wearing a simple, elegant black button-down shirt with a crisp collar. Cool, overcast diffused daylight, natural desaturated Nordic tones, subtle film grain. Shot on 50mm f/1.8 lens, raw documentary fashion editorial look, intense contemplative expression.
NEGATIVE PROMPT: smile, studio backdrop, calm hair, cartoon, plastic skin, distorted face`
        },
        {
          name: "Lichtstreifen Porträt",
          icon: "👁️",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Unaufdringliches Studio-Porträt der Person auf dem Foto, die in die Kamera blickt. Ihre Augen werden von einem schmalen, horizontalen Streifen warmen Lichts erhellt, während der Rest ihres Gesichts im tiefen Dunkeln verblasst. Dunkler, neutraler Hintergrund, kontrastreiches Hell-Dunkel-Licht (Chiaroscuro). Scharfer Fokus auf die Augen, weiche Hautstruktur, intensiver Blick. Minimalistisches, psychologisches Porträt, filmische Spannung, Geheimnis und Zurückhaltung – moderne Kunstfotografie.
NEGATIVE PROMPT: bright overall lighting, smile, teeth, colorful background, cartoon, 3D render`
        },
        {
          name: "Smoker im Decay-Room",
          icon: "🚬",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Filmische Fotografie der Person auf dem Originalfoto als Silhouette, sitzend auf einem abgenutzten Sofa und rauchend. Dichter, grünlich-gelber Rauch umhüllt Kopf und Schultern. Sie befindet sich in einem heruntergekommenen, atmosphärischen Zimmer, durch dessen schmutziges Fenster rechts helles Umgebungslicht fällt. Düstere, introspektive Atmosphäre, sichtbare Staubpartikel im Lichtstrahl, geringe Schärfentiefe, analoges 35mm Filmkorn, roher Realismus.
NEGATIVE PROMPT: modern luxury room, smile, clean room, vapor, cartoon, CGI`
        },
        {
          name: "Polizei-Station Paderborn",
          icon: "🚓",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Erstelle ein realistisches, hochdetailliertes Foto vom Inneren einer deutschen Polizeistation. In der Mitte steht die Person auf dem Foto mit exakt demselben Gesicht wie auf dem Referenzbild. Die Person trägt Metallhandschellen. Ein männlicher deutscher Polizist in Uniform mit Schnurrbart hält ihren Arm und führt sie ab. Im Hintergrund ist ein gut sichtbares blaues Schild mit der Aufschrift „Polizei Station–Paderborn“. Hinter ihnen befindet sich ein Gittertor mit der Beschriftung „Säufer-Nutten-Diebe“, dazu Aktenstapel und weitere uniformierte Beamte. Authentische Neonbeleuchtung, dokumentarischer Kino-Stil, ultra-realistisch, 8K-Auflösung.
NEGATIVE PROMPT: smile, American police, cartoon, 3D render, blurred face, distorted hands`
        },
        {
          name: "Direct Flash & Zigarette",
          icon: "📸",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Warm, intimate raw indoor portrait showing a close-up of the person from the original photo sitting relaxed in front of a textured beige wall. Leaning slightly forward in a relaxed posture, holding a cigarette between fingers, creating a casual, authentic atmosphere. Wearing a simple understated textured grey T-shirt with dark trim. Direct, harsh on-camera flash casting crisp defined shadows against the wall, giving a spontaneous 90s documentary snapshot feel. Slightly desaturated warm tones, fine analog film grain, 50mm lens.
NEGATIVE PROMPT: soft studio lighting, smile, modern digital look, cartoon, plastic skin`
        }
    ],
    "Urban & Streetstyle": [
        {
          name: "City Walk Dusk & Coffee",
          icon: "🌆",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
High-end fashion editorial street-style photograph of the person from the original photo, walking along a European city sidewalk at dusk. Candid mid-stride pose, looking to the side, one hand holding a black takeaway coffee cup, the other tucked in a trouser pocket. Wearing a relaxed grey linen shirt with visible fabric texture, rolled-up sleeves, undone top buttons, loose charcoal trousers, and clean white sneakers. Hip-level angle tilting slightly upward on a 35mm f/1.8 lens. Deep evening twilight with warm ambient glow spilling from café windows, cinematic bokeh, muted charcoal and warm amber color grade.
NEGATIVE PROMPT: smile, looking at camera, sunny midday, suit and tie, cartoon, CGI`
        },
        {
          name: "Aufzug & Coffee Noir",
          icon: "☕",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Cinematic fashion shot of the person from the photo standing casually inside a sleek, modern elevator with reflective brushed metal and dark mirror walls. Wearing an all-black tailored suit with open collar, dark sunglasses, holding a black take-away coffee cup. Elegant, confident and edgy street-editorial style with a mysterious atmosphere. Dim ambient lighting with crisp geometric white neon light bands on the elevator ceiling casting subtle directional shadows. 35mm lens, sharp reflections, high-fashion urban look.
NEGATIVE PROMPT: smile, colorful elevator, dirty glass, cartoon, deformed hands, extra fingers`
        },
        {
          name: "Beton-Terrasse Streetwear",
          icon: "🛹",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Create a photo of the person from the original photo walking forward on a smooth concrete patio, captured mid-stride. Wearing a matching slate black heavyweight cotton set: oversized boxy t-shirt and drawstring shorts ending above the knee, paired with tall white crew socks and chunky white sneakers. Black wraparound sunglasses cover the eyes. Background shows modern dark architectural columns and softly blurred green trees. Hip-height camera angle shooting slightly upward, strong natural sunlight creating crisp ground shadows. Cool blue-grey palette, shot on 35mm lens.
NEGATIVE PROMPT: formal wear, smile, looking down, cloudy weather, cartoon, plastic skin`
        },
        {
          name: "Tiefgarage Graffiti Wand",
          icon: "🎨",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Inside a raw concrete basement parking garage, captured from a dramatic diagonal low-angle perspective with a 35mm f/1.4 lens. A single sharp beam of natural sunlight pierces through a ceiling opening, cutting across the dim underground space and illuminating part of the rough concrete wall. On the wall is a hyper-realistic graffiti mural of the person from the uploaded photo, painted with dripping spray cans and vibrant urban colors alongside bold street lettering. Gritty urban atmosphere, reflections on damp floor, cinematic warm and cool neon contrast.
NEGATIVE PROMPT: cartoon, anime, fantasy style, distortion, low quality, 3D render, extra limbs, watermark`
        },
        {
          name: "Urban Courtyard & Hochhäuser",
          icon: "🏢",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Ultra-realistic photorealistic full-body portrait of the person strictly based on the reference image. City courtyard surrounded by modern tall glass-and-steel office buildings with clean paved ground. Cool daylight tones, overcast sky. Modern streetwear editorial aesthetic with oversized hoodie and tailored cargo pants. Sharp architectural perspective lines, cinematic contrast.
NEGATIVE PROMPT: smile, beauty filter, cartoon, broken fingers, extra limbs, face mismatch, warm golden tones`
        },
        {
          name: "Klon-Menge Weißer Kontrast",
          icon: "👥",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Surreal high-fashion editorial exploring individuality versus conformity. In the dead center of the frame, the person from the uploaded photo stands motionless and serene, dressed in a striking, all-white oversized tailored suit and white sneakers. Surrounding them is a dense, uniform crowd of identical faceless clones dressed in dark charcoal suits, walking past with slight motion blur. Overhead soft architectural lighting in a brutalist atrium, sharp focus on the central subject, high visual impact, 35mm f/2.8.
NEGATIVE PROMPT: smile, colorful crowd, messy composition, distorted face, extra limbs, cartoon`
        },
        {
          name: "Protesters Motion Blur",
          icon: "📣",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Shot on a Canon R6 with a 50mm lens at f/2.8, mid-profile framing with low shutter speed. Lighting: flat daylight with subtle smoke haze. Color tone inspired by Children of Men: muted greys, dirty whites, desaturated realistic palette. Subject: the person from the reference photo holding a sign down by their side, completely still, face razor-sharp with visible skin pores and quiet conviction. Background: a crowd of protesters chanting and waving signs, blurred into abstract horizontal motion. Authentic cinematic realism, physical blur physics.
NEGATIVE PROMPT: smile, happy protesters, bright sunny day, cartoon, CGI, face distortion`
        },
        {
          name: "Fuji Chrome TV-Stapel",
          icon: "📺",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Stimmungsvolles Porträt der Person aus dem Foto, stehend vor einer Wand aus gestapelten alten Vintage-Röhrenfernsehern und Retro-Elektronik auf einem abgenutzten Holzboden. Lockeres weißes Heavyweight-T-Shirt und dunkle weite Hose, Hände entspannt in den Taschen. Cinematische Deckenbeleuchtung mit tiefen Schatten und reichen Texturen. Aufgenommen mit 35mm f/2.8, Fuji Classic Chrome Farbprofil mit warmen Lichtern, satter Textur, feiner Filmkörnung und sanfter Vintage-Vignette.
NEGATIVE PROMPT: flat screens, modern monitors, smile, neon colors, cartoon, blurry`
        },
        {
          name: "Zug & Rote Blumen",
          icon: "🚂",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Ein filmisches Porträt der Person auf dem Foto mit vom Wind leicht bewegtem Haar, die einen Strauß leuchtend roter Blumen vor einem verschwommenen, vorbeifahrenden Zug auf einem Bahnhofsgleis hält. Aufgenommen in warmem, goldenem Spätnachmittagslicht mit geringer Schärfentiefe, Filmkorn-Ästhetik, dunkler Lederjacke über weißem Hemd, stimmungsvolle und melancholische Atmosphäre.
NEGATIVE PROMPT: smile, static train, bright daylight, cartoon, plastic skin, distorted hands`
        },
        {
          name: "Urban Streetstyle 35mm",
          icon: "🏙️",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Stylisches Urban-Porträt in einer modernen europäischen Metropole. Lässige Streetwear-Jacke, unscharfe Stadtlichter und Schaufenster im Hintergrund, stylische Atmosphäre, natürlicher 35mm-Fotolook mit feiner Filmkörnung und authentischer Hauttextur.
NEGATIVE PROMPT: smile, staged studio background, cartoon, CGI, oversaturated`
        }
    ],
    "Surreal & Avantgarde": [
        {
          name: "Sci-Fi Portal Eclipse",
          icon: "⭕",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Cinematic sci-fi portrait of the person standing in front of a giant, glowing white circular light portal or solar eclipse halo in a pitch-black atmospheric cavern. Wearing a sleek, matte black tactile cyberpunk bodysuit with subtle carbon fiber textures. The glowing ring casts dramatic rim lighting along the silhouette, shoulders, and jawline, while soft warm atmospheric smoke and tiny floating embers drift through the dark air. Shot on 85mm anamorphic lens at eye level, high contrast chiaroscuro, mysterious and heroic mood, photorealistic 8K render with extreme texture precision.
NEGATIVE PROMPT: smile, bright colorful environment, alien monsters, cartoon, CGI, blurry face`
        },
        {
          name: "Asche-Rabe & Rauch",
          icon: "🦅",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Dark fantasy fashion editorial portrait of the person standing amidst rising grey ash and black smoke. Perched calmly on their shoulder or arm is a large, majestic black raven with feathers that subtly dissolve into drifting dark embers and smoke. Minimalist dark background, sharp directional rim light sculpting the face and raven, intense piercing gaze. Dark textured woolen coat, moody cinematic contrast, 85mm f/1.4, gothic high-fashion aesthetic.
NEGATIVE PROMPT: smile, bright colors, bird cage, distorted bird, cartoon, plastic skin`
        },
        {
          name: "Unterwasser Makro Kaustik",
          icon: "🌊",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Hyper-realistic ultra-detailed underwater macro portrait of the person from the reference image, showing their face submerged in crystal-clear water with eye in pin-sharp focus. Individual skin pores, wet eyelashes, suspended micro-bubbles, and golden sunlight rays slicing through the surface creating mesmerizing caustic light patterns dancing across the face and skin. Shallow depth of field, subsurface scattering, dreamlike fine-art aesthetic.
NEGATIVE PROMPT: smile, swimming goggles, scuba mask, chlorine pool tiles, cartoon, 3D render`
        },
        {
          name: "Unterwasser & Schildkröte",
          icon: "🐢",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Ein surreales Porträt, das den Eindruck erweckt, die auf dem bereitgestellten Foto dargestellte Person sei unter Wasser. Lichtstrahlen fallen von der Oberfläche herab und werfen wellenförmige, blaugrüne Muster auf das Gesicht. Kleine Luftbläschen steigen auf. Eine Meeresschildkröte schwimmt von der Seite heran und blickt der Person direkt in die Augen. Verträumte, friedliche Unterwasserkunst in hoher Auflösung, Gesichtszüge unverändert beibehalten.
NEGATIVE PROMPT: scuba gear, swimming goggles, cartoon, aquarium glass, smile`
        },
        {
          name: "Flying Letters im Raum",
          icon: "📜",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Stimmungsvolles, filmisches Porträt der Person auf dem Foto, die in einem schwach beleuchteten Raum auf einem schlichten Holzstuhl sitzt. Um die Person herum schweben Hunderte von handgeschriebenen Buchseiten und Briefen dramatisch in der Luft, als wären sie im Flug eingefroren, und erzeugen eine surreale, poetische Traum-Atmosphäre. Sanftes gerichtetes Licht wirft kunstvolle Schatten an die Wände.
NEGATIVE PROMPT: smile, modern office paper, messy trash, cartoon, CGI, distorted face`
        },
        {
          name: "Blumenhaar & Schmetterlinge",
          icon: "🌸",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Erschaffe ein künstlerisches, surreales Porträt, in dem sich das Haar der Person in einen farbenprächtigen Strauß aus blühenden Pfingstrosen, Rosen und feinen Ranken verwandelt. Zarte Schmetterlinge ruhen auf den Blüten. Die Person hat einen gelassenen, fokussierten Gesichtsausdruck. Der Hintergrund ist ein sanftes, verschwommenes Gartengrün im Bokeh. Fantasy-Stil, detailreiche organische Texturen, 85mm Porträtoptik.
NEGATIVE PROMPT: wig, plastic flowers, smile, cartoon, anime, low resolution`
        },
        {
          name: "Herbst-Hügel & Lens Bloom",
          icon: "🍁",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Atmospheric, cinematic wide-angle photograph of the person standing atop a rolling autumn hill under a majestic Japanese maple tree with glowing crimson and amber leaves. Wearing an elegant camel cashmere coat. The scene is illuminated by gentle, dreamlike lens bloom and golden haze filtering through the branches, creating glowing highlights and soft atmospheric mist over the distant valley. 35mm film aesthetic, warm cinematic color grading, poetic solitude.
NEGATIVE PROMPT: smile, summer green leaves, harsh sunlight, cartoon, 3D render`
        },
        {
          name: "Studio Barock & Samt",
          icon: "👑",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Prunkvolles barockes Fotostudio mit schwerem samtrotem Vorhang, vergoldeten Bilderrahmen, antikem Mobiliar, warmem Kerzen- und Chiaroscuro-Licht, edlem Samt-Outfit und aristokratischer Eleganz. Authentische Identität unverändert.
NEGATIVE PROMPT: modern furniture, smile, cheap costume, cartoon, flat lighting`
        },
        {
          name: "Wüste, Sessel & Huhn",
          icon: "🛋️",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Surreale Szene: Die Person sitzt entspannt in einem prachtvollen roten Samtsessel mitten in endlosen Sanddünen der Wüste. Auf der Sessellehne oder dem Schoß sitzt ein stolzes Huhn. Trockener Wüstenwind, bizarre High-Fashion Magazin-Ästhetik, 35mm cinematische Fotografie.
NEGATIVE PROMPT: cartoon, comic, smile, distorted animal, blurry face`
        },
        {
          name: "Nordische Fjorde Abenteuer",
          icon: "⛰️",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Abenteurer-Porträt auf einer Klippe über einem atemberaubenden norwegischen Fjord. Warmer Wollpullover, windzerzaustes Haar, neblige Berggipfel im Hintergrund, kühles nordisches Licht, weite Schärfentiefe, authentische Gesichtszüge.
NEGATIVE PROMPT: smile, tropical beach, cartoon, CGI, fake mountains`
        }
    ],
    "Business & Natürlich": [
        {
          name: "LinkedIn Professional",
          icon: "💼",
          prompt: `Professionelles Business-Porträt in modernem Büro-Setting mit dezent unscharfem Hintergrund. Gepflegte Business-Casual Kleidung, weiches, schmeichelhaftes Studiolicht, Fokus auf Kompetenz und souveräne Ausstrahlung. Authentische Gesichtszüge 1:1 beibehalten.`
        },
        {
          name: "Business Executive Skyline",
          icon: "🏢",
          prompt: `Modernes Business-Porträt in einem verglasten Eckbüro mit Blick auf eine imposante Skyline. Selbstbewusste Ausstrahlung, eleganter dunkelblauer Maßanzug / Blazer, cinematische Schärfentiefe, natürliches Fensterlicht.`
        },
        {
          name: "Bewerbungsfoto Studio",
          icon: "📄",
          prompt: `Professionelles Bewerbungsfoto im Fotostudio. Freundlicher, seriöser Blick, eleganter dunkler Blazer oder Sakko mit weißem Hemd, neutraler grauer Studio-Hintergrund mit sanftem Lichtverlauf, gestochen scharfer Fokus auf die Augen.`
        },
        {
          name: "Gartenschaukel & Rosen",
          icon: "🌸",
          prompt: `Fotorealistisches Bild mit der Person auf dem bereitgestellten Foto, die auf einer weißen Holzschaukel sitzt, die mit weißen Rosen in einem üppig grünen Garten geschmückt ist, der in sanftes goldenes Licht getaucht ist und eine ruhige Stimmung erzeugt. Natürliche Gesichtszüge 1:1 unverändert beibehalten.`
        },
        {
          name: "Sommer-Blumenmarkt",
          icon: "💐",
          prompt: `Fotorealistisches, ungestelltes Bild der Person auf dem bereitgestellten Foto im leichten Sommer-Outfit mit Strohtasche voller Wildblumen auf einem sonnigen Blumenmarkt unter freiem Himmel. Helles natürliches Tageslicht, warme Atmosphäre, 50mm auf Augenhöhe mit schöner Tiefenunschärfe.`
        },
        {
          name: "Sakura Kirschblüten Parkbank",
          icon: "🌸",
          prompt: `Hyperrealistisches Porträt der Person aus dem Referenzbild, sitzend auf einer klassischen Parkbank aus Holz und Gusseisen inmitten blühender Kirschblütenbäume (Sakura), einzelne Blütenblätter schweben sanft durch die Luft. Aufnahme mit 50mm f/1.8, warmes goldenes Gegenlicht, Komorebi-Lichteffekt.`
        },
        {
          name: "High-End Skin Clean Beauty",
          icon: "✨",
          prompt: `High-End Beauty Fotografie. Perfekte, reine Haut unter Beibehaltung aller natürlichen Hautporen und Texturen. Helles, klares diffuses Beauty-Dish-Licht, minimalistischer weißer Hintergrund, gestochen scharfer Fokus auf die Augen.`
        },
        {
          name: "Golden Hour Glow",
          icon: "🌅",
          prompt: `Natürliches Porträt im warmen Licht der goldenen Stunde im Freien. Sanfte Sonnenstrahlen, subtile Lens Flares, warme goldene Hauttöne, entspannter und gesunder Look in freier Natur.`
        },
        {
          name: "Schwarz-Weiß Rembrandt Studio",
          icon: "🎬",
          prompt: `Klassisches Schwarz-Weiß Porträt im Fotostudio, hoher Kontrast, dramatische Beleuchtung mit Rembrandt-Lichtdreieck auf der Wange, zeitlos, tiefgründig und elegant.`
        }
    ]
};

const MOTION_EFFECTS: Record<string, { name: string, prompt: string, icon: string, aspectRatio?: '16:9' | '9:16' }> = {
    "zoomIn": { name: "Sanftes Zoom (16:9)", icon: "🔍", prompt: "Die Kamera zoomt sanft in das Bild hinein.", aspectRatio: '16:9' },
    "panUp": { name: "Kamerafahrt nach oben (9:16)", icon: "⬆️", prompt: "Die Kamera fährt sanft nach oben und enthüllt die Umgebung.", aspectRatio: '9:16' },
    "rotate": { name: "Dramatische Rotation (16:9)", icon: "🌀", prompt: "Eine langsame, dramatische Rotation um das Hauptmotiv herum.", aspectRatio: '16:9' },
    "cinematicPush": { name: "Kino-Schub (16:9)", icon: "➡️", prompt: "Ein langsamer kinoreifer Schub nach vorne, wie eine Kamerabewegung.", aspectRatio: '16:9' },
};

const DEFAULT_ADJUSTMENTS: Adjustments = { brightness: 0, contrast: 0, saturation: 0, vibrance: 0, structure: 0, faceLight: 0, dodge: 0, burn: 0 };
const DEFAULT_MAKEUP: MakeupState = { lashes: '', eyeliner: '', lipstick: '', eyeshadow: '', blush: '', skin: '' };

const MOOD_TAGS = [
  { label: 'Cinematisch', keyword: 'Cinematisch' },
  { label: 'Surreal', keyword: 'Surreal' },
  { label: 'Realistisch', keyword: 'Fotorealistisch' },
  { label: 'Porträt-Fokus', keyword: 'Porträt-Fokus' },
  { label: 'Ganzkörper', keyword: 'Ganzkörper' },
  { label: 'Romantisch', keyword: 'romantisches goldenes Licht' },
  { label: 'Leica A24', keyword: 'Leica SL3 A24 Ästhetik' },
  { label: 'Magazin-Cover', keyword: 'Magazin-Cover' },
  { label: 'Dramatisch', keyword: 'Dramatisch' },
  { label: 'Golden Hour', keyword: 'Golden Hour' },
  { label: 'Studio Barock', keyword: 'Studio Barock' },
];

const SURPRISE_PROMPTS: string[] = [
  "Elegantes 'Old Money' High-Fashion Editorial auf einer sonnigen Dachterrasse in Mailand mit Blick auf historische Marmor-Fassaden. Kleidung: maßgeschneiderter cremefarbener Kaschmirpullover lässig über den Schultern, beige Bundfaltenhose, Vintage-Designer-Sonnenbrille. Warmes Spätnachmittagslicht, Aperitivo-Flair, 35mm-Analog-Porträtästhetik, natürliche Hautporen und Gesichtszüge 1:1 beibehalten.",
  "Avantgardistisches High-Fashion Porträt vor skulpturaler, brutalistischer Sichtbeton-Architektur. Minimalistisches asymmetrisches Designer-Outfit in monochromem Schiefergrau und Wollweiß. Hartes grafisches Sonnenlicht mit dramatischen geometrischen Schattenlinien, Vogue-Cover-Ästhetik, authentische Identität unverändert.",
  "Ungestelltes modernes Lifestyle-Porträt in einem minimalistischen Designer-Café in Shibuya Tokio. Helles Zypressenholz, dampfende handgemachte Keramiktasse mit Matcha. Moderner Oversized-Wollblazer, natürliches weiches Fensterlicht, dezenter Tiefenunschärfe-Look, feine analoge Körnung, authentischer Gesichtsausdruck.",
  "Cinematisches Jetset-Lifestyle-Foto auf einem klassischen hölzernen Riva-Mahagoniboot vor den malerischen Steilklippen von Positano. Lockeres weißes Leinenhemd im Meereswind, azurblaues glitzerndes Wasser, warme goldene Abendsonne auf sonnengeküsster Haut, edle 70er-Jahre Riviera-Ästhetik.",
  "Stimmungsvolles skandinavisches Editorial in einem modernen Glas-Pavillon mitten im herbstlichen nebligen Birkenwald. Hochwertiger dunkelgrüner Grobstrick-Rollkragenpullover, diffuses nordisches Morgenlicht, Tautropfen an den Fenstern, ruhige und kraftvolle Ausstrahlung.",
  "Skulpturales Mode-Editorial auf einer unberührten terracottafarbenen Sanddüne während der goldenen Stunde. Fließendes seidenes Cape in tiefem Ockergelb, das sanft im Wüstenwind weht, dezenter skulpturaler Goldschmuck, warmes Chiaroscuro-Streiflicht, epische Magazin-Fotografie.",
  "Modernes Editorial in einem lichtdurchfluteten New Yorker Industrial-Loft mit hohen Decken, freiliegenden Backsteinwänden und zeitgenössischer Großformat-Kunst. Eleganter anthrazitfarbener Rollkragenpullover, minimalistische Silhouette, weiches diffuses Tageslicht, unaufdringlicher Luxus.",
  "Retro-Sport-Luxury Porträt auf einem privaten Sand-Tennisplatz im sonnigen Beverly Hills. Weißes Feinstrick-Poloshirt mit dezenten Streifen, Holzschläger in der Hand, warme schmeichelhafte Sonnenstrahlen mit feinem Lens Flare, natürliche Hauttextur und lebendiger Blick.",
  "Atmosphärisches, filmisches Nachtporträt in den nassen Kopfsteinpflastergassen von Soho London. Dunkelblauer maßgeschneiderter Wollmantel mit Seidenschal, bernsteinfarben spiegelnde Schaufenster und historische Straßenlaternen im leichten Abendregen, 50mm f/1.2 Bokeh-Perfektion.",
  "High-Fashion Editorial in einem prachtvollen viktorianischen Palmenhaus voller exotischer Monsteras und Baumfarne. Schmeichelhaftes warmes Sonnenlicht bricht durch die feuchten Glasdächer, lässig-eleganter Sommeranzug aus Sand-Leinen, feiner Pflanzendunst und edle organische Farben.",
  "Exklusives Lifestyle-Porträt auf dem Holzbalkon eines modernen Alpen-Chalets in Zermatt mit schneebedeckten Berggipfeln im Hintergrund. Dicker beiger Kaschmir-Cardigan, dampfende Tasse Espresso in der Hand, glühendes Alpenglühen-Licht auf dem Gesicht, natürliche Wärme und Gelassenheit.",
  "Elegantes Porträt auf einer Yacht-Terrasse im Hafen von Monaco zur Dämmerung. Eleganter nachtblauer Smoking/Cocktail-Look, funkelnde Lichter der Yachten und des Fürstentums im Hintergrund, cinematische Tiefenschärfe, High-Society Atmosphäre.",
  "Klassisch-zeitloses Kunstporträt in einem hellen Bauhaus-Atelier mit originalen Designklassikern. Schlichtes schwarzes Top / Hemd, klare Linienführung, natürliches Seitenlicht aus bodentiefen Fenstern, samtige Kontraste, Galerie-Qualität.",
  "Stilvolles Mid-Century-Modern Lifestyle-Porträt am Rand eines minimalistischen Pools vor einer modernistischer Architektur in Palm Springs. Lockeres Seidenhemd, Sonnenbrille in der Hand, schattenspendende Fächerpalmen im warmen pastellfarbenen Wüstenabendlicht.",
  "Meditatives, hochästhetisches Porträt auf einem schmalen Holzsteg im dichten Bambuswald von Arashiyama Kyoto. Minimalistische asiatisch inspirierte Leinenkleidung in sanftem Salbeigrün, zarte Lichtstrahlen fallen durch das Bambusdach, ruhiger und fokussierter Blick."
];

const App: React.FC = () => {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [selectedCategory, setSelectedCategory] = useState<string>('Alle');
  const [images, setImages] = useState<{file: File | null; url: string; name: string; role?: 'portrait' | 'fullbody' | 'general'}[]>([]);
  const [prompt, setPrompt] = useState<string>('');
  
  const [favorites, setFavorites] = useState<{ id: string; name: string; prompt: string }[]>(() => {
    try {
        const saved = localStorage.getItem('prompt_favorites');
        return saved ? JSON.parse(saved) : [];
    } catch (e) {
        return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('prompt_favorites', JSON.stringify(favorites));
  }, [favorites]);

  const [favoriteName, setFavoriteName] = useState<string>('');
  const [showSaveFavoriteInput, setShowSaveFavoriteInput] = useState<boolean>(false);

  const handleSaveFavorite = () => {
    if (!prompt.trim()) return;
    const nameToSave = favoriteName.trim() || `Favorit ${favorites.length + 1}`;
    const newFavorite = {
        id: Date.now().toString(),
        name: nameToSave,
        prompt: prompt.trim()
    };
    setFavorites(prev => [...prev, newFavorite]);
    setFavoriteName('');
    setShowSaveFavoriteInput(false);
  };

  const handleDeleteFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavorites(prev => prev.filter(f => f.id !== id));
  };

  const [keepClothing, setKeepClothing] = useState<boolean>(true);
  const [faceSecurity, setFaceSecurity] = useState<boolean>(true);
  const [multiImageMode, setMultiImageMode] = useState<'individual' | 'multi_ref'>('individual');
  const [sceneFraming, setSceneFraming] = useState<SceneFraming | null>(null);
  
  const [motionEffect, setMotionEffect] = useState<keyof typeof MOTION_EFFECTS | null>(null); // State für Motion-Effekt
  
  const [activePanel, setActivePanel] = useState<'tech' | 'makeup' | null>(null);
  const [adjustments, setAdjustments] = useState<Adjustments>(DEFAULT_ADJUSTMENTS);
  const [makeup, setMakeup] = useState<MakeupState>(DEFAULT_MAKEUP);
  const [results, setResults] = useState<BatchResult[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isEnhancingPrompt, setIsEnhancingPrompt] = useState<boolean>(false);
  const [enhanceError, setEnhanceError] = useState<string | null>(null);
  const [processingStatus, setProcessingStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleEnhancePrompt = async () => {
    if (isEnhancingPrompt) return;
    setIsEnhancingPrompt(true);
    setEnhanceError(null);
    try {
      const enhanced = await enhancePrompt(prompt, 'creative');
      if (enhanced) {
        setPrompt(enhanced);
        setMotionEffect(null);
      }
    } catch (err: any) {
      console.error("Fehler beim Verbessern des Prompts:", err);
      setEnhanceError(err.message || "Fehler beim Verbessern des Prompts.");
      setTimeout(() => setEnhanceError(null), 5000);
    } finally {
      setIsEnhancingPrompt(false);
    }
  };
  
  const [zoomedImage, setZoomedImage] = useState<{src: string; originalSrc?: string} | null>(null);
  const [saveModalData, setSaveModalData] = useState<{ url: string; originalFileName: string; mimeType: string } | null>(null);
  const [imageToCrop, setImageToCrop] = useState<{ url: string; index: number; fileName: string } | null>(null);

  // Wenn ein Creative-Preset gewählt wird, Motion-Effekt aufheben
  const handleCreativePresetSelect = (selectedPrompt: string) => {
    setMotionEffect(null);
    setPrompt(selectedPrompt);
  };

  // Wenn ein Motion-Effekt gewählt wird, Prompt setzen
  const handleMotionEffectSelect = (effectKey: keyof typeof MOTION_EFFECTS) => {
    setPrompt(MOTION_EFFECTS[effectKey].prompt);
    setMotionEffect(effectKey);
  };

  const handleSurpriseMe = () => {
    const candidates = SURPRISE_PROMPTS.filter(p => p !== prompt);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] || SURPRISE_PROMPTS[0];
    setMotionEffect(null);
    setPrompt(chosen);
  };

  const handleToggleMoodTag = (keyword: string) => {
    setPrompt(prev => {
      const current = prev.trim();
      if (!current) return keyword;

      // Check if keyword is already present
      const regex = new RegExp(`(,?\\s*${keyword})|(${keyword},?\\s*)`, 'gi');
      if (regex.test(current)) {
        const removed = current.replace(regex, '').replace(/^,\s*/, '').replace(/,\s*$/, '').trim();
        return removed;
      } else {
        return `${current}, ${keyword}`;
      }
    });
  };

  const handleSelectFraming = (framing: SceneFraming | null) => {
    setSceneFraming(framing);
    
    // Szenen-Schlagworte automatisch im Prompt synchronisieren
    const allFramingPhrases = FRAMING_OPTIONS.map(opt => opt.keywords);
    
    setPrompt(prev => {
      let updated = prev;
      for (const phrase of allFramingPhrases) {
        updated = updated.replace(phrase, '').trim();
      }
      // Bereinige doppelte Kommas oder Leerzeichen
      updated = updated.replace(/,\s*,/g, ',').replace(/^,\s*/, '').replace(/,\s*$/, '').trim();
      
      if (!framing) {
        return updated;
      }
      
      const newOption = FRAMING_OPTIONS.find(opt => opt.id === framing);
      if (!newOption) return updated;
      
      if (!updated) {
        return newOption.keywords;
      }
      return `${updated}, ${newOption.keywords}`;
    });
  };

  const handleImagesSelect = (files: File[]) => {
    setImages(prev => {
      const added = files.map(file => {
        const name = file.name.toLowerCase();
        let detectedRole: ImageRole = 'general';
        if (name.includes('2280') || name.includes('portrait') || name.includes('porträt') || name.includes('kopf') || name.includes('face')) {
          detectedRole = 'portrait';
        } else if (name.includes('2180') || name.includes('körper') || name.includes('koerper') || name.includes('body') || name.includes('tattoo') || name.includes('full')) {
          detectedRole = 'fullbody';
        }
        return { 
          file, 
          url: URL.createObjectURL(file), 
          name: file.name,
          role: detectedRole
        };
      });
      const combined = [...prev, ...added];

      const hasPortrait = combined.some(img => img.role === 'portrait');
      const hasFullbody = combined.some(img => img.role === 'fullbody');

      if (combined.length >= 2) {
        if (!hasPortrait && !hasFullbody) {
          combined[0].role = 'portrait';
          combined[1].role = 'fullbody';
        } else if (hasPortrait && !hasFullbody) {
          const nonPortrait = combined.findIndex(img => img.role !== 'portrait');
          if (nonPortrait !== -1) combined[nonPortrait].role = 'fullbody';
        } else if (!hasPortrait && hasFullbody) {
          const nonBody = combined.findIndex(img => img.role !== 'fullbody');
          if (nonBody !== -1) combined[nonBody].role = 'portrait';
        }
      } else if (combined.length === 1 && combined[0].role === 'general') {
        combined[0].role = 'portrait';
      }

      return combined;
    });
    setError(null);
  };

  const handleSwapRoles = () => {
    setImages(prev => {
      if (prev.length < 2) return prev;
      const updated = [...prev];
      const role0 = updated[0].role === 'portrait' ? 'fullbody' : 'portrait';
      const role1 = updated[1].role === 'portrait' ? 'fullbody' : 'portrait';
      updated[0] = { ...updated[0], role: role0 };
      updated[1] = { ...updated[1], role: role1 };
      return updated;
    });
  };

  const handleImageRoleChange = (index: number, role: 'portrait' | 'fullbody' | 'general') => {
    setImages(prev => {
      const updated = [...prev];
      if (updated[index]) {
        updated[index] = { ...updated[index], role };
        // Wenn eine Rolle abgewählt wird (general), bleibt das andere Bild völlig unangetastet
        // Nur wenn eine Rolle aktiv zugewiesen wird und die gleiche Rolle schon vergeben ist, weicht das andere Bild aus
        if (updated.length === 2 && role !== 'general') {
          const otherIdx = index === 0 ? 1 : 0;
          if (role === 'portrait' && updated[otherIdx].role === 'portrait') {
            updated[otherIdx] = { ...updated[otherIdx], role: 'fullbody' };
          } else if (role === 'fullbody' && updated[otherIdx].role === 'fullbody') {
            updated[otherIdx] = { ...updated[otherIdx], role: 'portrait' };
          }
        }
      }
      return updated;
    });
  };

  const handleAutoAssignRoles = () => {
    setImages(prev => {
      const updated = [...prev];
      if (updated.length >= 1) updated[0] = { ...updated[0], role: 'portrait' };
      if (updated.length >= 2) updated[1] = { ...updated[1], role: 'fullbody' };
      return updated;
    });
  };

  const handleImageRemove = (index: number) => {
    const newImages = [...images];
    URL.revokeObjectURL(newImages[index].url);
    newImages.splice(index, 1);
    setImages(newImages);
  };

  const handleSubmit = async () => {
    if (images.length === 0) { setError('Bitte lade mindestens ein Bild hoch.'); return; }
    if (!prompt) { setError('Bitte gib einen Prompt ein oder wähle einen Style / Motion-Effekt.'); return; }
    
    setIsLoading(true); 
    setError(null);

    const isMultiReferenceMode = multiImageMode === 'multi_ref' && !motionEffect && images.length >= 2;

    if (isMultiReferenceMode) {
      // Porträt-Kopf (Master-Identität) und Körper/Tattoos sauber identifizieren
      const portraitImg = images.find(img => img.role === 'portrait') || images[0];
      const bodyImg = images.find(img => img !== portraitImg && img.role === 'fullbody') || images.find(img => img !== portraitImg) || images[1];

      // WICHTIG: Das Porträt (Kopf) MUSS IMMER an Index 0 liegen
      const multiRefs: ReferenceImageInput[] = [
        { fileOrUrl: portraitImg.file || portraitImg.url, role: 'portrait' },
        { fileOrUrl: bodyImg.file || bodyImg.url, role: 'fullbody' }
      ];

      const resultsList: BatchResult[] = [
        {
          originalUrl: portraitImg.url,
          originalFileName: `Kombiniert: Kopf (${portraitImg.name}) + Körper (${bodyImg.name})`,
          versions: [],
          currentVersionIndex: -1
        },
        {
          originalUrl: portraitImg.url,
          originalFileName: `Reines Master-Porträt: ${portraitImg.name} (~90%+ Identität)`,
          versions: [],
          currentVersionIndex: -1
        }
      ];
      setResults(resultsList);

      const makeupDetails = Object.values(makeup).filter(Boolean).join(', ');
      const techDetails = [
        adjustments.brightness !== 0 ? `Helligkeit: ${adjustments.brightness > 0 ? '+' : ''}${adjustments.brightness}%` : null,
        adjustments.contrast !== 0 ? `Kontrast: ${adjustments.contrast > 0 ? '+' : ''}${adjustments.contrast}%` : null,
        adjustments.saturation !== 0 ? `Sättigung: ${adjustments.saturation > 0 ? '+' : ''}${adjustments.saturation}%` : null,
        adjustments.faceLight !== 0 ? `Gesichtsbeleuchtung: ${adjustments.faceLight > 0 ? '+' : ''}${adjustments.faceLight}%` : null,
        adjustments.structure !== 0 ? `Detailschärfe: ${adjustments.structure > 0 ? '+' : ''}${adjustments.structure}%` : null,
      ].filter(Boolean).join(', ');

      let baseFinalPrompt = prompt.trim();
      if (techDetails) baseFinalPrompt += `. Belichtungs-Parameter: ${techDetails}`;
      if (makeupDetails) baseFinalPrompt += `. Kosmetik-Details: ${makeupDetails}`;
      if (sceneFraming) {
        const activeOpt = FRAMING_OPTIONS.find(o => o.id === sceneFraming);
        if (activeOpt && !baseFinalPrompt.includes(activeOpt.keywords)) {
          baseFinalPrompt += `. ${activeOpt.keywords}`;
        }
      }

      // Bild 1: Kombinierte Multi-Referenz (Kopf aus Porträt + Körper/Tattoos aus Referenz 2)
      setProcessingStatus(`Generiere Aufnahme 1: Kopf (${portraitImg.name}) + Körper & Tattoos (${bodyImg.name})...`);
      try {
        const content1 = await editImage(multiRefs, baseFinalPrompt, { keepClothing, keepIdentity: faceSecurity });
        resultsList[0].versions = [{ result: { type: 'image', content: content1 }, error: null, timestamp: Date.now(), feedback: null }];
        resultsList[0].currentVersionIndex = 0;
        setResults([...resultsList]);
      } catch (e1: any) {
        console.error("Fehler bei Aufnahme 1", e1);
        resultsList[0].versions = [{ result: null, error: e1.message || 'Fehler bei Aufnahme 1', timestamp: Date.now(), feedback: null }];
        resultsList[0].currentVersionIndex = 0;
        setResults([...resultsList]);
      }

      // Bild 2: Reines Master-Porträt direkt auf dem Porträt-Foto (die bewährte 90%+ Methode!)
      setProcessingStatus(`Generiere Aufnahme 2: Reines Master-Porträt mit maximaler Identitätstreue (~90%+)...`);
      try {
        const content2 = await editImage(portraitImg.file || portraitImg.url, baseFinalPrompt, { keepClothing, keepIdentity: faceSecurity });
        resultsList[1].versions = [{ result: { type: 'image', content: content2 }, error: null, timestamp: Date.now(), feedback: null }];
        resultsList[1].currentVersionIndex = 0;
        setResults([...resultsList]);
      } catch (e2: any) {
        console.error("Fehler bei Aufnahme 2", e2);
        resultsList[1].versions = [{ result: null, error: e2.message || 'Fehler bei Aufnahme 2', timestamp: Date.now(), feedback: null }];
        resultsList[1].currentVersionIndex = 0;
        setResults([...resultsList]);
      }
    } else {
      // Standard Einzel- oder Batch-Modus
      const currentBatch: BatchResult[] = images.map(img => ({
          originalUrl: img.url,
          originalFileName: img.name,
          versions: [],
          currentVersionIndex: -1
      }));
      setResults(currentBatch);

      // Bestimme das primäre Master-Porträt (Priorität: role === 'portrait' oder erstes Bild)
      const masterPortrait = images.find(img => img.role === 'portrait') || (images.length > 0 ? images[0] : null);

      for (let i = 0; i < images.length; i++) {
        const image = images[i];
        try {
            if (motionEffect) {
              setProcessingStatus(`Generiere Video für Bild ${i + 1}/${images.length} (kann einige Minuten dauern)...`);
              const videoData = MOTION_EFFECTS[motionEffect];
              if (!videoData) throw new Error("Unbekannter Motion-Effekt.");

              const content = await generateAnimatedVideo(
                  image.file || image.url,
                  videoData.prompt,
                  '720p', // Standard-Videoauflösung
                  videoData.aspectRatio || '16:9', // Standard-Seitenverhältnis
                  videoData.prompt 
              );
              
              currentBatch[i].versions = [{ result: { type: 'video', content }, error: null, timestamp: Date.now(), feedback: null }];
              currentBatch[i].currentVersionIndex = 0;
              setResults([...currentBatch]);

            } else {
              setProcessingStatus(`Bearbeite Bild ${i + 1}/${images.length}...`);
              
              // Verhindere API-Burst-Throttling zwischen aufeinanderfolgenden Bildern
              if (i > 0) {
                setProcessingStatus(`Qualitäts-Sicherung für Bild ${i + 1}/${images.length}...`);
                await new Promise(r => setTimeout(r, 1600));
              }

              const makeupDetails = Object.values(makeup).filter(Boolean).join(', ');
              const techDetails = [
                adjustments.brightness !== 0 ? `Helligkeit: ${adjustments.brightness > 0 ? '+' : ''}${adjustments.brightness}%` : null,
                adjustments.contrast !== 0 ? `Kontrast: ${adjustments.contrast > 0 ? '+' : ''}${adjustments.contrast}%` : null,
                adjustments.saturation !== 0 ? `Sättigung: ${adjustments.saturation > 0 ? '+' : ''}${adjustments.saturation}%` : null,
                adjustments.faceLight !== 0 ? `Gesichtsbeleuchtung: ${adjustments.faceLight > 0 ? '+' : ''}${adjustments.faceLight}%` : null,
                adjustments.structure !== 0 ? `Detailschärfe: ${adjustments.structure > 0 ? '+' : ''}${adjustments.structure}%` : null,
              ].filter(Boolean).join(', ');

              let finalPrompt = prompt.trim();
              if (techDetails) {
                finalPrompt += `. Belichtungs-Parameter: ${techDetails}`;
              }
              if (makeupDetails) {
                finalPrompt += `. Kosmetik-Details: ${makeupDetails}`;
              }
              if (sceneFraming) {
                const activeOpt = FRAMING_OPTIONS.find(o => o.id === sceneFraming);
                if (activeOpt && !finalPrompt.includes(activeOpt.keywords)) {
                  finalPrompt += `. ${activeOpt.keywords}`;
                }
              }

              // FORENSISCHE GESICHTS-KORREKTUR IM BATCH-MODUS:
              // Das 2. Ergebnis im Batch (z.B. Ganzkörperbild oder Zweitbild) verlor zuvor Gesichtsqualität,
              // weil der KI nur das weit entfernte Bild übergeben wurde.
              // LÖSUNG: Wenn ein Master-Porträt existiert und dieses Bild nicht das Master-Porträt ist,
              // übergeben wir IMMER das Master-Porträt als Kopf-Referenz an Position 0!
              let inputPayload: File | string | ReferenceImageInput[];
              const isSecondaryImage = masterPortrait && masterPortrait !== image;
              // Nur wenn der Nutzer den Bildern explizit 'portrait' UND 'fullbody' Rollen zugewiesen hat,
              // nutzen wir beim Zweitbild das Porträt als Kopf-Anker.
              // Sind die Bilder neutral ('general') oder deaktiviert, bleibt jedes Bild zu 100% separat!
              if (isSecondaryImage && masterPortrait.role === 'portrait' && image.role === 'fullbody') {
                inputPayload = [
                  { fileOrUrl: masterPortrait.file || masterPortrait.url, role: 'portrait' },
                  { fileOrUrl: image.file || image.url, role: 'fullbody' }
                ];
              } else {
                inputPayload = image.file || image.url;
              }

              const content = await editImage(inputPayload, finalPrompt, { keepClothing, keepIdentity: faceSecurity });
              
              currentBatch[i].versions = [{ result: { type: 'image', content }, error: null, timestamp: Date.now(), feedback: null }];
              currentBatch[i].currentVersionIndex = 0;
              setResults([...currentBatch]);
            }
        } catch (e: any) {
            console.error("Fehler bei Bild " + (i+1), e);
            currentBatch[i].versions = [{ result: null, error: e.message || 'Ein unbekannter Fehler ist aufgetreten.', timestamp: Date.now(), feedback: null }];
            currentBatch[i].currentVersionIndex = 0;
            setResults([...currentBatch]);
        }
      }
    }
    setIsLoading(false); 
    setProcessingStatus(null);
  };

  const handleFeedback = (resultIndex: number, versionIndex: number, feedback: 'up' | 'down') => {
    setResults(prev => {
        const newResults = [...prev];
        const result = newResults[resultIndex];
        if (result && result.versions[versionIndex]) {
            const currentFeedback = result.versions[versionIndex].feedback;
            result.versions[versionIndex].feedback = currentFeedback === feedback ? null : feedback;
            
            console.log(`Feedback for ${result.originalFileName} (Version ${versionIndex + 1}): ${feedback}`);
        }
        return newResults;
    });
  };

  const [variationLoadingIndex, setVariationLoadingIndex] = useState<number | null>(null);

  const handleVersionChange = (index: number, direction: 'prev' | 'next') => {
    setResults(prev => {
        const newResults = [...prev];
        const res = newResults[index];
        if (direction === 'prev' && res.currentVersionIndex > 0) {
            res.currentVersionIndex--;
        } else if (direction === 'next' && res.currentVersionIndex < res.versions.length - 1) {
            res.currentVersionIndex++;
        }
        return newResults;
    });
  };

  const handleCreateVariation = async (index: number) => {
    if (variationLoadingIndex !== null) return;
    const targetItem = results[index];
    if (!targetItem) return;
    const currentVersion = targetItem.versions[targetItem.currentVersionIndex];
    if (!currentVersion || !currentVersion.result || currentVersion.result.type !== 'image') return;

    const baseImage = currentVersion.result.content;
    setVariationLoadingIndex(index);

    try {
      const variationDirectives = [
        "Erstelle eine faszinierende neue Variante dieser Szene: Verändere subtil die Lichtstimmung mit warmen Lichtreflexen, feinen Schatten und cinematischem Akzentlicht.",
        "Erstelle eine Variante mit alternativer Farbbalance, leicht verändertem Lichteinfall und feinerer Tiefenschärfe.",
        "Erstelle eine kreative Variante mit dezent anderer Umgebungs-Atmosphäre und edlem Glanzlicht.",
        "Erstelle eine Variante mit frischem Blickwinkel-Eindruck, weicherem Studiolicht und harmonischer Ausleuchtung."
      ];
      const chosenDirective = variationDirectives[Math.floor(Math.random() * variationDirectives.length)];
      const variationPrompt = prompt ? `${prompt}. ${chosenDirective}` : chosenDirective;

      // Wenn Referenzbilder vorhanden sind, nutze IMMER die Original-Referenzen als Anker gegen Identitätsverlust
      const inputToUse = images.length >= 2
        ? images.map((img, idx) => ({
            fileOrUrl: img.file || img.url,
            role: idx === 0 ? 'portrait' as const : (idx === 1 ? 'fullbody' as const : (img.role || 'general' as const))
          }))
        : baseImage;

      const newContent = await editImage(inputToUse, variationPrompt, {
        keepClothing,
        keepIdentity: faceSecurity
      });

      const newVersion: GenerationVersion = {
        result: { type: 'image', content: newContent },
        error: null,
        timestamp: Date.now(),
        feedback: null
      };

      setResults(prev => {
        const updated = [...prev];
        if (updated[index]) {
          const newVersions = [...updated[index].versions, newVersion];
          updated[index] = {
            ...updated[index],
            versions: newVersions,
            currentVersionIndex: newVersions.length - 1
          };
        }
        return updated;
      });
    } catch (err: any) {
      console.error("Fehler beim Erstellen der Variante:", err);
      const errorVersion: GenerationVersion = {
        result: null,
        error: err.message || 'Variante konnte nicht generiert werden.',
        timestamp: Date.now(),
        feedback: null
      };
      setResults(prev => {
        const updated = [...prev];
        if (updated[index]) {
          const newVersions = [...updated[index].versions, errorVersion];
          updated[index] = {
            ...updated[index],
            versions: newVersions,
            currentVersionIndex: newVersions.length - 1
          };
        }
        return updated;
      });
    } finally {
      setVariationLoadingIndex(null);
    }
  };

  const isDark = theme === 'dark';
  const categories = ['Alle', ...Object.keys(STUDIO_PRESETS)];
  const activePresets = selectedCategory === 'Alle' 
    ? STUDIO_PRESETS 
    : { [selectedCategory]: STUDIO_PRESETS[selectedCategory] || [] };

  return (
    <div className={`min-h-screen transition-colors duration-300 font-sans ${isDark ? 'bg-black text-white' : 'bg-gray-50 text-gray-900'}`}>
      <div className="container mx-auto max-w-[1200px] p-3 sm:p-6 pb-24 relative z-10">
        
        {/* Theme Toggle - sauber rechts oben ausgerichtet, damit die Mitte nicht verzerrt wird */}
        <div className="flex justify-end mb-1">
            <button 
                onClick={() => setTheme(isDark ? 'light' : 'dark')} 
                className={`p-2 rounded-full border shadow-md transition-all active:scale-95 ${isDark ? 'border-white/10 bg-gray-900/80 text-yellow-400 hover:bg-gray-800' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-100'}`}
                title={isDark ? "Helles Design" : "Dunkles Design"}
            >
                {isDark ? "☀️" : "🌙"}
            </button>
        </div>

        {/* Exakt bündiger, kompakter und moderner Header */}
        <header className="flex flex-col items-center text-center mb-5 sm:mb-8 px-2">
            <div className={`inline-flex items-center gap-2 px-3.5 py-1 rounded-full border shadow-sm backdrop-blur-md mb-2 ${isDark ? 'bg-gray-900/90 border-white/10' : 'bg-white/90 border-gray-200'}`}>
                <span className="w-1.5 h-1.5 rounded-full bg-gradient-to-r from-pink-500 to-indigo-500 animate-pulse"></span>
                <span className="text-[9px] font-black tracking-widest uppercase bg-gradient-to-r from-pink-500 via-purple-400 to-indigo-400 bg-clip-text text-transparent">CREATIVE FX & BEAUTY STUDIO</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight uppercase leading-tight mb-0.5">Der Vibe</h1>
            <div className="text-xs sm:text-sm font-black tracking-[0.2em] sm:tracking-[0.25em] uppercase mb-1 bg-gradient-to-r from-pink-500 via-purple-400 to-indigo-400 bg-clip-text text-transparent whitespace-nowrap">einfach anders...</div>
            <div className={`text-[8px] sm:text-[9px] font-bold opacity-40 tracking-wider uppercase max-w-xs sm:max-w-md ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Kreative Bildbearbeitung & Beauty Studio • Powered by M.J</div>
        </header>

        <main className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-start">
            <div className="md:col-span-5 lg:col-span-5 flex flex-col gap-6">
                <section className={`p-6 rounded-2xl border shadow-xl ${isDark ? 'bg-gray-900/50 border-white/5' : 'bg-white border-gray-200'}`}>
                    <ImageUploader 
                        onImagesSelect={handleImagesSelect} 
                        images={images} 
                        onImageRemove={handleImageRemove} 
                        onImageClick={url => setZoomedImage({src: url})} 
                        onImageCrop={idx => setImageToCrop({url: images[idx].url, index: idx, fileName: images[idx].name})} 
                        onImageRoleChange={handleImageRoleChange}
                        onAutoAssignRoles={handleAutoAssignRoles}
                        onSwapRoles={handleSwapRoles}
                        isDarkMode={isDark} 
                    />

                    {/* 2-Bilder Arbeitsmodus Auswahl */}
                    {images.length >= 2 && (
                      <div className="mt-4 pt-4 border-t border-white/10 flex flex-col gap-2.5">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-black uppercase tracking-wider opacity-70">
                            Verarbeitungs-Modus für {images.length} Bilder
                          </label>
                          <span className="text-[9px] font-bold text-indigo-400">
                            {images.find(i => i.role === 'portrait')?.name ? `👤 Kopf: ${images.find(i => i.role === 'portrait')?.name}` : ''}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setMultiImageMode('individual')}
                            className={`p-2.5 rounded-xl text-left border transition-all ${
                              multiImageMode === 'individual'
                                ? 'bg-indigo-600 text-white border-indigo-400 font-bold shadow-md ring-2 ring-indigo-500/40'
                                : isDark ? 'bg-black/30 text-gray-400 border-white/10 hover:bg-black/50' : 'bg-gray-50 text-gray-600 border-gray-200'
                            }`}
                          >
                            <div className="text-[10px] font-black flex items-center gap-1.5">
                              <span>📸</span>
                              <span>BATCH-MODUS</span>
                            </div>
                            <div className="text-[8px] opacity-80 leading-tight mt-0.5">
                              Jedes Bild einzeln bearbeiten (bewährte ~90% Identitätstreue)
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => setMultiImageMode('multi_ref')}
                            className={`p-2.5 rounded-xl text-left border transition-all ${
                              multiImageMode === 'multi_ref'
                                ? 'bg-gradient-to-r from-indigo-600 to-amber-600 text-white border-amber-400 font-bold shadow-md ring-2 ring-amber-500/40'
                                : isDark ? 'bg-black/30 text-gray-400 border-white/10 hover:bg-black/50' : 'bg-gray-50 text-gray-600 border-gray-200'
                            }`}
                          >
                            <div className="text-[10px] font-black flex items-center gap-1.5">
                              <span>👤+🧍</span>
                              <span>KOMBINIERT</span>
                            </div>
                            <div className="text-[8px] opacity-80 leading-tight mt-0.5">
                              Kopf aus Porträt + Körper & Tattoos aus Ganzkörperbild
                            </div>
                          </button>
                        </div>
                      </div>
                    )}

                    {error && <p className="mt-4 text-xs font-bold text-red-500 bg-red-500/10 p-3 rounded-lg border border-red-500/20">{error}</p>}
                </section>

                <section className={`p-6 rounded-2xl border shadow-xl space-y-6 ${isDark ? 'bg-gray-900/50 border-white/5' : 'bg-white border-gray-200'}`}>
                    {/* Szenen-Konfigurations-Panel (Nahaufnahme, Halbtotale, Ganzkörper) */}
                    <SceneConfigurationPanel 
                      selectedFraming={sceneFraming}
                      onSelectFraming={handleSelectFraming}
                      isDarkMode={isDark}
                    />

                    <div className="flex flex-col gap-3">
                        <label className={`text-[10px] font-black uppercase tracking-widest opacity-50`}>Sicherheits-Level & Schutz</label>
                        <div className="flex flex-col gap-2">
                            <button 
                                onClick={() => setFaceSecurity(!faceSecurity)} 
                                title="Schützt Kopfform, Konturen, Augen, Nase, Mund, Wangen und Mimik vor Veränderungen"
                                className={`flex items-center justify-between px-4 py-3 rounded-xl text-[10px] font-black border transition-all ${faceSecurity ? 'bg-blue-600/20 border-blue-500/50 text-blue-400' : 'bg-gray-500/10 border-white/10 text-gray-500'}`}
                            >
                                <div className="flex flex-col text-left">
                                    <span className="flex items-center gap-2">🛡️ GESICHTS-IDENTITÄT (100%)</span>
                                    <span className="text-[8px] font-normal opacity-70 mt-0.5">Tabu: Kopfform, Konturen, Augen, Nase, Mund, Mimik</span>
                                </div>
                                <span>{faceSecurity ? 'AKTIV' : 'AUS'}</span>
                            </button>
                            <button onClick={() => setKeepClothing(!keepClothing)} className={`flex items-center justify-between px-4 py-3 rounded-xl text-[10px] font-black border transition-all ${keepClothing ? 'bg-green-600/20 border-green-500/50 text-green-400' : 'bg-gray-500/10 border-white/10 text-gray-500'}`}>
                                <span>👗 KLEIDUNG BEIBEHALTEN</span>
                                <span>{keepClothing ? 'JA' : 'NEIN'}</span>
                            </button>
                        </div>
                    </div>
                    
                    {/* Preset Selection Area */}
                    <div className="flex flex-col gap-3">
                         <div className="flex items-center justify-between">
                            <label className={`text-[10px] font-black uppercase tracking-widest opacity-50`}>Style wählen</label>
                            <span className="text-[9px] font-bold opacity-40 uppercase tracking-wider">{Object.values(STUDIO_PRESETS).flat().length} Presets</span>
                         </div>

                          {/* Kategorie-Filterleiste */}
                          <div className="flex gap-1.5 overflow-x-auto pb-2.5 pt-0.5 custom-scrollbar touch-pan-x">
                             {categories.map((cat) => {
                                 const isSelected = selectedCategory === cat;
                                 return (
                                     <button
                                         key={cat}
                                         type="button"
                                         onClick={() => setSelectedCategory(cat)}
                                         className={`px-3 py-1.5 rounded-full text-[10px] font-black tracking-wider uppercase whitespace-nowrap transition-all border shrink-0 ${
                                             isSelected 
                                                 ? 'bg-gradient-to-r from-pink-600 to-indigo-600 text-white border-transparent shadow-md scale-[1.02]' 
                                                 : (isDark ? 'bg-gray-900/80 border-white/10 text-gray-400 hover:text-white hover:bg-gray-800' : 'bg-gray-100 border-gray-200 text-gray-600 hover:bg-gray-200')
                                         }`}
                                     >
                                         {cat}
                                     </button>
                                 );
                             })}
                          </div>

                          <div className="flex flex-col gap-4 max-h-[360px] overflow-y-auto pr-2 custom-scrollbar">
                             {Object.entries(activePresets).map(([category, items]) => (
                                 <div key={category}>
                                     <h3 className={`text-[9px] font-bold uppercase mb-2 ml-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{category}</h3>
                                     <div className="grid grid-cols-2 gap-2">
                                         {items.map((item) => {
                                             const isSelected = prompt === item.prompt && !motionEffect;
                                             return (
                                                 <button
                                                     key={item.name}
                                                     onClick={() => handleCreativePresetSelect(item.prompt)}
                                                     className={`p-2.5 sm:p-3 rounded-xl border text-left transition-all hover:scale-[1.02] active:scale-95 flex items-center gap-2.5
                                                         ${isSelected 
                                                             ? 'bg-gradient-to-r from-pink-600/20 to-indigo-600/20 border-indigo-400 text-white shadow-md ring-1 ring-indigo-500/50' 
                                                             : (isDark ? 'bg-black/30 border-white/10 text-gray-400 hover:bg-black/50 hover:border-white/20' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100')}
                                                     `}
                                                 >
                                                     <span className="text-lg sm:text-xl shrink-0">{item.icon}</span>
                                                     <span className="text-[10px] font-black uppercase leading-tight break-words line-clamp-2">{item.name}</span>
                                                 </button>
                                             );
                                         })}
                                     </div>
                                 </div>
                             ))}
                          </div>
                     </div>

                    {/* Motion Effects Section */}
                    <div className="flex flex-col gap-2.5">
                        <div className="flex items-center justify-between">
                            <label className={`text-[10px] font-black uppercase tracking-widest opacity-50`}>Motion-Effekte (Video)</label>
                            {motionEffect && (
                                <button 
                                    onClick={() => { setMotionEffect(null); setPrompt(''); }}
                                    className="text-[9px] font-black uppercase tracking-wider text-pink-400 hover:text-pink-300"
                                >
                                    ✕ Effekt abwählen
                                </button>
                            )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            {Object.entries(MOTION_EFFECTS).map(([key, item]) => {
                                const isSelected = motionEffect === key;
                                return (
                                    <button
                                        key={key}
                                        onClick={() => handleMotionEffectSelect(key as keyof typeof MOTION_EFFECTS)}
                                        className={`p-3 rounded-xl border text-left transition-all hover:scale-[1.02] active:scale-95 flex items-center gap-3
                                            ${isSelected 
                                                ? 'bg-purple-600/20 border-purple-400 text-purple-200 ring-1 ring-purple-500/50 shadow-md' 
                                                : (isDark ? 'bg-black/30 border-white/10 text-gray-400 hover:bg-black/50 hover:border-white/20' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100')}
                                        `}
                                    >
                                        <span className="text-xl">{item.icon}</span>
                                        <span className="text-[10px] font-black uppercase leading-tight">{item.name}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex flex-col gap-2.5">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                            <label className="text-[10px] font-black uppercase tracking-widest opacity-50">Prompt & Vision</label>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleSurpriseMe}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[10px] font-black uppercase tracking-wider transition-all shadow-sm active:scale-95 ${
                                        isDark
                                            ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25 hover:border-amber-400'
                                            : 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                                    }`}
                                    title="Fügt einen zufälligen, modernen und stilvollen Trend-Prompt ein"
                                >
                                    <span>🎲 Überrasch mich</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={handleEnhancePrompt}
                                    disabled={isEnhancingPrompt}
                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[10px] font-black uppercase tracking-wider transition-all shadow-sm active:scale-95 disabled:opacity-50 bg-indigo-600/15 border-indigo-500/40 text-indigo-300 hover:bg-indigo-600/25 hover:border-indigo-400"
                                    title={prompt.trim() ? "Verfeinert den aktuellen Prompt per KI um kreative Details" : "Generiert eine kreative Prompt-Idee per KI"}
                                >
                                    {isEnhancingPrompt ? (
                                        <>
                                            <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24" fill="none">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                                            </svg>
                                            <span>Optimiere...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span>✨ Verbessere Prompt</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Klickbare Stimmungs-Tags oberhalb des Prompt-Textfeldes */}
                        <div className="flex flex-col gap-1.5">
                            <div className="flex items-center justify-between">
                                <span className={`text-[9px] font-bold uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                    ✨ Stimmungs-Tags (Klicken zum Ergänzen)
                                </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {MOOD_TAGS.map(tag => {
                                    const isActive = prompt.toLowerCase().includes(tag.keyword.toLowerCase()) || prompt.toLowerCase().includes(tag.label.toLowerCase());
                                    return (
                                        <button
                                            key={tag.label}
                                            type="button"
                                            onClick={() => handleToggleMoodTag(tag.keyword)}
                                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all border shadow-sm ${
                                                isActive
                                                    ? 'bg-gradient-to-r from-pink-600 to-indigo-600 text-white border-transparent ring-2 ring-indigo-500/40'
                                                    : (isDark 
                                                        ? 'bg-gray-800/80 border-gray-700 text-gray-300 hover:bg-gray-700 hover:text-white' 
                                                        : 'bg-gray-100 border-gray-300 text-gray-700 hover:bg-gray-200')
                                            }`}
                                        >
                                            {isActive ? '✓ ' : '+ '}{tag.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="relative">
                            <textarea 
                                value={prompt} 
                                onChange={e => {
                                    setPrompt(e.target.value);
                                    setMotionEffect(null); // Custom-Prompt hebt Motion-Effekt auf
                                }} 
                                placeholder="Oder beschreibe deine eigene Vision..." 
                                className={`w-full h-24 p-4 rounded-xl border transition-all resize-none text-sm font-medium focus:ring-1 focus:ring-offset-0 outline-none
                                    ${isDark 
                                        ? 'bg-black/50 border-white/10 text-white focus:border-white/30' 
                                        : 'bg-gray-50 border-gray-200 text-gray-900 focus:border-indigo-300'}
                                `} 
                            />
                            {prompt && (
                                <button onClick={() => {setPrompt(''); setMotionEffect(null);}} className="absolute top-2 right-2 p-1 rounded-full bg-gray-500/20 hover:bg-gray-500/40 text-gray-400">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                                </button>
                            )}
                        </div>
                        {enhanceError && (
                            <p className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1.5 rounded-lg">
                                {enhanceError}
                            </p>
                        )}
                    </div>
                    
                    {/* Prompt Favoriten */}
                    <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                            <label className="text-[10px] font-black uppercase tracking-widest opacity-50">Favoriten</label>
                            {prompt.trim() && !showSaveFavoriteInput && (
                                <button 
                                    onClick={() => setShowSaveFavoriteInput(true)}
                                    className="text-[9px] font-black uppercase tracking-wider hover:opacity-80 transition-all text-pink-400"
                                >
                                    ⭐ Prompt speichern
                                </button>
                            )}
                        </div>

                        {showSaveFavoriteInput && (
                            <div className="flex gap-2 items-center">
                                <input
                                    type="text"
                                    value={favoriteName}
                                    onChange={e => setFavoriteName(e.target.value)}
                                    placeholder="Name für diesen Favoriten..."
                                    className={`flex-1 px-3 py-1.5 rounded-lg border text-xs outline-none ${isDark ? 'bg-black/30 border-white/10 text-white focus:border-white/30' : 'bg-gray-50 border-gray-200 text-gray-900 focus:border-indigo-300'}`}
                                />
                                <button
                                    onClick={handleSaveFavorite}
                                    className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase ${isDark ? 'bg-white text-black hover:bg-gray-200' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
                                >
                                    Sichern
                                </button>
                                <button
                                    onClick={() => { setShowSaveFavoriteInput(false); setFavoriteName(''); }}
                                    className="p-1.5 rounded-lg text-gray-500 hover:text-gray-400"
                                >
                                    ✕
                                </button>
                            </div>
                        )}

                        {favorites.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto custom-scrollbar">
                                {favorites.map(fav => (
                                    <div
                                        key={fav.id}
                                        onClick={() => {
                                            setPrompt(fav.prompt);
                                            setMotionEffect(null);
                                        }}
                                        className={`group px-2.5 py-1 rounded-lg border text-[10px] font-bold uppercase cursor-pointer transition-all flex items-center gap-2 hover:scale-[1.02] active:scale-95
                                            ${prompt === fav.prompt 
                                                ? 'bg-gradient-to-r from-pink-600/20 to-indigo-600/20 border-indigo-400 text-white ring-1 ring-indigo-500/50 font-extrabold' 
                                                : (isDark ? 'bg-black/30 border-white/10 text-gray-400 hover:bg-black/50 hover:border-white/20' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100')}
                                        `}
                                        title={fav.prompt}
                                    >
                                        <span>⭐ {fav.name}</span>
                                        <button
                                            onClick={(e) => handleDeleteFavorite(fav.id, e)}
                                            className="opacity-40 group-hover:opacity-100 hover:text-red-500 transition-opacity"
                                        >
                                            ✕
                                        </button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className={`text-[9px] font-bold uppercase tracking-wider opacity-30 italic ml-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                                Keine gespeicherten Favoriten
                            </div>
                        )}
                    </div>
                    
                    <div className={`pt-2 border-t ${isDark ? 'border-white/5' : 'border-gray-100'}`}>
                        <div className="flex gap-2 p-1 bg-black/20 rounded-xl mb-4">
                            <button onClick={() => setActivePanel(activePanel === 'tech' ? null : 'tech')} className={`flex-1 py-2 text-[10px] font-black rounded-lg transition-all ${activePanel === 'tech' ? 'bg-white/10 text-white shadow-sm' : 'opacity-40 hover:opacity-70'}`}>TECHNIK</button>
                            <button onClick={() => setActivePanel(activePanel === 'makeup' ? null : 'makeup')} className={`flex-1 py-2 text-[10px] font-black rounded-lg transition-all ${activePanel === 'makeup' ? 'bg-white/10 text-white shadow-sm' : 'opacity-40 hover:opacity-70'}`}>KOSMETIK</button>
                        </div>
                        
                        {activePanel === 'tech' && <AdjustmentPanel values={adjustments} onChange={(k, v) => setAdjustments({...adjustments, [k]: v})} onReset={() => setAdjustments(DEFAULT_ADJUSTMENTS)} isDarkMode={isDark} />}
                        {activePanel === 'makeup' && <MakeupPanel values={makeup} onChange={(k, v) => setMakeup({...makeup, [k]: v})} onReset={() => setMakeup(DEFAULT_MAKEUP)} isDarkMode={isDark} />}
                    </div>

                    <button 
                        onClick={handleSubmit} 
                        disabled={isLoading || images.length === 0 || !prompt} 
                        className={`w-full py-4 sm:py-5 px-4 rounded-2xl font-black text-xs sm:text-sm tracking-[0.2em] sm:tracking-[0.25em] uppercase transition-all shadow-2xl active:scale-95 flex items-center justify-center gap-3 whitespace-nowrap ${
                            isLoading || images.length === 0 || !prompt
                                ? (isDark ? 'bg-gray-800/80 text-gray-500 border border-white/5 cursor-not-allowed' : 'bg-gray-200 text-gray-400 cursor-not-allowed')
                                : (isDark 
                                    ? 'bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-600 text-white hover:from-pink-600 hover:via-purple-600 hover:to-indigo-700 shadow-lg shadow-purple-500/30 border border-white/20' 
                                    : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-600/30')
                        }`}
                    >
                        {isLoading ? <><Spinner /> {processingStatus}</> : 'START PRODUCTION'}
                    </button>
                </section>
            </div>

            <div className="md:col-span-7 lg:col-span-7 flex flex-col min-h-screen">
                <div className={`flex-grow rounded-2xl p-6 border shadow-2xl flex flex-col min-h-[500px] ${isDark ? 'bg-gray-900/30 border-white/5' : 'bg-white border-gray-200'}`}>
                    <ResultDisplay 
                        results={results} 
                        onImageClick={(u, o) => setZoomedImage({src: u, originalSrc: o})} 
                        onSaveClick={(u, n, m) => setSaveModalData({url: u, originalFileName: n, mimeType: m})} 
                        onRetry={handleSubmit} 
                        onUseResultAsSource={idx => {}} 
                        onVersionChange={handleVersionChange} 
                        onFeedback={handleFeedback}
                        onCreateVariation={handleCreateVariation}
                        variationLoadingIndex={variationLoadingIndex}
                        isDarkMode={isDark} 
                    />
                </div>
            </div>
        </main>
      </div>

      {zoomedImage && <ZoomModal src={zoomedImage.src} originalSrc={zoomedImage.originalSrc} onClose={() => setZoomedImage(null)} />}
      {saveModalData && <SaveOptionsModal data={saveModalData} onClose={() => setSaveModalData(null)} />}
      {imageToCrop && <CropModal imageToCrop={imageToCrop} onClose={() => setImageToCrop(null)} onCropSave={(f, i) => { setImages(prev => { const upd = [...prev]; upd[i] = {file: f, url: URL.createObjectURL(f), name: f.name}; return upd; }); setImageToCrop(null); }} />}
    </div>
  );
};

export default App;