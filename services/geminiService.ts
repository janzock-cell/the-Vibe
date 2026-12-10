// @ts-ignore
import heic2any from "heic2any";

const optimizeImage = async (file: File | string, maxWidth = 2048, maxHeight = 2048, quality = 0.98): Promise<{ data: string; mimeType: string }> => {
  try {
    let blob: Blob;
    
    if (typeof file === 'string') {
      if (file.startsWith('data:') || file.startsWith('blob:')) {
        const response = await fetch(file);
        blob = await response.blob();
      } else {
        const response = await fetch(file, { mode: 'cors' });
        blob = await response.blob();
      }
    } else {
      blob = file;
    }

    const isHEIC = (blob instanceof File && (
      blob.type === 'image/heic' || 
      blob.type === 'image/heif' || 
      blob.name.toLowerCase().endsWith('.heic') || 
      blob.name.toLowerCase().endsWith('.heif')
    ));
    
    if (isHEIC) {
      try {
        console.log("HEIC Format erkannt. Konvertiere in JPEG...");
        const converted = await heic2any({
          blob,
          toType: "image/jpeg",
          quality: quality * 0.9
        });
        blob = Array.isArray(converted) ? converted[0] : converted;
        console.log("Konvertierung erfolgreich.");
      } catch (heicError) {
        console.error("HEIC Konvertierung fehlgeschlagen:", heicError);
      }
    }

    let imageBitmap: ImageBitmap;
    try {
      imageBitmap = await createImageBitmap(blob);
    } catch (e) {
      console.warn("createImageBitmap fehlgeschlagen, versuche Legacy-Fallback", e);
      throw e; 
    }
    
    let width = imageBitmap.width;
    let height = imageBitmap.height;
    
    if (width > maxWidth || height > maxHeight) {
      const ratio = Math.min(maxWidth / width, maxHeight / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { alpha: false });
    
    if (!ctx) throw new Error("Canvas-Context konnte nicht erstellt werden.");
    
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(imageBitmap, 0, 0, width, height);
    
    imageBitmap.close();
    
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    return { data: dataUrl.split(',')[1], mimeType: 'image/jpeg' };

  } catch (error) {
    console.error("Fehler bei der Bildverarbeitung, starte Legacy-Fallback:", error);
    
    return new Promise((resolve, reject) => {
      const img = new Image();
      let url: string;
      let isGeneratedUrl = false;

      if (typeof file === 'string') {
        url = file;
      } else {
        url = URL.createObjectURL(file);
        isGeneratedUrl = true;
      }

      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          
          if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error("Fallback Canvas Context Fail");
          
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          
          if (isGeneratedUrl) URL.revokeObjectURL(url);
          resolve({ data: dataUrl.split(',')[1], mimeType: 'image/jpeg' });
        } catch (e) {
          if (isGeneratedUrl) URL.revokeObjectURL(url);
          reject(e);
        }
      };

      img.onerror = () => {
        if (isGeneratedUrl) URL.revokeObjectURL(url);
        reject(new Error("Bild konnte nicht geladen werden. Bitte prüfe Format oder Größe. HEIC wird automatisch unterstützt."));
      };

      if (typeof file === 'string' && !file.startsWith('data:') && !file.startsWith('blob:')) {
        img.crossOrigin = "anonymous";
      }
      
      img.src = url;
    });
  }
};

const getBase64ImageFromUrl = async (imageUrl: string): Promise<{ data: string; mimeType: string }> => {
  const { data, mimeType } = await optimizeImage(imageUrl, 1536, 1536, 0.9);
  return { data, mimeType };
};

const isLocalDev = typeof window !== 'undefined' && 
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && 
  (window.location.port === '3000' || window.location.port === '5173');

const isNetlify = typeof window !== 'undefined' && window.location.hostname.includes('netlify.app');

export const API_BASE = (isLocalDev || isNetlify) ? '' : 'https://the-vibe-studio.netlify.app';

const parseJsonResponse = async (response: Response): Promise<any> => {
  const text = await response.text();
  let resJson: any;
  try {
    resJson = JSON.parse(text);
  } catch (err) {
    if (response.status === 504 || text.includes('Gateway Time-out') || text.includes('Endpoint timed out')) {
      throw new Error('Zeitüberschreitung (Netlify 26s Limit): Die Bildgenerierung hat zu lange gedauert. Bitte erneut versuchen.');
    }
    if (response.status === 502 || text.includes('Bad Gateway')) {
      throw new Error('Server-Gateway-Fehler (502): Der Server ist vorübergehend überlastet. Bitte kurz warten.');
    }
    if (response.status === 500 || text.includes('Internal Server Error') || text.includes('Anforderungs-ID') || text.includes('503')) {
      throw new Error('Google-KI-Server kurzzeitig ausgelastet (503/500). Bitte kurz warten und auf "Erneut versuchen" tippen.');
    }
    throw new Error(`Serverfehler (${response.status}): Ungültige Antwort empfangen.`);
  }

  if (!response.ok) {
    throw new Error(resJson.error || `Serverfehler (${response.status})`);
  }

  return resJson;
};

