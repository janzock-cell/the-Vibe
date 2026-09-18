import React, { useRef } from 'react';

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
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      onImagesSelect(Array.from(files));
      event.target.value = '';
    }
  };
  const handleClick = () => fileInputRef.current?.click();
  const containerBg = isDarkMode ? 'bg-gray-800/60 border-gray-700' : 'bg-gray-50 border-gray-300';

  const hasPortrait = images.some(img => img.role === 'portrait');
  const hasFullbody = images.some(img => img.role === 'fullbody');
  const isMultiPersonRefActive = images.length >= 2 && hasPortrait && hasFullbody;

  return (
    <div className="w-full">
      <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" multiple />

      {/* 1-Click Multi-Referenz Swap / Assign Buttons falls >= 2 Bilder */}
      {images.length >= 2 && (
        <div className="flex items-center justify-between gap-1.5 mb-3 p-2 rounded-xl bg-white/5 border border-white/10">
          <span className="text-[9px] font-black uppercase tracking-wider text-gray-400">Multi-Referenz:</span>
          <div className="flex items-center gap-1.5">
            {onSwapRoles && (
              <button
                type="button"
                onClick={onSwapRoles}
                title="Vertauscht Kopf/Porträt und Körper/Tattoos zwischen Bild 1 und Bild 2"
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
                title="Weist Bild 1 als Porträt (Kopf) und Bild 2 als Körper & Tattoos zu"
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

      {/* ADD MORE PHOTOS Box (genau wie in der Vorlage) */}
      <div 
        onClick={handleClick} 
        className={`w-full py-6 px-4 rounded-2xl border-2 border-dashed transition-all flex flex-col items-center justify-center cursor-pointer text-center group mb-4 ${
          isDarkMode 
            ? 'border-white/10 bg-[#16181e] hover:border-amber-500/50 hover:bg-[#1a1d24]' 
            : 'border-gray-300 bg-gray-50 hover:bg-gray-100'
        }`}
      >
        <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center mb-2 border border-white/5 group-hover:scale-105 transition-all shadow-inner">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-400 group-hover:text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
        <span className="text-xs font-black uppercase tracking-wider text-amber-500 group-hover:text-amber-400">
          {images.length === 0 ? 'FOTOS HIERHER ZIEHEN' : 'ADD MORE PHOTOS'}
        </span>
        <span className="text-[8px] font-bold opacity-40 uppercase tracking-widest mt-0.5 text-gray-300">
          JPG, PNG, WEBP • DRAG & DROP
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
                  title="Bildausschnitt & Format für dieses Bild anpassen"
                  className="w-full py-2.5 px-3 bg-[#1b1f29] hover:bg-[#242938] active:bg-[#15171e] text-gray-200 border-t border-white/10 flex items-center justify-between transition-all group"
                >
                  <span className="text-amber-500/80 font-mono text-[10px] font-bold">&lt;/&gt;</span>
                  <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-400 group-hover:text-amber-300">
                    <span className="text-pink-500 text-xs">✂️</span>
                    <span>ZUSCHNEIDEN</span>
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
                      title={currentRole === 'fullbody' ? "Rolle 'Körper' deaktivieren (neutral)" : "KI nutzt dieses Bild für Statur & Tattoos"}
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