
import React, { useState, useEffect } from 'react';
import ImageUploader, { ImageRole } from './components/ImageUploader';
import ResultDisplay from './components/ResultDisplay';
import Spinner from './components/Spinner';
import ZoomModal from './components/ZoomModal';
import SaveOptionsModal from './components/SaveOptionsModal';
import CropModal from './components/CropModal';
import AdjustmentPanel, { Adjustments } from './components/AdjustmentPanel';
import MakeupPanel, { MakeupState } from './components/MakeupPanel';
import SceneConfigurationPanel, { FRAMING_OPTIONS, BODY_TYPE_PRESETS } from './components/SceneConfigurationPanel';
import OnboardingTour from './components/OnboardingTour';
import { editImage, generateAnimatedVideo, enhancePrompt } from './services/geminiService';
import type { ReferenceImageInput, GenerationMode, ImageModelChoice } from './services/geminiService';
import type { BatchResult, GenerationVersion, SceneFraming } from './types';

const STUDIO_PRESETS: Record<string, { name: string, prompt: string, icon: string }[]> = {
    "Neu & Viral 2026": [
        {
          name: "Orient-Teppich Mercedes",
          icon: "🚗",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Ultra-realistic cinematic fashion editorial photo recreating the exact composition and atmosphere of a luxury fashion campaign, using the attached face photo as the exact identity of the stylish person. The person leans out of the driver side window of a vintage Mercedes car that is completely covered in rich, traditional patterned oriental carpet fabric, including the roof, door panels, and interior. Relaxed, confident posture with one arm resting on the car door while the other arm extends directly toward the camera holding a small white flower, creating a strong three-dimensional foreground perspective. Calm, confident expression looking directly toward the camera with fully visible, clear eyes. Outfit: black oversized blazer, creating a minimalist modern fashion aesthetic, slightly wet textured hair giving a cinematic moody look. The carpet-covered car is parked in an open desert landscape with rolling sand dunes and distant hills under a cloudy, dramatic sky. The carpet texture is clearly visible across the entire car body and interior seats. Shallow depth of field with the flower in the foreground slightly closer to the lens. Cinematic editorial lighting with soft natural daylight and subtle shadows, high dynamic range, porträtgetreue Perspektive, ultra photorealistic, extremely detailed textures on carpet fabric, skin, clothing and metal surfaces. 8K ultra-detailed realism.
NEGATIVE PROMPT: distorted face, different clothing, different car design, missing carpet texture, extra accessories, cartoon style, illustration, low realism, blur, noise, artifacts, incorrect anatomy, extra limbs, deformed hands, unrealistic lighting`
        },
        {
          name: "Auto voller Blumen (Lofi)",
          icon: "💐",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Die Person auf dem Originalfoto mit ihrer originalen Haarfarbe und Frisur, entspannt sitzend im Inneren eines Vintage-Autos, das über und über mit bunten frischen Blumen und grünen Ranken gefüllt ist. Natürliche, ungestellte Pose im Stil von Rinko Kawauchi, verträumte analoge Lofi-Fotografie auf Fujifilm XT4, weiches Tageslicht, reiche Blumendetails im Vorder- und Hintergrund.
NEGATIVE PROMPT: smile, modern plain car, plastic flowers, cartoon, CGI, distorted anatomy, blurry face, face mismatch`
        },

        {
          name: "Wüsten-Badewanne & Sandregen",
          icon: "🛁",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Hyper-realistic cinematic shot in 8K, medium frame, in the middle of a vast desert of rolling sand under a pale midday sun. The person from the reference photo (identity strictly preserved 1:1) is sitting relaxed inside a vintage white claw-foot bathtub placed directly on the sand dunes, eyes fully visible and open looking toward the camera. Surreal detail: instead of water, the bathtub is filled to the brim with fine, dry desert sand. The person is slowly pouring sand over their head from an antique silver jug, the grains cascading and sparkling like diamonds in the bright desert sunlight. Tactile desert sand texture, dry heat atmosphere, editorial fine-art surrealism.
NEGATIVE PROMPT: water, bathroom, indoor, smile, deformed limbs, blurry face, low quality, AI artifacts`
        },
        {
          name: "Salzwüste Türrahmen & Wolke",
          icon: "🚪",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Surrealistische, filmische Kunstfotografie im ultrarealistischen Stil. Die Person aus dem Referenzbild mit ruhigem, nachdenklichem Ausdruck sitzt frontal auf einem abgenutzten, roten Vintage-Sessel. Dieser steht inmitten einer weiten, weißen Salzwüste, die an eine karge, wüstenartige Landschaft erinnert. Sie trägt eine hellbraune, verwitterte Jacke, beigefarbene Hosen und dunkle Lederschuhe. In der rechten Hand hält sie eine kleine Tasse, die lässig auf der Armlehne ruht. Vor ihr steht ein hoher, freistehender, zerbrochener Beton-Türrahmen in verblasstem Hellblau ohne Tür. Exakt zentriert durch den offenen Türrahmen schwebt eine einzelne, dichte, weiße Wolke tief über einem fernen, dunklen Berggipfel. Links neben dem Sessel steht ein alter Röhrenfernseher mit rötlich-braunem Gehäuse, Drehknöpfen und Teleskopantenne. Weiches, leicht diffuses Tageslicht ohne harte Schatten. Entsättigte Farbpalette mit blassen Blautönen, staubigem Weiß und sanften Grautönen. Ultrascharfe Texturen, porträtgetreue Proportionen, symbolische Komposition.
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
High-fashion fine-art editorial portrait of the person from the photo keeping their natural skin tone, original hair color, and exact hairstyle. Swarms of delicate, three-dimensional translucent white butterflies rest gracefully around the neck, shoulders, and chest, blending into an elegant white sculptural couture garment, with several butterflies taking flight in mid-air. Minimalist light grey studio background, ultra-soft diffused studio lighting, razor-sharp focus on natural skin pores, eyelashes, and fragile butterfly wings, shot on 85mm f/2.0.
NEGATIVE PROMPT: colorful butterflies, insect infestation, gross, horror, smile, cartoon, CGI, blurry`
        },
        {
          name: "Noir Western: Zigarre & Pferd",
          icon: "🚬",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
A timeless cinematic black-and-white portrait of the person from the uploaded photo seated in a deep, distressed dark leather armchair out in a rugged open field. Wearing a tailored dark suit jacket over a relaxed buttoned shirt and wide-leg trousers. Calm, upright posture with open eyes looking directly into the camera, holding leather reins casually in one hand. A powerful black horse stands intimately behind the armchair, gently resting its head near the person's shoulder. High-contrast monochromatic lighting, deep velvet blacks, soft highlights, subtle film grain, editorial noir western mood, 85mm f/1.8.
NEGATIVE PROMPT: color, smile, plastic skin, distorted horse anatomy, extra fingers, cartoon, CGI`
        }
    ],
    "Editorial & High Fashion": [
        {
          name: "Whisky Lounge Chesterfield",
          icon: "🥃",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Ultra-realistic photorealistic portrait strictly based on the provided reference image. Use uploaded face 1:1. Outfit: black silk button-down shirt, partially unbuttoned. Silver chain necklace. The person is sitting relaxed on a dark brown leather Chesterfield sofa in an upscale private lounge with clear, open eyes looking directly into the camera. Glass of amber whiskey with clear ice cubes in hand. Dramatic moody lighting, cinematic noir, deep shadows, warm amber to velvet blacks. High-end DSLR quality, editorial noir magazine cover portrait.
NEGATIVE PROMPT: smile, soft features, beauty filter, plastic skin, cartoon, CGI, distorted hands, extra fingers, face mismatch`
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
Ultra-realistic dark avant-garde horror couture fashion editorial featuring the person from the reference photo. She wears a lavish, distressed Victorian wedding gown made of antique ivory lace, silk and embroidered tulle, adorned with delicate crystal beading. Fine, artistic arterial crimson blood splatters stain the bodice and neckline in a high-fashion aesthetic. A sheer, torn lace veil frames her face, with loose strands of hair clinging to her cheekbones. Moody chiaroscuro studio lighting, natural skin tone and original hair preserved, intense piercing gaze directly into the camera. Shot on 85mm f/1.4 with shallow depth of field, dark decaying cathedral background fading into soft shadow. Cinematic, poetic, haunting luxury editorial portrait.
NEGATIVE PROMPT: cheap halloween costume, zombie, gore, smile, cartoon, CGI, deformed face`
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
        },
        {
          name: "Stilvolles Dark Editorial",
          icon: "🎃",
          prompt: `Bearbeite das hochgeladene Porträt zu einem stilvollen Halloween-Editorial. Lass das Gesicht erkennbar. Füge ein raffiniertes dunkles Gothic Outfit, kerzenbeleuchtete Schatten, gedämpfte Herbstfarben, leichten atmosphärischen Dunst und ein dezentes gotisches Requisit hinzu. Vermeide Gore und Kostümladen-Styling. Fotorealistisch, Cinematisch, Ganzkörper.`
        },
        {
          name: "High-Fashion Studio",
          icon: "🖤",
          prompt: `Bearbeite das hochgeladene Porträt zu einem High-Fashion-Studiobild. Halte Gesicht und Körper erkennbar. Füge ein strukturiertes schwarz monochromes Outfit, markante geometrische Schatten, einen gedeckten Hintergrund, scharfes Editorial-Framing sowie realistische Stoff- und Hauttextur hinzu. Ganzkörper, Cinematisch, Fotorealistisch.`
        },
        {
          name: "High-Fashion Studioporträt",
          icon: "📸",
          prompt: `Bearbeite das hochgeladene Porträt zu einem High-Fashion-Studiobild. Halte Gesicht und Körper erkennbar. Füge ein strukturiertes monochromes Outfit, markante geometrische Schatten, einen gedeckten Hintergrund, scharfes Editorial-Framing sowie realistische Stoff- und Hauttextur hinzu.`
        },
        {
          name: "Stylisch Dachterrasse",
          icon: "🥂",
          prompt: `Style das hochgeladene Foto als elegante Neujahrs-Dachterrassen-Fotografie um. Erhalte Gesicht und Pose. Füge ein strukturiertes schwarz monochromes Outfit, entfernte goldene Feuerwerke, weiches Stadt-Bokeh, realistisches Nachtlicht und eine festliche Stimmung ohne visuelle Unruhe hinzu. Cinematisch.`
        },
        {
          name: "Blut der Braut",
          icon: "👰",
          prompt: `Ein ultrarealistisches, düsteres Avantgarde-Horror-Couture-Modeeditorial mit der Person aus dem Referenzfoto. Das Gesicht nicht berühren. Die Person trägt ein opulentes, abgenutztes viktorianisches Brautkleid aus antiker elfenbeinfarbener Spitze, Seide und besticktem Tüll, verziert mit zarten Kristallperlen. Feine, kunstvoll arrangierte Spritzer von arteriellem, karmesinrotem Blut zieren das Mieder und den Ausschnitt – ganz im Stil einer High-Fashion-Ästhetik. Ein zarter, zerfetzter Spitzenschleier umrahmt das Haar, aus dem einige einzelne Strähnen herausfallen. Stimmungsvolle Chiaroscuro-Studiobeleuchtung; natürliche Hauttöne und die ursprüngliche Haarstruktur bleiben erhalten. Aufgenommen mit einem 50-mm-Objektiv (Blende f/1.4) und geringer Schärfentiefe, vor der Kulisse einer düsteren, verfallenden Kathedrale, die in sanfte Schatten übergeht. Ein filmisches, poetisches und eindringliches Luxus-Editorial-Porträt. Dramatische Ganzkörperaufnahme: Die gesamte Person ist von Kopf bis Fuß zu sehen, einschließlich der Schuhe und des Kontakts zum Boden.`
        },
        {
          name: "Monochromes Fine Art",
          icon: "🎞️",
          prompt: `Verwandle das hochgeladene Foto in ein silberreiches monochromes Galerieporträt. Bewahre Alter und Gesichtscharakter des Motivs. Nutze skulpturales Oberlicht, einen matten anthrazitfarbenen Hintergrund, Mittelformat-Details, sanftes Highlight-Roll-off und zurückhaltendes Korn.`
        },
        {
          name: "Rose Portrait",
          icon: "🌸",
          prompt: `Die Frau aus dem Originalfoto sitzt mit exakt identischen Gesichtszügen und unverändertem Ausdruck in einem locker fallenden Pastellanzug auf einem Tisch in ihrem luxuriösen Büro. Dahinter dominiert ein großformatiges, ausdrucksstark gemaltes Porträt derselben Person in dynamischen Pinselstrichen aus Rosa, Pfirsich und Beige bei sanftem Tageslicht.`
        },
        {
          name: "Geburtstag",
          icon: "🎂",
          prompt: `Bei einer luxuriösen, gemütlichen Geburtstagsparty am Abend sitzt die Person aus dem Originalfoto mittig und entspannt auf dem Sofa. Die Vogelperspektive von oben zeigt den Partyraum samt Couchtisch, während die Person mit ihren originalgetreuen Gesichtszügen, unverändertem Hautton und gleichbleibendem Ausdruck zur Kamera hinaufblickt.`
        },
        {
          name: "Studio-Shooting-Kleid",
          icon: "👗",
          prompt: `Ganzkörper-Studioaufnahme der Person aus dem Foto mit exakt beibehaltener Gesichtsidentität und Mimik, sitzend im Dreiviertelwinkel auf einem mattschwarzen Würfel mit überkreuzten Knöcheln. Sie trägt ein figurbetontes, dunkelgrünes, schulterfreies Rippstrickkleid mit Beinschlitz, passende grüne Pumps und edles Make-up vor einem anthrazitfarbenen Studiohintergrund in weichem, modellierendem Licht. Fotorealistisch.`
        },
        {
          name: "Yellow Portrait",
          icon: "💛",
          prompt: `High-fashion studio close-up portrait from the chest up of the person from the reference photo against a smooth, vibrant egg-yellow to golden-orange studio backdrop. Facial structure, skin tone, original hair color and hairstyle preserved with maximum fidelity, hair gently flowing as if caught in a subtle studio breeze. Wearing a dark black blouse or blazer with a soft V-neckline and a thin gold or silver pendant necklace, plus large modern sunglasses with bright yellow frames and light yellow-orange tinted lenses (eyes and dramatic black eyeliner clearly visible behind the lenses, no glare reflections). Confident frontal gaze with defined eyebrows and matte brick-red to terracotta lipstick. Soft overhead beauty-dish studio lighting creating clean pop-art contrast and natural skin glow.`
        },
        {
          name: "Rotes-Kleid-High-Fashion",
          icon: "💃",
          prompt: `Die Person auf dem Foto steht mit originaler Gesichtsidentität und Mimik auf einer sonnigen Felsklippe am tiefblauen Meer. Sie trägt ein trägerloses, scharlachrotes Satinkleid mit hohem Seitenschlitz und einer außergewöhnlich langen Schleppe, die vom starken Wind erfasst in großen schwungvollen Wellen und Falten dramatisch nach links durch das Bild weht, während beide Arme sanft über dem Kopf gekreuzt sind. Ihr Haar weht im natürlichen Sonnenlicht vor dem Horizont.`
        },
        {
          name: "Hosenanzug Weiß",
          icon: "🤍",
          prompt: `Eine selbstbewusste Frau in einem schwarzen Hosenanzug sitzt elegant auf einem luxuriösen weißen Stuhl, der ihre anmutige Figur zur Geltung bringt; ihre rechte Hand ruht sanft unter dem Kinn. Ihre originalen Gesichtszüge kommen durch hochwertige, filmische Beleuchtung besonders gut zur Geltung. Vor einem rein weißen Hintergrund mit dezentem Kunstwerk steht neben dem Stuhl ein moderner weißer Beistelltisch mit einer schwarzen Kaffeetasse und einer stilvollen Lampe. Fotorealistisch.`
        },
        {
          name: "Studio-Sexy-Dark",
          icon: "🔥",
          prompt: `Filmreifes Porträt: Die Frau auf dem Originalfoto trägt ein gewagtes, figurbetontes Outfit – ein tief ausgeschnittenes Lederkorsett oder einen Rock mit hohem Schlitz, kombiniert mit auffälligen High Heels und schimmernden Akzenten auf der Haut. Die Szene ist in ein dramatisches, strukturiertes dunkelgraues Studio-Lichtsetting eingebettet, mit warmem Gegenlicht und weichen Schatten. Ihre Pose wirkt kraftvoll und selbstbewusst: eine Hüfte leicht angewinkelt, der Blick intensiv direkt in die Kamera gerichtet. Detailreiche Studio-Ästhetik mit weichem Bokeh und filmischen Kontrasten. Fotorealistisch, dramatisch.`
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
A cinematic black-and-white portrait of the person from the uploaded photo seated confidently on a rugged metal chair in an open rural field. Wearing an open black shirt, tailored black trousers, and worn leather boots. Natural upright head posture, clear open eyes looking directly at the camera with calm authority and fearless composure. Loosely gripping horse reins in one hand while a powerful black horse stands behind them with its head resting close to their shoulder. In the distant background, an old wooden barn is consumed by roaring flames with thick smoke, glowing sparks, and embers drifting through the air. High-contrast lighting, deep shadows, 4K ultra-detail.
NEGATIVE PROMPT: color, smile, plastic skin, distorted horse anatomy, extra fingers, cartoon, CGI`
        },
        {
          name: "Monochromer Reiter Hocker",
          icon: "🐎",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Cinematic black-and-white editorial photograph of the person from the photo sitting low on a minimalist metal stool, legs spread forward in a grounded, relaxed pose on rough uneven outdoor terrain. One hand loosely resting near the knees holding thin leather reins. Natural, relaxed posture, clear open eyes looking directly toward the camera with calm, introspective expression. Wearing dark oversized layered clothing, wide-leg trousers, and leather boots. A strong black horse stands closely behind the seated figure, aligned protectively. Open landscape, bright overcast overexposed sky creating striking negative space. Medium-format monochrome film look, subtle grain, avant-garde luxury photography.
NEGATIVE PROMPT: color, smile, plastic skin, distorted limbs, blurry face, cartoon, illustration`
        },
        {
          name: "Schwarzer Hengst im Schnee",
          icon: "❄️",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Cinematic luxury alpine editorial photograph of the person from the photo standing upright and poised in powdery white snow beside a magnificent black Friesian horse, framed from mid-thigh up so the face remains large, clear, and detailed. Wearing a heavyweight black ribbed knit sweater and dark winter trousers, holding thin leather reins casually in one hand, natural upright head posture with clear open eyes looking directly into the camera. Snow-capped alpine mountain peaks in the softly blurred background under a crisp winter sky, natural 50mm human-eye portrait lens, detailed knitwear and horse coat textures.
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
          name: "Polizei-Station Paderborn",
          icon: "🚓",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Erstelle ein realistisches, hochdetailliertes Foto vom Inneren einer deutschen Polizeistation. In der Mitte steht die Person auf dem Foto mit exakt demselben Gesicht wie auf dem Referenzbild. Die Person trägt Metallhandschellen. Ein männlicher deutscher Polizist in Uniform mit Schnurrbart hält ihren Arm und führt sie ab. Im Hintergrund ist ein gut sichtbares blaues Schild mit der Aufschrift „Polizei Station–Paderborn“. Hinter ihnen befindet sich ein Gittertor mit der Beschriftung „Säufer-Nutten-Diebe“, dazu Aktenstapel und weitere uniformierte Beamte. Authentische Neonbeleuchtung, dokumentarischer Kino-Stil, ultra-realistisch, 8K-Auflösung.
NEGATIVE PROMPT: smile, American police, cartoon, 3D render, blurred face, distorted hands`
        },
        {
          name: "Telekinetic Card Master (Männer)",
          icon: "🃏",
          prompt: `Ein junger Mann mit dunklem Haar (Gesichtszüge und Hautton bleiben exakt erhalten; markante Gesichtszüge) trägt einen schwarzen Kapuzenpullover und sitzt in einer rustikalen Holznische. Er starrt intensiv in die Kamera; eine Hand stützt sein Kinn, während die andere nach vorne ausgestreckt ist – als würde er Telekinese einsetzen. Dutzende Spielkarten schweben um ihn herum in der Luft, festgehalten in einer dynamischen Zeitlupenaufnahme mit dezenter Bewegungsunschärfe. Im Hintergrund sind vertikale Holzpaneele sowie ein gerahmtes Foto eines Mannes beim Kartenspielen zu sehen.`
        },
        {
          name: "Weihnachtsmann",
          icon: "🎅",
          prompt: `Cinematic side-profile shot of a reluctant Santa Claus running away frantically down a cobblestone street, looking back in sheer panic because he is completely exhausted by Christmas, dynamic motion blur on Santa. Chasing right behind him is a determined ordinary man carrying the heavy burlap sack full of gifts over his shoulder, desperately trying to get it back. The scene is captured from a low angle, giving an imposing scale and expansive epic landscape view of a charming old European village at dusk. Dramatic chiaroscuro lighting, warm golden hour earth tones mixed with cool winter shadows, volumetric light rays cutting through the crisp air, cozy yet chaotic atmosphere, highly detailed textures, photorealistic. Ganzkörper-Aufnahme (Full Body Shot): Die gesamte Person ist von Kopf bis Fuß vollständig im Bild sichtbar inklusive Schuhe und Bodenkontakt.`
        },
        {
          name: "Weihnachtsmarkt",
          icon: "🎄",
          prompt: `Verwandle das hochgeladene Porträt in ein Foto auf einem verschneiten Weihnachtsmarkt. Behalte das Gesicht, die Körperform, die Pose und den Ausdruck der Person bei. Füge Holzstände, Papier-Sternlaternen, einen tiefroten Schal, leichten Schneefall und warme Spiegelungen von nahegelegenen Schaufenstern hinzu. Halte den Hautton wie im Original und die Szene glaubwürdig genug für eine Feiertagskarte. Fotorealistisch, Cinematisch.`
        },
        {
          name: "Kirche Dark",
          icon: "⛪",
          prompt: `Verwandle das Bild in eine warme, authentische 50mm-Kirchen-Fotografie mit feinem Filmkorn, Licht und Schatten und Hellblautönen im späten Tageslicht. Gesicht, Mimik und Identität der abgebildeten Person bleiben dabei vollständig unverändert erhalten. Die Kleidung wirkt Gothic und die Komposition besitzt die dezente Dramatik einer Freihandaufnahme. 50mm f/1.8, Barock, Dramatisch, Cinematisch, Surreal. Ganzkörper-Aufnahme (Full Body Shot): Die gesamte Person ist von Kopf bis Fuß vollständig im Bild sichtbar inklusive Schuhe und Bodenkontakt.`
        },
        {
          name: "Dunkler Engel",
          icon: "🖤",
          prompt: `Erstelle eine hyperrealistische, vertikale filmische Aufnahme eines grübelnden gefallenen Engels in einem Zustand stiller Verzweiflung. Die Figur – die Person im Bild – kauert auf der Kante einer verwitterten hölzernen Kirchenbank im Inneren einer dunklen, verfallenen gotischen Kathedrale. Sie besitzt gewaltige, schillernde Flügel mit schwarzen Federn, die vom Regen durchnässt und schwer sind und den Körper einrahmen. Die Person im Bild trägt eine dünne, durchnässte schwarze Bluse, die eng am Körper anliegt, sowie eine nasse schwarze Hose. Regen strömt von der Gewölbedecke herab; kristallklare Tropfen perlen auf der Haut und dem Kopf der Figur. Aufgenommen mit einer Arri Alexa 65 und einem 50-mm-Objektiv, Blende f/1.4. Extrem detailreiche Texturen: Wasserläufe auf der Haut, einzelne nasse Federstrukturen und die Maserung des feuchten Holzes. Die Beleuchtung ist atmosphärisch und kontrastreich; kühles, blaues Umgebungslicht fällt durch kunstvolle, zerbrochene Buntglasfenster im Hintergrund ein. Fotorealistisch, filmisches Color Grading, düstere Atmosphäre, volumetrischer Regen, Surreal.`
        }
    ],
    "Urban & Streetstyle": [
        {
          name: "City Walk Dusk & Coffee",
          icon: "🌆",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
High-end fashion editorial street-style photograph of the person from the original photo, walking forward along a European city sidewalk at dusk. Confident mid-stride pose walking forward, face angled toward the lens with the exact direct gaze, head angle and eye contact from the reference portrait photo, one hand holding a black takeaway coffee cup, the other tucked in a trouser pocket. Wearing a relaxed grey linen shirt with visible fabric texture, rolled-up sleeves, undone top buttons, loose charcoal trousers, and clean white sneakers. Hip-level angle tilting slightly upward on a 50mm portrait prime lens. Deep evening twilight with warm ambient glow spilling from café windows, cinematic bokeh, muted charcoal and warm amber color grade.
NEGATIVE PROMPT: smile, turned head, side profile, looking away from camera, blurred face, altered identity, sunny midday, suit and tie, cartoon, CGI`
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
          name: "Stay Original",
          icon: "🧡",
          prompt: `Editorial-Studioaufnahme einer Frau, die im Schneidersitz auf einem hohen Hocker sitzt; ihre Arme ruhen entspannt. Sie trägt ein einfarbiges, oranges Outfit (Kapuzenkleid, Sneaker) vor einer strukturierten, orangefarbenen Ton-in-Ton-Studiowand. Im oberen Bereich findet sich ein Schriftzug in fetten, weißen Lettern: „STAY ORIGINAL.“ Minimalistische, moderne Streetwear-Ästhetik.`
        }
    ],
    "Surreal & Avantgarde": [
        {
          name: "Kristall-Diamanten-Pferd",
          icon: "💎",
          prompt: `Erstelle ein hyperrealistisches Bild meines Gesichts, nahtlos in Beyoncés Körper aus ihrer Renaissance-Szene mit dem silbernen Kristallpferd integriert. Sie sitzt auf einem funkelnden silbernen Kristallpferd und hält einen futuristischen silbernen Kristallbogen mit Pfeil und Bogen. Dramatische Scheinwerferbeleuchtung, glamouröser Fashion-Editorial-Stil, hohe Detailgenauigkeit, überall silberne und reflektierende Texturen. Achte darauf, dass alle Kristalle wie Swarovski-Kristalle aussehen. Platziere die Swarovski-Kristalle auf dem Pferd und dem Bogen mit Pfeil und Bogen. Hebe meinen Kopf leicht an und trage ein dezentes, aber dennoch ausdrucksstarkes Make-up mit einem hellrosa Lippenstift. Achte darauf, dass es die Szene mit den Overknee-Stiefeln, dem Rollkragenpullover und dem vollständigen Bild des Pferdes ist.`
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
Abenteurer-Porträt auf einer Klippe über einem beeindruckenden norwegischen Fjord. Warmer skandinavischer Wollpullover, originale Frisur und Haarfarbe 1:1 erhalten, neblige Berggipfel und tiefblaues Fjordwasser im sanft unscharfen Hintergrund, klares nordisches Tageslicht, aufgenommen mit verzerrungsfreier 50mm-Normalbrennweite auf Augenhöhe, aufrechte Kopfhaltung und direkter frontaler Blick in die Kamera.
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
    ],
    "Frisur & Kontrollierte Edits": [
        {
          name: "Outfit-Ersatz: Kamelmantel",
          icon: "🧥",
          prompt: `Bearbeite das hochgeladene Foto und lass Person, Gesicht, Pose, Körperproportionen und Hintergrund unverändert. Ersetze nur das Outfit durch einen taillierten kamelfarbenen Mantel, ein weißes Hemd, dunkle Hosen und minimale Accessoires. Passe es an das ursprüngliche Licht und die Stoffschatten an.`
        },
        {
          name: "Outfit-Ersatz: Schwarzer Ledermantel",
          icon: "🖤",
          prompt: `Bearbeite das hochgeladene Originalfoto und lass Person, Gesicht, Pose, Körperproportionen und Hintergrund unverändert. Ersetze nur das Outfit durch einen taillierten schwarzen Ledermantel, ein weißes Hemd, dunkle Hosen und minimale Accessoires. Passe es an das ursprüngliche Licht und die Stoffschatten an.`
        },
        {
          name: "Sauberer Hintergrundtausch",
          icon: "🖼️",
          prompt: `Bearbeite das hochgeladene Foto und lass das Motiv exakt wie fotografiert. Ersetze nur den Hintergrund durch eine warme minimalistische Studiowand, einen weichen Bodenschatten und diffuses Tageslicht. Passe die neue Lichtrichtung an das ursprüngliche Motiv an.`
        },
        {
          name: "Frisur: Schulterlang (Originalfarbe)",
          icon: "💇",
          prompt: `Die Person auf dem Foto behält ihre originale Gesichtsidentität, Mimik, ihr Alter und den Hintergrund exakt bei. Ändere das Haar zu einer schulterlangen, lebendig strukturierten Frisur in der bestehenden Haarfarbe. Beachte dabei den ursprünglichen Haaransatz, die Strähnenrichtung und die natürliche Dichte für ein absolut fotorealistisches Porträt.`
        },
        {
          name: "Frisur: Kinnlanger Bob (Originalfarbe)",
          icon: "💇‍♀️",
          prompt: `Verwende das hochgeladene Porträt als Referenz und lass Gesicht, Ausdruck, Alter und Hintergrund unverändert. Zeige eine kinnlange, strukturierte Bob-Frisur in der vorhandenen Haarfarbe des Motivs. Beachte den ursprünglichen Haaransatz, die Strähnenrichtung und die natürliche Dichte.`
        },
        {
          name: "Frisur: Lang, Glatt & Blond",
          icon: "👱‍♀️",
          prompt: `Verwende das hochgeladene Porträt als Referenz und lass Gesicht, Ausdruck, Alter und Hintergrund unverändert. Zeige eine lange, glatte Frisur in blonder Haarfarbe. Beachte den ursprünglichen Haaransatz, die Strähnenrichtung und die natürliche Dichte.`
        },
        {
          name: "Frisur: Goldener Schnitt (Auto)",
          icon: "✨",
          prompt: `Analysiere dieses Foto bezüglich Gesichtsform und Typ. Generiere ein fotorealistisches Porträt mit Cinematic Lighting der abgebildeten Person, aber mit der Frisur, die nach ästhetischen Standards (Goldener Schnitt) am besten zu dieser Gesichtsform passt. Hoher Identitätserhalt des Gesichts, Fokus auf Haare und Gesamtwirkung.`
        },
        {
          name: "Frisur: Frauen (Goldener Schnitt)",
          icon: "👩",
          prompt: `Analysiere dieses Foto bezüglich Gesichtsform und Typ. Generiere ein fotorealistisches Porträt mit Cinematic Lighting der abgebildeten Person nach ästhetischen Standards (Goldener Schnitt) mit hohem Identitätserhalt des Gesichts und folgender neuer Frisur: Italian Bob.`
        },
        {
          name: "Frisur: Männer (Goldener Schnitt)",
          icon: "👨",
          prompt: `Analysiere dieses Foto bezüglich Gesichtsform und Typ. Generiere ein fotorealistisches Porträt mit Cinematic Lighting der abgebildeten Person nach ästhetischen Standards (Goldener Schnitt) mit hohem Identitätserhalt des Gesichts und folgender neuer Frisur: Textured Crop.`
        }
    ]
};

const sanitizeVisiblePresetPrompt = (raw: string): string =>
  raw
    .replace(/👄\s*MOUTH_LOCK:[^\n]*\n?/gi, '')
    .replace(/IDENTITY_SHIELD:[^\n]*\n?/gi, '')
    .replace(/\n?NEGATIVE PROMPT:[^\n]*/gi, '')
    .replace(/\s*--(?:ar|v|q|stylize|style)\s+\S+/gi, '')
    .replace(/\bultra-wide\s+24mm\b/gi, '50mm')
    .replace(/\b(?:24|28|35)mm\b/gi, '50mm')
    .replace(/\bwide-angle\b/gi, '50mm natural perspective')
    .replace(/\bweite\s+schärfentiefe\b/gi, 'harmonische 50mm-Tiefenschärfe')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

Object.values(STUDIO_PRESETS).forEach((items) => {
  items.forEach((item) => {
    item.prompt = sanitizeVisiblePresetPrompt(item.prompt);
  });
});

const MOTION_EFFECTS: Record<string, { name: string, prompt: string, icon: string, aspectRatio?: '16:9' | '9:16' }> = {
    "zoomIn": { name: "Sanftes Zoom (16:9)", icon: "🔍", prompt: "Die Kamera zoomt sanft in das Bild hinein.", aspectRatio: '16:9' },
    "panUp": { name: "Kamerafahrt nach oben (9:16)", icon: "⬆️", prompt: "Die Kamera fährt sanft nach oben und enthüllt die Umgebung.", aspectRatio: '9:16' },
    "rotate": { name: "Dramatische Rotation (16:9)", icon: "🌀", prompt: "Eine langsame, dramatische Rotation um das Hauptmotiv herum.", aspectRatio: '16:9' },
    "cinematicPush": { name: "Kino-Schub (16:9)", icon: "➡️", prompt: "Ein langsamer kinoreifer Schub nach vorne, wie eine Kamerabewegung.", aspectRatio: '16:9' },
};

const DEFAULT_ADJUSTMENTS: Adjustments = { brightness: 0, contrast: 0, saturation: 0 };
const DEFAULT_MAKEUP: MakeupState = { lashes: '', eyeliner: '', lipstick: '', eyeshadow: '', blush: '', skin: '' };

const HAIR_STYLE_TAGS = [
  { group: 'Frauen', items: ['Pony', 'Italian Bob', 'Kitty Cut', 'Birkin Bangs', 'Kurzhaarfrisur', 'Long Layers', 'Blunt Bob', 'Pixie Cut', 'Glatze'] },
  { group: 'Männer', items: ['Soft Mullet', 'Mod Cut', 'Textured Crop', 'Buzz Cut', 'Side Part', 'Crew Cut', 'Quiff', 'Glatze'] },
];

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
  const [showTour, setShowTour] = useState<boolean>(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('Alle');
  const [images, setImages] = useState<{file: File | null; url: string; name: string; role?: 'portrait' | 'fullbody' | 'general'}[]>([]);
  const [prompt, setPrompt] = useState<string>('');

  useEffect(() => {
    try {
      const tourSeen = localStorage.getItem('the_vibe_tour_seen');
      if (!tourSeen) {
        setShowTour(true);
      }
    } catch (e) {
      // Fallback falls localStorage gesperrt ist
    }
  }, []);
  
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

  const [keepClothing, setKeepClothing] = useState<boolean>(false);
  const [faceSecurity, setFaceSecurity] = useState<boolean>(true);
  const [generationMode, setGenerationMode] = useState<GenerationMode>('head_lock');
  const [imageModel, setImageModel] = useState<ImageModelChoice>('banana2');
  const [multiImageMode, setMultiImageMode] = useState<'multi_ref' | 'individual'>('multi_ref');
  const [sceneFraming, setSceneFraming] = useState<SceneFraming | null>(null);
  const [selectedBodyType, setSelectedBodyType] = useState<string>('original');
  const [customBodyType, setCustomBodyType] = useState<string>('');
  const [hasTattoos, setHasTattoos] = useState<boolean>(false);

  const getEffectiveAspectRatio = (): string | undefined => {
    if (generationMode === 'background_only') return undefined;
    if (sceneFraming === 'ganzkoerper') return '9:16';
    return '3:4';
  };

  const getEffectiveBodyTypeInstruction = (): string | undefined => {
    if (selectedBodyType === 'custom') {
      return customBodyType.trim() ? customBodyType.trim() : undefined;
    }
    const preset = BODY_TYPE_PRESETS.find(b => b.id === selectedBodyType);
    return preset && preset.instruction ? preset.instruction : undefined;
  };
  
  const [motionEffect, setMotionEffect] = useState<keyof typeof MOTION_EFFECTS | null>(null);
  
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
  const [imageToCrop, setImageToCrop] = useState<{ url: string; index: number; fileName: string; role?: 'portrait' | 'fullbody' | 'general' } | null>(null);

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

  const handleSelectHairStyleTag = (styleName: string) => {
    setMotionEffect(null);
    setPrompt(prev => {
      const current = prev.trim();
      if (!current) {
        return `Verwende das hochgeladene Porträt als Referenz und lass Gesicht, Ausdruck, Alter und Hintergrund unverändert. Ändere die Frisur zu: ${styleName}. Beachte den ursprünglichen Haaransatz und die natürliche Dichte.`;
      }
      if (/folgender neuer Frisur:\s*[^.\n]+/i.test(current)) {
        return current.replace(/folgender neuer Frisur:\s*[^.\n]+/i, `folgender neuer Frisur: ${styleName}`);
      }
      if (/Frisur\s*=\s*[^.\n]+/i.test(current)) {
        return current.replace(/Frisur\s*=\s*[^.\n]+/i, `Frisur: ${styleName}`);
      }
      if (/Neue Frisur:\s*[^.\n]+/i.test(current)) {
        return current.replace(/Neue Frisur:\s*[^.\n]+/i, `Neue Frisur: ${styleName}`);
      }
      return `${current.replace(/[.,]\s*$/, '')}. Neue Frisur: ${styleName}.`;
    });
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
        setMultiImageMode('multi_ref');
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

    const effectiveKeepClothing = generationMode === 'background_only' ? true : keepClothing;
    const effectiveKeepIdentity = generationMode === 'background_only' ? true : faceSecurity;
    const effectiveBodyType = generationMode === 'background_only' ? undefined : getEffectiveBodyTypeInstruction();
    const effectiveAspectRatio = getEffectiveAspectRatio();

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
        }
      ];
      setResults(resultsList);

      const makeupDetails = Object.values(makeup).filter(Boolean).join(', ');

      let baseFinalPrompt = prompt.trim();
      if (makeupDetails) baseFinalPrompt += `. Kosmetik-Details: ${makeupDetails}`;
      if (sceneFraming) {
        const activeOpt = FRAMING_OPTIONS.find(o => o.id === sceneFraming);
        if (activeOpt && !baseFinalPrompt.includes(activeOpt.keywords)) {
          baseFinalPrompt += `. ${activeOpt.keywords}`;
        }
      }

      // Genau 1 Bild: Kombinierte Multi-Referenz (Kopf aus Porträt + Körper/Statur aus Referenz 2)
      setProcessingStatus(`Generiere Fusion: Kopf (${portraitImg.name}) + Körper/Statur (${bodyImg.name})...`);
      try {
        const content1 = await editImage(multiRefs, baseFinalPrompt, {
          keepClothing: effectiveKeepClothing,
          keepIdentity: effectiveKeepIdentity,
          bodyType: effectiveBodyType,
          hasTattoos,
          generationMode,
          aspectRatio: effectiveAspectRatio,
          imageModel,
        });
        resultsList[0].versions = [{ result: { type: 'image', content: content1 }, error: null, timestamp: Date.now(), feedback: null }];
        resultsList[0].currentVersionIndex = 0;
        setResults([...resultsList]);
      } catch (e1: any) {
        console.error("Fehler bei Fusion", e1);
        resultsList[0].versions = [{ result: null, error: e1.message || 'Fehler bei Fusion', timestamp: Date.now(), feedback: null }];
        resultsList[0].currentVersionIndex = 0;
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

              let finalPrompt = prompt.trim();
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

              const content = await editImage(inputPayload, finalPrompt, {
                keepClothing: effectiveKeepClothing,
                keepIdentity: effectiveKeepIdentity,
                bodyType: effectiveBodyType,
                hasTattoos,
                generationMode,
                aspectRatio: effectiveAspectRatio,
                imageModel,
              });
              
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

      // Wenn Originalfotos vorhanden sind, IMMER die echten Originale als Anker gegen Identitätsverlust nutzen
      const inputToUse = images.length >= 2
        ? images.map((img, idx) => ({
            fileOrUrl: img.file || img.url,
            role: idx === 0 ? 'portrait' as const : (idx === 1 ? 'fullbody' as const : (img.role || 'general' as const))
          }))
        : (images.length === 1 ? (images[0].file || images[0].url) : baseImage);

      const newContent = await editImage(inputToUse, variationPrompt, {
        keepClothing: generationMode === 'background_only' ? true : keepClothing,
        keepIdentity: generationMode === 'background_only' ? true : faceSecurity,
        bodyType: generationMode === 'background_only' ? undefined : getEffectiveBodyTypeInstruction(),
        hasTattoos,
        generationMode,
        aspectRatio: getEffectiveAspectRatio(),
        imageModel,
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
  const liveImageFilter = (adjustments.brightness !== 0 || adjustments.contrast !== 0 || adjustments.saturation !== 0)
    ? `brightness(${100 + adjustments.brightness}%) contrast(${100 + adjustments.contrast}%) saturate(${100 + adjustments.saturation}%)`
    : undefined;
  const categories = ['Alle', ...Object.keys(STUDIO_PRESETS)];
  const activePresets = selectedCategory === 'Alle' 
    ? STUDIO_PRESETS 
    : { [selectedCategory]: STUDIO_PRESETS[selectedCategory] || [] };

  return (
    <div className={`min-h-screen transition-colors duration-300 font-sans ${isDark ? 'bg-black text-white' : 'bg-gray-50 text-gray-900'}`}>
      <div className="container mx-auto max-w-[1200px] xl:max-w-[1720px] p-3 sm:p-6 pb-24 relative z-10">
        
        {/* Header Actions: Anleitung/Tour & Theme Toggle */}
        <div className="flex items-center justify-end gap-2 mb-2">
            <button
                type="button"
                onClick={() => setShowTour(true)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold transition-all active:scale-95 shadow-md ${
                    isDark 
                        ? 'border-amber-500/30 bg-gray-900/90 text-amber-300 hover:bg-gray-800' 
                        : 'border-amber-300 bg-white text-amber-700 hover:bg-amber-50'
                }`}
                title="Interaktive App-Tour & Anleitung öffnen"
            >
                <span className="text-sm">🎓</span>
                <span className="hidden sm:inline">Tour & Anleitung</span>
            </button>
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
            <div className="md:col-span-5 xl:col-span-7 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-6 flex flex-col gap-6">
                <section className={`p-6 rounded-2xl border shadow-xl ${isDark ? 'bg-gray-900/50 border-white/5' : 'bg-white border-gray-200'}`}>
                    <ImageUploader 
                        onImagesSelect={handleImagesSelect} 
                        images={images} 
                        onImageRemove={handleImageRemove} 
                        onImageClick={url => setZoomedImage({src: url})} 
                        onImageCrop={idx => setImageToCrop({url: images[idx].url, index: idx, fileName: images[idx].name, role: images[idx].role})} 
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
                            Verarbeitungs-Modus für {images.length} Bilder:
                          </label>
                          <span className="text-[9px] font-bold text-indigo-400">
                            {images.find(i => i.role === 'portrait')?.name ? `👤 Kopf: ${images.find(i => i.role === 'portrait')?.name}` : ''}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                              <span>FUSION (1 BILD)</span>
                            </div>
                            <div className="text-[8px] opacity-80 leading-tight mt-1">
                              Kopf aus Porträt + Körper/Statur aus Bild 2 (1 Generierung)
                            </div>
                          </button>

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
                              <span>BATCH</span>
                            </div>
                            <div className="text-[8px] opacity-80 leading-tight mt-1">
                              Jedes Bild separat und unabhängig bearbeiten
                            </div>
                          </button>
                        </div>
                      </div>
                    )}

                    {error && <p className="mt-4 text-xs font-bold text-red-500 bg-red-500/10 p-3 rounded-lg border border-red-500/20">{error}</p>}
                </section>

                <section className={`p-6 rounded-2xl border shadow-xl space-y-6 ${isDark ? 'bg-gray-900/50 border-white/5' : 'bg-white border-gray-200'}`}>
                    {/* 3-Button Arbeits-Modus Auswahl (Kopf-Lock / Freie Pose / Nur Hintergrund) */}
                    <div className="flex flex-col gap-2.5">
                      <label className="text-[10px] font-black uppercase tracking-widest opacity-60">
                        Arbeits-Modus (Identität &amp; Szene)
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setGenerationMode('head_lock');
                            setFaceSecurity(true);
                          }}
                          className={`p-3 rounded-xl text-left border transition-all active:scale-95 ${
                            generationMode === 'head_lock'
                              ? 'bg-gradient-to-r from-blue-600/30 to-indigo-600/30 border-indigo-400 text-white shadow-lg ring-2 ring-indigo-500/40'
                              : (isDark ? 'bg-black/30 border-white/10 text-gray-400 hover:bg-black/50 hover:text-gray-200' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100')
                          }`}
                        >
                          <div className="text-[10px] font-black uppercase tracking-wide flex items-center gap-1.5">
                            <span>🔒</span>
                            <span>KOPF-LOCK</span>
                          </div>
                          <div className="text-[8.5px] opacity-80 leading-tight mt-1">
                            Kopfhaltung &amp; Blick fixiert • Höchste Ähnlichkeit
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setGenerationMode('free_pose')}
                          className={`p-3 rounded-xl text-left border transition-all active:scale-95 ${
                            generationMode === 'free_pose'
                              ? 'bg-gradient-to-r from-purple-600/30 to-pink-600/30 border-pink-400 text-white shadow-lg ring-2 ring-pink-500/40'
                              : (isDark ? 'bg-black/30 border-white/10 text-gray-400 hover:bg-black/50 hover:text-gray-200' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100')
                          }`}
                        >
                          <div className="text-[10px] font-black uppercase tracking-wide flex items-center gap-1.5">
                            <span>🎬</span>
                            <span>FREIE POSE &amp; SZENE</span>
                          </div>
                          <div className="text-[8.5px] opacity-80 leading-tight mt-1">
                            Neue Posen, Drehung &amp; Ganzkörper erlauben
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setGenerationMode('background_only');
                            setFaceSecurity(true);
                            setKeepClothing(true);
                          }}
                          className={`p-3 rounded-xl text-left border transition-all active:scale-95 ${
                            generationMode === 'background_only'
                              ? 'bg-gradient-to-r from-emerald-600/30 to-teal-600/30 border-emerald-400 text-white shadow-lg ring-2 ring-emerald-500/40'
                              : (isDark ? 'bg-black/30 border-white/10 text-gray-400 hover:bg-black/50 hover:text-gray-200' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100')
                          }`}
                        >
                          <div className="text-[10px] font-black uppercase tracking-wide flex items-center gap-1.5">
                            <span>🖼️</span>
                            <span>NUR HINTERGRUND</span>
                          </div>
                          <div className="text-[8.5px] opacity-80 leading-tight mt-1">
                            Person, Kopf, Pose &amp; Kleidung unverändert
                          </div>
                        </button>
                      </div>

                      {generationMode === 'background_only' && (
                        <div className={`p-2.5 rounded-xl border text-[10px] leading-snug ${
                          isDark ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200' : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        }`}>
                          Original-Person, Kopf &amp; Outfit bleiben erhalten – wähle oder beschreibe nur die neue Umgebung.
                        </div>
                      )}
                    </div>

                    {/* Prominente Outfit-Wahl (Szene-Outfit vs. Original-Kleidung) */}
                    {generationMode !== 'background_only' && (
                      <div className="flex flex-col gap-2">
                        <label className="text-[10px] font-black uppercase tracking-widest opacity-60">
                          Kleidung &amp; Styling
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setKeepClothing(false)}
                            className={`p-3 rounded-xl text-left border transition-all active:scale-95 ${
                              !keepClothing
                                ? 'bg-gradient-to-r from-pink-600/25 to-purple-600/25 border-pink-400 text-white shadow-md ring-2 ring-pink-500/40'
                                : (isDark ? 'bg-black/30 border-white/10 text-gray-400 hover:bg-black/50 hover:text-gray-200' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100')
                            }`}
                          >
                            <div className="text-[10px] font-black uppercase tracking-wide flex items-center gap-1.5">
                              <span>✨</span>
                              <span>SZENE-OUTFIT NUTZEN</span>
                            </div>
                            <div className="text-[8.5px] opacity-80 leading-tight mt-1">
                              Kleidung passend zum gewählten Style / Prompt
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => setKeepClothing(true)}
                            className={`p-3 rounded-xl text-left border transition-all active:scale-95 ${
                              keepClothing
                                ? 'bg-gradient-to-r from-emerald-600/25 to-green-600/25 border-emerald-400 text-white shadow-md ring-2 ring-emerald-500/40'
                                : (isDark ? 'bg-black/30 border-white/10 text-gray-400 hover:bg-black/50 hover:text-gray-200' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100')
                            }`}
                          >
                            <div className="text-[10px] font-black uppercase tracking-wide flex items-center gap-1.5">
                              <span>👗</span>
                              <span>ORIGINAL-KLEIDUNG</span>
                            </div>
                            <div className="text-[8.5px] opacity-80 leading-tight mt-1">
                              Behält dein echtes Outfit vom Foto an
                            </div>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Szenen-Konfigurations-Panel (Nahaufnahme, Halbtotale, Ganzkörper + Statur/Maße + Tattoo-Schutz) */}
                    <SceneConfigurationPanel 
                      selectedFraming={sceneFraming}
                      onSelectFraming={handleSelectFraming}
                      selectedBodyType={selectedBodyType}
                      onSelectBodyType={setSelectedBodyType}
                      customBodyType={customBodyType}
                      onChangeCustomBodyType={setCustomBodyType}
                      hasTattoos={hasTattoos}
                      onToggleHasTattoos={setHasTattoos}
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
                        </div>
                    </div>

                    <div className="flex flex-col gap-2.5">
                        <label className="text-[10px] font-black uppercase tracking-widest opacity-50">KI-Modell (2K)</label>
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() => setImageModel('banana2')}
                                className={`p-3 rounded-xl text-left border transition-all active:scale-95 ${
                                    imageModel === 'banana2'
                                        ? 'bg-gradient-to-r from-indigo-600/25 to-blue-600/25 border-indigo-400 text-white shadow-md ring-2 ring-indigo-500/40'
                                        : (isDark ? 'bg-black/30 border-white/10 text-gray-400 hover:bg-black/50 hover:text-gray-200' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100')
                                }`}
                            >
                                <div className="text-[10px] font-black uppercase tracking-wide">🍌 Banana 2 (Standard)</div>
                                <div className="text-[8.5px] opacity-80 leading-tight mt-1">
                                    schnell, glatteres Haut-Rendering
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => setImageModel('banana3')}
                                className={`p-3 rounded-xl text-left border transition-all active:scale-95 ${
                                    imageModel === 'banana3'
                                        ? 'bg-gradient-to-r from-pink-600/25 to-purple-600/25 border-pink-400 text-white shadow-md ring-2 ring-pink-500/40'
                                        : (isDark ? 'bg-black/30 border-white/10 text-gray-400 hover:bg-black/50 hover:text-gray-200' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100')
                                }`}
                            >
                                <div className="text-[10px] font-black uppercase tracking-wide">🍌 Banana 3 (Minimal)</div>
                                <div className="text-[8.5px] opacity-80 leading-tight mt-1">
                                    minimal Thinking, natürlichere Hautübergänge
                                </div>
                            </button>
                        </div>
                    </div>
                </section>
              </div>

                {/* Preset Selection Area */}
                <section className={`xl:col-span-6 p-6 rounded-2xl border shadow-xl space-y-6 ${isDark ? 'bg-gray-900/50 border-white/5' : 'bg-white border-gray-200'}`}>
                    <div className="flex flex-col gap-3">
                         <div className="flex items-center justify-between">
                            <label className={`text-[10px] font-black uppercase tracking-widest opacity-50`}>Style wählen</label>
                            <span className="text-[9px] font-bold opacity-40 uppercase tracking-wider">{Object.values(STUDIO_PRESETS).flat().length} Presets</span>
                         </div>

                          {/* Kategorie-Filterleiste */}
                          <div className="flex gap-1.5 overflow-x-auto xl:flex-wrap xl:overflow-x-visible pb-2.5 pt-0.5 custom-scrollbar touch-pan-x">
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

                        {/* Klickbare Frisur-Tags im Frisur-/Edit-Bereich */}
                        {(selectedCategory === 'Frisur & Kontrollierte Edits' || /frisur|haar|bob|glatze|mullet/i.test(prompt)) && (
                            <div className="flex flex-col gap-1.5 pt-1">
                                <span className={`text-[9px] font-bold uppercase tracking-wider ${isDark ? 'text-pink-300' : 'text-pink-600'}`}>
                                    💇 Frisur-Auswahl (Klicken zum Setzen)
                                </span>
                                <div className="flex flex-col gap-1">
                                    {HAIR_STYLE_TAGS.map(group => (
                                        <div key={group.group} className="flex flex-wrap items-center gap-1">
                                            <span className="text-[8.5px] font-black uppercase opacity-50 mr-1">{group.group}:</span>
                                            {group.items.map(styleName => {
                                                const isActive = prompt.toLowerCase().includes(styleName.toLowerCase());
                                                return (
                                                    <button
                                                        key={`${group.group}-${styleName}`}
                                                        type="button"
                                                        onClick={() => handleSelectHairStyleTag(styleName)}
                                                        className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold transition-all border ${
                                                            isActive
                                                                ? 'bg-pink-600 text-white border-pink-400 shadow-sm'
                                                                : (isDark ? 'bg-black/40 border-white/10 text-gray-300 hover:bg-gray-800' : 'bg-gray-100 border-gray-300 text-gray-700 hover:bg-gray-200')
                                                        }`}
                                                    >
                                                        {styleName}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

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
                        <p className="mt-1.5 text-[10px] leading-normal opacity-40 font-medium select-none">
                            💡 <span className="font-semibold">Tipp:</span> Kurze, klare Sätze zum Motiv genügen. Vermeide Keyword-Listen und überflüssige Kameradaten – sie verschlechtern die Ähnlichkeit.
                        </p>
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
                        className={`w-full py-4 sm:py-5 px-4 rounded-2xl font-black text-xs sm:text-sm tracking-[0.2em] sm:tracking-[0.25em] uppercase transition-all shadow-2xl active:scale-95 flex items-center justify-center gap-3 ${
                            isLoading || images.length === 0 || !prompt
                                ? (isDark ? 'bg-gray-800/80 text-gray-500 border border-white/5 cursor-not-allowed' : 'bg-gray-200 text-gray-400 cursor-not-allowed')
                                : (isDark 
                                    ? 'bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-600 text-white hover:from-pink-600 hover:via-purple-600 hover:to-indigo-700 shadow-lg shadow-purple-500/30 border border-white/20' 
                                    : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-600/30')
                        }`}
                    >
                        {isLoading ? <><Spinner /> <span>PRODUKTION LÄUFT...</span></> : 'START PRODUCTION'}
                    </button>

                    {isLoading && processingStatus && (
                        <div className="mt-3 px-3 py-2 rounded-xl bg-purple-950/40 border border-purple-500/30 text-center animate-pulse">
                            <p className="text-[11px] font-medium text-purple-200 truncate leading-tight">
                                {processingStatus}
                            </p>
                        </div>
                    )}
                </section>
            </div>

            <div className="md:col-span-7 xl:col-span-5 flex flex-col xl:sticky xl:top-6">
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
                        imageFilter={liveImageFilter}
                        isDarkMode={isDark} 
                    />
                </div>
            </div>
        </main>
      </div>

      {zoomedImage && <ZoomModal src={zoomedImage.src} originalSrc={zoomedImage.originalSrc} imageFilter={liveImageFilter} onClose={() => setZoomedImage(null)} />}
      {saveModalData && <SaveOptionsModal data={saveModalData} imageFilter={liveImageFilter} onClose={() => setSaveModalData(null)} />}
      {imageToCrop && <CropModal imageToCrop={imageToCrop} onClose={() => setImageToCrop(null)} onCropSave={(f, i) => { setImages(prev => { const upd = [...prev]; const existingRole = prev[i]?.role; if (prev[i]?.url) URL.revokeObjectURL(prev[i].url); upd[i] = {file: f, url: URL.createObjectURL(f), name: f.name, role: existingRole}; return upd; }); setImageToCrop(null); }} />}
      <OnboardingTour isOpen={showTour} onClose={() => setShowTour(false)} isDarkMode={isDark} />
    </div>
  );
};

export default App;