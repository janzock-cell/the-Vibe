import React, { useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraSource, CameraResultType } from '@capacitor/camera';

export type ImageRole = 'portrait' | 'fullbody' | 'general';

interface ImageUploaderProps {
  onImagesSelect: (files: File[]) => void;
  images: { url: string; role?: ImageRole }[];
  onImageRemove: (index: number) => void;
  onImageClick: (url: string) => void;
  onImageCrop: (index: number) => void;
  onImageRoleChange?: (index: number, role: ImageRole) => void;
  onAutoAssignRoles?: () => void;
  onSwapRoles?: () => void;
  isDarkMode?: boolean;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ 
  onImagesSelect, 
  images, 
  onImageRemove, 
  onImageClick, 
  onImageCrop, 
  onImageRoleChange,
  onAutoAssignRoles,
  onSwapRoles,
  isDarkMode = true 
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      onImagesSelect(Array.from(files));
      event.target.value = '';
    }
  };

  const handleClick = () => fileInputRef.current?.click();

  const handleTakePhoto = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (Capacitor.isNativePlatform()) {
      try {
        const photo = await Camera.getPhoto({
          quality: 95,
          allowEditing: false,
          resultType: CameraResultType.Uri,
          source: CameraSource.Camera
        });
        if (photo.webPath) {
          const response = await fetch(photo.webPath);
          const blob = await response.blob();
          const file = new File([blob], `live_photo_${Date.now()}.${photo.format || 'jpg'}`, { type: blob.type || 'image/jpeg' });
          onImagesSelect([file]);
          return;
        }
      } catch (err: any) {
        console.warn("Native Kamera abgebrochen oder Fehler:", err);
      }
    }
    cameraInputRef.current?.click();
  };
  const containerBg = isDarkMode ? 'bg-gray-800/60 border-gray-700' : 'bg-gray-50 border-gray-300';

  const hasPortrait = images.some(img => img.role === 'portrait');
  const hasFullbody = images.some(img => img.role === 'fullbody');
  const isMultiPersonRefActive = images.length >= 2 && hasPortrait && hasFullbody;

  return (
    <div className="w-full">
      <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" multiple />
      <input type="file" ref={cameraInputRef} onChange={handleFileChange} className="hidden" accept="image/*" capture="environment" />

      {/* 1-Click Multi-Referenz Swap / Assign Buttons falls >= 2 Bilder */}
      {images.length >= 2 && (
        <div className="flex items-center justify-between gap-1.5 mb-3 p-2 rounded-xl bg-white/5 border border-white/10">
          <span className="text-[9px] font-black uppercase tracking-wider text-gray-400">Multi-Referenz:</span>
          <div className="flex items-center gap-1.5">
            {onSwapRoles && (
              <button
                type="button"
                onClick={onSwapRoles}
                title="Vertauscht Kopf/Porträt und Körper/Statur zwischen Bild 1 und Bild 2"
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all border shadow-sm ${
                  isDarkMode
                    ? 'bg-indigo-950/60 border-indigo-500/40 text-indigo-300 hover:bg-indigo-900/80'
                    : 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                }`}
              >
                <span>⇄</span>
                <span>Rollen tauschen</span>
              </button>
            )}
            {onAutoAssignRoles && (
              <button
                type="button"
                onClick={onAutoAssignRoles}
                title="Weist Bild 1 als Porträt (Kopf) und Bild 2 als Körper & Statur zu"
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all border shadow-sm ${
                  isMultiPersonRefActive
                    ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
                    : isDarkMode
                    ? 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700'
                    : 'bg-gray-100 border-gray-300 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <span>{isMultiPersonRefActive ? '✓' : '👤+🧍'}</span>
                <span>{isMultiPersonRefActive ? 'Aktiv' : 'Auto 1=Kopf, 2=Körper'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ADD MORE PHOTOS Box */}
      <div 
        onClick={handleClick} 
        className={`w-full py-5 px-4 rounded-2xl border-2 border-dashed transition-all flex flex-col items-center justify-center cursor-pointer text-center group mb-2.5 ${
          isDarkMode 
            ? 'border-white/10 bg-[#16181e] hover:border-amber-500/50 hover:bg-[#1a1d24]' 
            : 'border-gray-300 bg-gray-50 hover:bg-gray-100'
        }`}
      >
        <div className="w-11 h-11 rounded-2xl bg-white/5 flex items-center justify-center mb-1.5 border border-white/5 group-hover:scale-105 transition-all shadow-inner">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-400 group-hover:text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
        <span className="text-xs font-black uppercase tracking-wider text-amber-500 group-hover:text-amber-400">
          {images.length === 0 ? 'FOTOS HIERHER ZIEHEN' : 'ADD MORE PHOTOS'}
        </span>
        <span className="text-[8px] font-bold opacity-40 uppercase tracking-widest mt-0.5 text-gray-300">
          JPG, PNG, WEBP • DRAG & DROP
        </span>
      </div>

      {/* Schnellauswahl: Galerie vs. Live-Kamera */}
      <div className="grid grid-cols-2 gap-2 mb-2.5">
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-bold transition-all active:scale-95 shadow-sm ${
            isDarkMode
              ? 'bg-gray-900/90 border-gray-700 text-gray-200 hover:bg-gray-800 hover:border-amber-500/40'
              : 'bg-white border-gray-300 text-gray-800 hover:bg-gray-100'
          }`}
          title="Fotos aus lokaler Galerie oder Alben wählen"
        >
          <span className="text-sm">🖼️</span>
          <span>Galerie / Alben</span>
        </button>

        <button
          type="button"
          onClick={handleTakePhoto}
          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-bold transition-all active:scale-95 shadow-sm ${
            isDarkMode
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
              : 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
          }`}
          title="Kamera direkt starten für frisches Porträt"
        >
          <span className="text-sm">📸</span>
          <span>Live-Kamera</span>
        </button>
      </div>

      {/* Android-Praxis-Tipp */}
      <div className={`p-2 rounded-xl border text-[10px] leading-snug mb-4 flex items-start gap-1.5 ${
        isDarkMode 
          ? 'bg-gray-900/60 border-white/5 text-gray-400' 
          : 'bg-amber-50/60 border-amber-200 text-gray-600'
      }`}>
        <span className="text-amber-500 text-xs font-bold shrink-0">💡</span>
        <span>
          <strong>Android-Tipp:</strong> Im Auswahlfenster oben auf <em>„Sammlungen“ ➔ „Kamera“</em> tippen (oder Cloud-Medien auf <em>„Keine“</em> stellen), um sofort deine lokalen Fotos zu sehen.
        </span>
      </div>

      {/* INPUT REEL Header mit Clip-Zähler */}
      {images.length > 0 && (
        <div className="flex items-center justify-between mb-2.5 px-1">
          <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">
            INPUT REEL
          </span>
          <span className="text-[10px] font-black uppercase tracking-wider text-amber-500">
            {images.length} {images.length === 1 ? 'CLIP' : 'CLIPS'}
          </span>
        </div>
      )}

      {/* Image Cards Grid (exakt wie Vorlage mit </> ✂️ ZUSCHNEIDEN) */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3 gap-3 w-full">
          {images.map((image, index) => {
            const currentRole: ImageRole = image.role || 'general';
            return (
              <div 
                key={image.url} 
                className={`relative flex flex-col rounded-2xl overflow-hidden border shadow-xl transition-all ${
                  currentRole === 'portrait' 
                    ? 'border-indigo-500/60 bg-[#15171e]' 
                    : currentRole === 'fullbody' 
                    ? 'border-amber-500/60 bg-[#15171e]' 
                    : isDarkMode ? 'border-white/10 bg-[#15171e]' : 'border-gray-200 bg-white'
                }`}
              >
                {/* 3:4 Porträt-Bildbereich mit freier Modellsicht */}
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-black/40">
                  <img 
                    src={image.url} 
                    alt={`upload-preview-${index}`} 
                    className="w-full h-full object-cover cursor-pointer" 
                    onClick={() => onImageClick(image.url)} 
                    title="Klicken für Vollbild-Vorschau"
                  />
                  
                  {/* Optionales Rollen-Badge oben links */}
                  {currentRole !== 'general' && (
                    <div className="absolute top-2 left-2 z-10 pointer-events-none">
                      <span className={`text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shadow backdrop-blur-md border border-white/20 text-white ${
                        currentRole === 'portrait' ? 'bg-indigo-600/90' : 'bg-amber-600/90'
                      }`}>
                        {currentRole === 'portrait' ? '👤 Kopf' : '🧍 Körper'}
                      </span>
                    </div>
                  )}

                  {/* Runder Schließen-Button oben rechts (exakt wie Vorlage) */}
                  <button 
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onImageRemove(index); }} 
                    title="Entfernen"
                    className="absolute top-2 right-2 z-20 w-5 h-5 rounded-full bg-black/70 hover:bg-red-600 active:scale-90 text-white flex items-center justify-center shadow-lg border border-white/20 transition-all backdrop-blur-md text-[10px] font-bold"
                  >
                    ✕
                  </button>
                </div>

                {/* Angedockte Zuschnitt-Leiste: </> ✂️ ZUSCHNEIDEN (exakt wie Vorlage) */}
                <button
                  type="button"
                  onClick={() => onImageCrop(index)}
                  title={currentRole === 'portrait' ? "Tipp: Für maximale Identitätstreue eng auf das Gesicht zuschneiden" : "Bildausschnitt & Format für dieses Bild anpassen"}
                  className={`w-full py-2.5 px-3 flex items-center justify-between transition-all group border-t ${
                    currentRole === 'portrait'
                      ? 'bg-gradient-to-r from-purple-950/90 to-indigo-950/90 hover:from-purple-900 hover:to-indigo-900 border-purple-500/50 text-purple-200 shadow-sm'
                      : 'bg-[#1b1f29] hover:bg-[#242938] active:bg-[#15171e] text-gray-200 border-white/10'
                  }`}
                >
                  <span className="text-amber-500/80 font-mono text-[10px] font-bold">&lt;/&gt;</span>
                  <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider">
                    <span className="text-pink-500 text-xs">✂️</span>
                    <span className={currentRole === 'portrait' ? 'text-pink-300 group-hover:text-pink-100 font-extrabold' : 'text-amber-400 group-hover:text-amber-300'}>
                      {currentRole === 'portrait' ? 'NAH ZUSCHNEIDEN (KOPF)' : 'ZUSCHNEIDEN'}
                    </span>
                  </span>
                  <span className="w-2.5"></span>
                </button>

                {/* Rollen-Auswahl bei Bedarf */}
                {onImageRoleChange && (
                  <div className="flex gap-1 p-1 bg-black/40 border-t border-white/5">
                    <button
                      type="button"
                      onClick={() => onImageRoleChange(index, currentRole === 'portrait' ? 'general' : 'portrait')}
                      title={currentRole === 'portrait' ? "Rolle 'Kopf' deaktivieren (neutral)" : "KI nutzt dieses Bild zu 100% für Kopf & Gesichtszüge"}
                      className={`flex-1 py-1 rounded text-[8px] font-black uppercase tracking-tight transition-all border ${
                        currentRole === 'portrait'
                          ? 'bg-indigo-600 text-white border-indigo-400 shadow ring-1 ring-white/30'
                          : isDarkMode ? 'bg-white/5 border-transparent text-gray-400 hover:bg-white/10' : 'bg-gray-100 border-transparent text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      👤 Kopf
                    </button>
                    <button
                      type="button"
                      onClick={() => onImageRoleChange(index, currentRole === 'fullbody' ? 'general' : 'fullbody')}
                      title={currentRole === 'fullbody' ? "Rolle 'Körper' deaktivieren (neutral)" : "KI nutzt dieses Bild für Statur & Pose"}
                      className={`flex-1 py-1 rounded text-[8px] font-black uppercase tracking-tight transition-all border ${
                        currentRole === 'fullbody'
                          ? 'bg-amber-600 text-white border-amber-400 shadow ring-1 ring-white/30'
                          : isDarkMode ? 'bg-white/5 border-transparent text-gray-400 hover:bg-white/10' : 'bg-gray-100 border-transparent text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      🧍 Körper
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ImageUploader;