export const enhancePrompt = async (
  prompt: string,
  mode: 'creative' | 'beauty' = 'creative'
): Promise<string> => {
  const response = await fetch(`${API_BASE}/api/enhance-prompt`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      prompt,
      mode,
    }),
  });

  const resJson = await parseJsonResponse(response);
  return resJson.enhancedPrompt;
};

import { cleanPipeline } from './cleanPipelineEngine';

export type GenerationMode = 'head_lock' | 'free_pose' | 'background_only';
export type ImageModelChoice = 'banana2' | 'banana3';

export interface ReferenceImageInput {
  fileOrUrl: File | string;
  role?: 'portrait' | 'fullbody' | 'general';
}

export interface EditImageOptions {
  keepClothing: boolean;
  keepIdentity: boolean;
  bodyType?: string;
  hasTattoos?: boolean;
  generationMode?: GenerationMode;
  aspectRatio?: string;
  imageModel?: ImageModelChoice;
}

export const editImage = async (
    imageInput: File | string | ReferenceImageInput[], 
    prompt: string, 
    options: EditImageOptions
): Promise<string> => {
  let effectivePrompt = prompt;

  if (options.keepIdentity && options.generationMode !== 'background_only') {
    let createdObjectUrl: string | null = null;
    try {
      const primaryItem = Array.isArray(imageInput) 
        ? (imageInput.find(img => (typeof img === 'object' && 'role' in img && img.role === 'portrait')) || imageInput[0])
        : imageInput;
      const fileOrUrl = (typeof primaryItem === 'object' && 'fileOrUrl' in primaryItem) ? primaryItem.fileOrUrl : primaryItem;
      const url = typeof fileOrUrl === 'string'
        ? fileOrUrl
        : (createdObjectUrl = URL.createObjectURL(fileOrUrl));
      const anchor = await cleanPipeline.createMasterAnchor(url);
      const directives = cleanPipeline.buildAnchorDirectives(anchor);
      effectivePrompt = `${directives}\n\n${prompt}`;
    } catch (e) {
      console.warn("[cleanPipeline] Master Anchor Info:", e);
    } finally {
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    }
  }

  if (Array.isArray(imageInput)) {
    const processedImages = await Promise.all(
      imageInput.map(async (item) => {
        // Maximale Detailtreue (2048x2048, 0.95) für gestochen scharfe Gesichtszüge & Tattoos
        const { data, mimeType } = await optimizeImage(item.fileOrUrl, 2048, 2048, 0.95);
        return {
          image: data,
          mimeType,
          role: item.role || 'general'
        };
      })
    );

    const response = await fetch(`${API_BASE}/api/edit-image`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        imagesList: processedImages,
        prompt: effectivePrompt,
        options,
      }),
    });

    const resJson = await parseJsonResponse(response);
    return resJson.result;
  } else {
    // Maximale Detailtreue (2048x2048, 0.98) für unverfälschte Gesichts-Mikrotextur
    const { data, mimeType } = await optimizeImage(imageInput, 2048, 2048, 0.98);

    const response = await fetch(`${API_BASE}/api/edit-image`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        image: data,
        mimeType,
        prompt: effectivePrompt,
        options,
      }),
    });

    const resJson = await parseJsonResponse(response);
    return resJson.result;
  }
};

export const generateAnimatedVideo = async (
  imageInput: File | string,
  prompt: string,
  resolution: '720p' | '1080p' = '720p',
  aspectRatio: '16:9' | '9:16' = '16:9',
  motionEffect?: string,
): Promise<string> => {
  const { data, mimeType } = await getBase64ImageFromUrl(
    typeof imageInput === 'string' ? imageInput : URL.createObjectURL(imageInput)
  );

  const response = await fetch(`${API_BASE}/api/generate-video`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      image: data,
      mimeType,
      prompt,
      resolution,
      aspectRatio,
      motionEffect,
    }),
  });

  const resJson = await parseJsonResponse(response);
  return resJson.result;
};
