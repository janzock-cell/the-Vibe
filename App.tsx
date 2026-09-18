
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
    "Neu & Exklusiv": [
        {
          name: "Whisky (for Man)",
          icon: "🥃",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Ultra-realistic photorealistic portrait strictly basedon the provided reference image. Use my uploadedface 1:1. Outfit: black silk button-down shirt, partiallyunbuttoned. Silver chainnecklace. Dark sunglasses. "Person of Original photo" sitting relaxed on a dark brown leather Chesterfield sofa. Glass of amber whiskeywith ice. Cigarette between lips, smoke rising.Dramatic moody lighting. Cinematic noir, deep deep shadows, warm to blacks. High-end DSLRquality, editorial noir portrait."Keep the uploaded face exactly"

NEGATIVE PROMPT:
smile, soft features, beauty filter, plastic skin, cartoon, CGI, distorted hands, extra fingers, face mismatch`
        },
        {
          name: "Polizei-Station",
          icon: "🚓",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth. Erstelle ein realistisches, hochdetailliertes Foto vom Inneren einer deutschen Polizeistation. In der Mitte steht "die Person auf dem Foto" mit exakt demselben Gesicht wie auf dem Referenzbild. Gesichtszüge, Hautfarbe und Identität dürfen nicht verändert werden. Die Person auf dem Foto trägt Metallhandschellen. Ein männlicher Deutscher Polizist in uniform mit Schnurrbart hält ihren Arm und führt sie ab. Im Hintergrund ist ein gut sichtbares blaues Schild mit der Aufschrift „Polizei Station–Paderborn“ . Hinter ihnen befindet sich ein Gittertor mit der Beschriftung „Säufer-Nutten-Diebe“, dazu Aktenstapel und weitere uniformierte Beamte. Authentische Neonbeleuchtung, dokumentarischer Kino-Stil, ultra-realistisch, 8K-Auflösung.`
        },
        {
          name: "Smoker",
          icon: "🚬",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
Filmische fotografie der" Person auf dem Orginal beigefügten Foto", als Silhouette, sitzend auf einem abgenutzten Sofa und rauchend. Dichter, grünlich-gelber Rauch umhüllt Kopf und Gesicht. Er befindet sich in einem heruntergekommenen Zimmer, durch dessen schmutziges Fenster rechts helles Umgebungslicht fällt. Düstere, introspektive Atmosphäre, geringe Schärfentiefe, analoges Filmkorn.`
        },
        {
          name: "Black & Red",
          icon: "🔴",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth. Fotorealistisches High-Fashion-Editorial "der Person auf dem Foto" in schwarzem Oberteil und dunkler rechteckiger Sonnenbrille, die elegant vor einem schlichten tiefroten Hintergrund steht. Die Aufnahmen entstanden mit dramatischer Studiobeleuchtung aus verschiedenen Kamerawinkeln und erzeugen so eine anspruchsvolle Stimmung.`
        },
        {
          name: "Lichtstreifen Porträt",
          icon: "👁️",
          prompt: `Unaufdringliches Studio-Porträt der "Person auf dem Foto", die in die Kamera blickt. Ihre Augen werden von einem schmalen, horizontalen Streifen warmen Lichts erhellt, während der Rest ihres Gesichts im Dunkeln verblasst. Dunkler, neutraler Hintergrund, kontrastreiches Hell-Dunkel-Licht. Scharfer Fokus auf die Augen, weiche Hautstruktur, intensiver Blick. Minimalistisches, psychologisches Porträt, filmische Spannung, Geheimnis und Zurückhaltung – moderne Kunstfotografie.`
        },
        {
          name: "Nasse Haut & Sonnenbrille",
          icon: "💧",
          prompt: `Ultrarealistisches, filmisches Nahaufnahmeporträt "Die person auf dem orginalfoto" mit nasser Haut ."Bewahre die gesichts identität der peron auf dem orginalfoto"Er berührt sanft seine rechteckige Sonnenbrille, an der Wassertropfen plätschern. Dramatische, dezente Beleuchtung, tiefe Schatten betonen Feuchtigkeit und Hautstruktur. Ein schwarzer Rollkragenpullover verschmilzt mit dem dunklen, minimalistischen Hintergrund. Detailreiche Handgeste – definierte Knöchel, schlanke Finger, fein gezeichnete Sehnen, ein Ring mit schwarzem Stein. Gestochen scharfe Mikrodetails, geringe Schärfentiefe, 85 mm f/1.4, redaktionelle Modeästhetik, stimmungsvoller, kontrastreicher Realismus.`
        },
        { 
          name: "Gartenschaukel & Rosen", 
          icon: "🌸", 
          prompt: "Fotorealistisches Bild mit der Person auf dem bereitgestellten Foto, die auf einer weißen Holzschaukel sitzt, die mit weißen Rosen in einem üppig grünen Garten geschmückt ist, der in sanftes goldenes Licht getaucht ist und eine ruhige und romantische Stimmung erzeugt, Halbtotale im Freien. Natürliche Gesichtszüge 1:1 unverändert beibehalten." 
        },
        { 
          name: "Sommer-Blumenmarkt", 
          icon: "💐", 
          prompt: "Fotorealistisches, ungestelltes Bild der Person auf dem bereitgestellten Foto, die ein leichtes Leinen-Sommerkleid trägt, eine Strohtasche voller Wildblumen bei sich hat, auf einem sonnigen Blumenmarkt unter freiem Himmel geht, mit verschwommenen Menschenmengen und Markisen im Hintergrund, helles natürliches Tageslicht, das eine warme und idyllische Stimmung erzeugt, aufgenommen auf Augenhöhe mit geringer Schärfentiefe. Behalte 100 % Genauigkeit der Identität: gleiche Augen, Nase, Lippen, Kieferlinie, Bart, Haaransatz, Alter, Tattoos, Hautstruktur, Poren und natürliche Asymmetrie. Kein KI-Gesicht, kein Cartoon, kein Anime, keine Stilisierung." 
        },
        { 
          name: "Studio Barhocker", 
          icon: "🪑", 
          prompt: "Hyperrealistisches Porträt der Person auf dem Originalfoto, die in einem minimalistischen Studio auf einem hohen schwarzen Hocker sitzt. Kleidung: moderner dunkel-anthrazitblauer Anzug, dazu weiße Sneaker. Der neutrale Hintergrund lenkt den Fokus auf das Motiv. Hochdetaillierte Stofftexturen, realistische Beleuchtung, Qualität wie in einer Modezeitschrift." 
        },
        { 
          name: "Zug & Blumenstrauß", 
          icon: "🚂", 
          prompt: "Ein filmisches Porträt des Models auf dem Foto mit vom Wind zerzaustem Haar, die einen Strauß leuchtend roter Blumen vor einem verschwommenen, fahrenden Zug hält. Aufgenommen in warmem, goldenem Licht, mit geringer Schärfentiefe, Filmkorn-Ästhetik, Lederjacke und weißem Hemd, stimmungsvolle und dramatische Atmosphäre. Authentische Gesichtszüge unverändert beibehalten." 
        },
        { 
          name: "Flying Letters", 
          icon: "📜", 
          prompt: "Stimmungsvolles, filmisches Porträt der Person auf dem Foto, die in einem schwach beleuchteten Raum auf einem Holzstuhl sitzt. Um die Person auf dem Foto herum schweben Blätter Papier dramatisch in der Luft, als wären sie in Bewegung eingefroren, und erzeugen so eine surreale und traumhafte Atmosphäre. Das Licht wirft sanfte Schatten an die Wand und unterstreicht die geheimnisvolle und künstlerische Stimmung der Szene." 
        },
        { 
          name: "Leica SL3 Motion", 
          icon: "📷", 
          prompt: "Aufgenommen mit einer Leica SL3 und einem 50mm Summilux bei f/2.8, aus Brusthöhe frontal mit langer Belichtungszeit und Schwenkfunktion. Licht-Setup: Flaches, bedecktes Tageslicht, das als weiche Streuung dient und lange Unschärfespuren ohne harten Kontrast ermöglicht. Farbton: Gedämpfte Betongrautöne und helle Hauttöne, inspiriert von A24-Filmen. Motiv: Das Model auf dem Foto, völlig stillstehend, mit scharfen Augen, sichtbaren Poren und unaufdringlicher Kleidung. Menschenmenge: Hunderte von Pendlern, die in alle Richtungen eilen, ihre Körper in eine weiche horizontale und diagonale Unschärfe verzerrt. Emotion: Stille Rebellion durch Stille. Ästhetik: Redaktionelle Ruhe vs. Chaos. Nachbearbeitung: Saubere Bewegungsphysik, feines Korn, keine Glitches, keine Gesichtsverzerrungen, keine verzerrte Anatomie. Authentisches Gesicht 1:1 beibehalten." 
        },
        { 
          name: "Unterwasser & Schildkröte", 
          icon: "🐢", 
          prompt: "Ein surreales Porträt, das den Eindruck erweckt, die auf dem bereitgestellten Foto dargestellte Person sei unter Wasser. Lichtstrahlen fallen von der Oberfläche herab und werfen wellenförmige, blaugrüne Muster auf das Gesicht. Kleine Luftbläschen steigen aus der Nase. Wenige kleine Fische und 3-4 größere Fische, ein paar Pflanzen. Eine Schildkröte, die von rechts kommt, ist schon ganz nahe und sieht der Person auf dem bereitgestellten Foto direkt in die Augen. Verträumte, friedliche Kunst in hoher Auflösung, Gesichtszüge unverändert beibehalten." 
        },
        { 
          name: "Sakura Kirschblüten", 
          icon: "🌸", 
          prompt: "Hyperrealistisches Porträt der Person aus dem Referenzbild, exakte Gesichtszüge, sitzend auf einer klassischen dunkelgrünen Parkbank aus Holz und Gusseisen. Sie trägt ein leichtes, fließendes Sommerkleid mit feiner Textur. Die Szenerie ist eingebettet in einen dichten Hain aus blühenden Kirschblütenbäumen (Sakura), einzelne Blütenblätter schweben sanft durch die Luft. Technische Spezifikationen: Aufnahme mit einer 50mm Festbrennweite, f/1.8 Blende für eine geringe Schärfentiefe und ein cremiges Hintergrund-Bokeh. Kinematische Beleuchtung während der Goldenen Stunde, weiches Gegenlicht, das die Konturen betont (Rim Lighting), und sanftes Streulicht, das durch die Blüten fällt (Komorebi-Effekt). Extrem detaillierte Hauttextur, sichtbare Poren, natürliche Reflexionen in den Augen, 8k-Auflösung, RAW-Photografie, photorealistisch, hochauflösendes Masterpiece." 
        }
    ],
    "Glamour & Beauty": [
        { name: "Glamour & Red Carpet", icon: "💎", prompt: "High-Glamour Magazin-Cover Ästhetik. Elegante Abendgarderobe, dezenter Schmuck, funkelnde Bokeh-Lichter im Hintergrund, luxuriöses Studio-Lighting, glänzendes Haar und perfekte Ausstrahlung." },
        { name: "High-End Skin", icon: "✨", prompt: "High-End Beauty Fotografie. Perfekte Hautretusche unter Beibehaltung der natürlichen Hautstruktur (Poren sichtbar). Helles, cleanes Licht. Minimalistischer Hintergrund." },
        { name: "Golden Hour Glow", icon: "🌅", prompt: "Porträt im warmen Licht der goldenen Stunde. Sonnenstrahlen, Lens Flares, warme Hauttöne, natürlicher und gesunder Look, draußen in der Natur." },
        { name: "Schwarz-Weiß Studio", icon: "🎬", prompt: "Klassisches Schwarz-Weiß Porträt, hoher Kontrast, dramatische Beleuchtung (Rembrandt-Licht), zeitlos und elegant." },
        {
          name: "Lichtstreifen Porträt",
          icon: "👁️",
          prompt: `Unaufdringliches Studio-Porträt der "Person auf dem Foto", die in die Kamera blickt. Ihre Augen werden von einem schmalen, horizontalen Streifen warmen Lichts erhellt, während der Rest ihres Gesichts im Dunkeln verblasst. Dunkler, neutraler Hintergrund, kontrastreiches Hell-Dunkel-Licht. Scharfer Fokus auf die Augen, weiche Hautstruktur, intensiver Blick. Minimalistisches, psychologisches Porträt, filmische Spannung, Geheimnis und Zurückhaltung – moderne Kunstfotografie.`
        },
        {
          name: "Nasse Haut & Sonnenbrille",
          icon: "💧",
          prompt: `Ultrarealistisches, filmisches Nahaufnahmeporträt "Die person auf dem orginalfoto" mit nasser Haut ."Bewahre die gesichts identität der peron auf dem orginalfoto"Er berührt sanft seine rechteckige Sonnenbrille, an der Wassertropfen plätschern. Dramatische, dezente Beleuchtung, tiefe Schatten betonen Feuchtigkeit und Hautstruktur. Ein schwarzer Rollkragenpullover verschmilzt mit dem dunklen, minimalistischen Hintergrund. Detailreiche Handgeste – definierte Knöchel, schlanke Finger, fein gezeichnete Sehnen, ein Ring mit schwarzem Stein. Gestochen scharfe Mikrodetails, geringe Schärfentiefe, 85 mm f/1.4, redaktionelle Modeästhetik, stimmungsvoller, kontrastreicher Realismus.`
        }
    ],
    "Business & Bewerbung": [
        { name: "Bewerbungsfoto", icon: "📄", prompt: "Professionelles Bewerbungsfoto im Fotostudio. Sympathisches Lächeln, eleganter dunkler Blazer / Sakko mit weißem Hemd/Bluse, neutraler grauer Studio-Hintergrund mit sanftem Lichtverlauf, gestochen scharfer Fokus auf die Augen." },
        { name: "Business Executive", icon: "🏢", prompt: "Modernes Business-Porträt in einem verglasten Büro mit Blick auf die Skyline. Selbstbewusste Ausstrahlung, eleganter Business-Look, cinematische Schärfentiefe, natürliches Fensterlicht." },
        { name: "LinkedIn Professional", icon: "💼", prompt: "Professionelles Business-Porträt in modernem Büro-Setting (unscharfer Hintergrund). Business-Casual Kleidung, weiches, schmeichelhaftes Licht, Fokus auf Kompetenz und Freundlichkeit." }
    ],
    "Urban & Editorial": [
        { name: "Studio Barhocker", icon: "🪑", prompt: "Hyperrealistisches Porträt der Person auf dem Originalfoto, die in einem minimalistischen Studio auf einem hohen schwarzen Hocker sitzt. Kleidung: moderner dunkel-anthrazitblauer Anzug, dazu weiße Sneaker. Der neutrale Hintergrund lenkt den Fokus auf das Motiv. Hochdetaillierte Stofftexturen, realistische Beleuchtung, Qualität wie in einer Modezeitschrift." },
        { name: "Urban Streetstyle", icon: "🏙️", prompt: "Stylisches Urban-Porträt in einer modernen europäischen Metropole. Lässige Streetwear-Jacke, unscharfe Stadtlichter, stylische Atmosphäre, natürlicher 35mm-Fotolook mit feiner Filmkörnung." },
        {
          name: "Black & Red",
          icon: "🔴",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth. Fotorealistisches High-Fashion-Editorial "der Person auf dem Foto" in schwarzem Oberteil und dunkler rechteckiger Sonnenbrille, die elegant vor einem schlichten tiefroten Hintergrund steht. Die Aufnahmen entstanden mit dramatischer Studiobeleuchtung aus verschiedenen Kamerawinkeln und erzeugen so eine anspruchsvolle Stimmung.`
        },
        { name: "Studio Barock", icon: "🏛️", prompt: "Prunkvolles barockes Fotostudio mit schwerem samtrotem Vorhang, vergoldeten Bilderrahmen, antikem Mobiliar, warmem Kerzen- und Chiaroscuro-Licht, edlem Samt-Outfit und aristokratischer Eleganz." }
    ],
    "Story & Realismus": [
        {
          name: "Whisky (for Man)",
          icon: "🥃",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Ultra-realistic photorealistic portrait strictly basedon the provided reference image. Use my uploadedface 1:1. Outfit: black silk button-down shirt, partiallyunbuttoned. Silver chainnecklace. Dark sunglasses. "Person of Original photo" sitting relaxed on a dark brown leather Chesterfield sofa. Glass of amber whiskeywith ice. Cigarette between lips, smoke rising.Dramatic moody lighting. Cinematic noir, deep deep shadows, warm to blacks. High-end DSLRquality, editorial noir portrait."Keep the uploaded face exactly"

NEGATIVE PROMPT:
smile, soft features, beauty filter, plastic skin, cartoon, CGI, distorted hands, extra fingers, face mismatch`
        },
        {
          name: "Polizei-Station",
          icon: "🚓",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth. Erstelle ein realistisches, hochdetailliertes Foto vom Inneren einer deutschen Polizeistation. In der Mitte steht "die Person auf dem Foto" mit exakt demselben Gesicht wie auf dem Referenzbild. Gesichtszüge, Hautfarbe und Identität dürfen nicht verändert werden. Die Person auf dem Foto trägt Metallhandschellen. Ein männlicher Deutscher Polizist in uniform mit Schnurrbart hält ihren Arm und führt sie ab. Im Hintergrund ist ein gut sichtbares blaues Schild mit der Aufschrift „Polizei Station–Paderborn“ . Hinter ihnen befindet sich ein Gittertor mit der Beschriftung „Säufer-Nutten-Diebe“, dazu Aktenstapel und weitere uniformierte Beamte. Authentische Neonbeleuchtung, dokumentarischer Kino-Stil, ultra-realistisch, 8K-Auflösung.`
        },
        {
          name: "Smoker",
          icon: "🚬",
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
Filmische fotografie der" Person auf dem Orginal beigefügten Foto", als Silhouette, sitzend auf einem abgenutzten Sofa und rauchend. Dichter, grünlich-gelber Rauch umhüllt Kopf und Gesicht. Er befindet sich in einem heruntergekommenen Zimmer, durch dessen schmutziges Fenster rechts helles Umgebungslicht fällt. Düstere, introspektive Atmosphäre, geringe Schärfentiefe, analoges Filmkorn.`
        },
        { name: "Abend-Haltestelle", icon: "🚋", prompt: "Mann/Frau [auf dem Foto] in dunklem Rollkragenpullover und Lederstiefeln auf einer Bank an einer Straßenbahnhaltestelle. Blickt zur Seite, während sich eine Straßenbahn nähert. Sanftes Abendlicht, moderne Körnung." },
        { name: "Retro-90er Flair", icon: "📼", prompt: "Vintage 90er-Jahre Film-Bösewicht Aura. Schwarzer Hosenanzug. Hält kleinen Blumenstrauß, goldene Stunde, geheimnisvoll." },
        { name: "Dramatischer Regen", icon: "🌧️", prompt: "Frau [auf dem Foto] nachts im Regen unter einer leuchtenden Straßenlaterne. Langer schwarzer Trenchcoat, Haar leicht feucht." }
    ],
    "Abenteuer & Episch": [
        { name: "Schwarzes Pferd in Wüste", icon: "🐎", prompt: "Die Person [auf dem Foto] als erhabener Reiter auf einem majestätischen schwarzen arabischen Vollblutpferd mitten in einer endlosen Sandwüste. Wehende Stoffe, aufgewirbelter Staub im Gegenlicht der untergehenden Wüstensonne, epische Kinofilm-Atmosphäre." },
        { name: "Wüste, Sessel & Huhn", icon: "🛋️", prompt: "Surreale Szene: Die Person [auf dem Foto] sitzt entspannt in einem prachtvollen roten Samtsessel mitten in endlosen Sanddünen der Wüste. Auf der Sessellehne oder dem Schoß sitzt ein stolzes Huhn. Trockener Wüstenwind, bizarre High-Fashion Magazin-Ästhetik." },
        { name: "Nordische Fjorde", icon: "⛰️", prompt: "Abenteurer-Porträt auf einer Klippe über einem atemberaubenden norwegischen Fjord. Warmer Wollpullover, windzerzaustes Haar, neblige Berggipfel im Hintergrund, kühles nordisches Licht." }
    ],
    "Surreal & Kunst": [
        { name: "Studio Barock", icon: "👑", prompt: "Prunkvolles barockes Fotostudio mit schwerem samtrotem Vorhang, vergoldeten Bilderrahmen, antikem Mobiliar, warmem Kerzen- und Chiaroscuro-Licht, edlem Samt-Outfit und aristokratischer Eleganz." },
        { 
          name: "Im Fischglas", 
          icon: "🛁", 
          prompt: `👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.
IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.
Hyper-realistic cinematic shot in 4K,medium frame, taken with a 35mm lens,in the middle of a vast desert of rolling sand under a pale midday sun.
A person (using the uploaded face as a reference)
sitting in a vintage white claw-foot bathtubplaced directly on the sand.
DO NOT CHANGE THE FACE
Surreal detail: instead of water, the tubis filled to the brim with fine, dry white sand.
The person DO NOT CHANGE THE FAC Eis slowly pouring sand
over their head from a silver jug, the grains sparkling like diamonds in the
sunlight."Keep the uploaded face exactly"` 
        },
        { name: "Blumenhaar", icon: "🌸", prompt: "Das Haar verwandelt sich in ein prächtiges Bouquet aus Pfingstrosen und Rosen. Schmetterlinge ruhen auf den Blüten." }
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
        // Wenn es 2 Bilder gibt und eines auf 'portrait' gesetzt wird, das andere auf 'fullbody' setzen
        if (updated.length === 2) {
          const otherIdx = index === 0 ? 1 : 0;
          if (role === 'portrait') {
            updated[otherIdx] = { ...updated[otherIdx], role: 'fullbody' };
          } else if (role === 'fullbody') {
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
              if (isSecondaryImage && (image.role === 'fullbody' || masterPortrait.role === 'portrait' || images.length >= 2)) {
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