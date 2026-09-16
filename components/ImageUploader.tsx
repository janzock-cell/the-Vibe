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
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <h2 className={`text-base font-black uppercase tracking-wider ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>Deine Referenzbilder</h2>
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isDarkMode ? 'bg-gray-800 text-gray-400' : 'bg-gray-200 text-gray-600'}`}>{images.length}</span>
        </div>

        {/* 1-Click Multi-Referenz Swap / Assign Buttons */}
        {images.length >= 2 && (
          <div className="flex items-center gap-1.5">
            {onSwapRoles && (
              <button
                type="button"
                onClick={onSwapRoles}
                title="Vertauscht Kopf/Porträt und Körper/Tattoos zwischen Bild 1 und Bild 2"
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all border shadow-sm ${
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
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all border shadow-sm ${
                  isMultiPersonRefActive
                    ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
                    : isDarkMode
                    ? 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700'
                    : 'bg-gray-100 border-gray-300 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <span>{isMultiPersonRefActive ? '✓' : '👤+🧍'}</span>
                <span>{isMultiPersonRefActive ? 'Rollen aktiv' : 'Auto 1=Kopf, 2=Körper'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      <div className={`w-full min-h-[10rem] p-3.5 relative border-2 border-dashed rounded-xl flex items-center justify-center ${containerBg} ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
        <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" multiple />
        {images.length === 0 && (
          <div className={`w-full h-full py-8 flex items-center justify-center cursor-pointer transition-colors duration-300 rounded-xl ${isDarkMode ? 'hover:bg-gray-700/50' : 'hover:bg-gray-100'}`} onClick={handleClick}>
            <div className="text-center">
              <svg xmlns="http://www.w3.org/2000/svg" className={`mx-auto h-10 w-10 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              <p className="mt-2 text-xs font-bold">Klicken oder Fotos hierher ziehen</p>
              <p className="text-[10px] opacity-60 mt-0.5">Tipp: 1 Bild als Kopf (Porträt), 1 Bild als Körper & Tattoos</p>
            </div>
          </div>
        )}
        {images.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3 gap-3 w-full">
            {images.map((image, index) => {
              const currentRole: ImageRole = image.role || 'general';
              return (
                <div key={image.url} className={`relative flex flex-col rounded-xl overflow-hidden border p-1.5 transition-all ${
                  currentRole === 'portrait' 
                    ? 'border-indigo-500/80 bg-indigo-950/30 ring-2 ring-indigo-500/40' 
                    : currentRole === 'fullbody' 
                    ? 'border-amber-500/80 bg-amber-950/30 ring-2 ring-amber-500/40' 
                    : isDarkMode ? 'border-gray-700 bg-gray-900/40' : 'border-gray-200 bg-white'
                }`}>
                  <div className="relative aspect-square w-full rounded-lg overflow-hidden group">
                    <img 
                      src={image.url} 
                      alt={`upload-preview-${index}`} 
                      className="w-full h-full object-cover cursor-pointer" 
                      onClick={() => onImageClick(image.url)} 
                    />
                    
                    {/* Index & Role Badge */}
                    <div className="absolute top-1 left-1 flex items-center gap-1">
                      <span className="bg-black/75 text-white text-[9px] font-black px-1.5 py-0.5 rounded shadow">
                        #{index + 1}
                      </span>
                      {currentRole === 'portrait' && (
                        <span className="bg-indigo-600/90 text-white text-[8px] font-bold px-1.5 py-0.5 rounded shadow flex items-center gap-0.5">
                          👤 Kopf
                        </span>
                      )}
                      {currentRole === 'fullbody' && (
                        <span className="bg-amber-600/90 text-white text-[8px] font-bold px-1.5 py-0.5 rounded shadow flex items-center gap-0.5">
                          🧍 Körper/Tattoos
                        </span>
                      )}
                    </div>

                    <div className="absolute top-1 right-1 flex items-center gap-1">
                        <button 
                          onClick={() => onImageCrop(index)} 
                          title="Zuschneiden"
                          className="bg-black/70 hover:bg-black text-white rounded-md p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor"><path d="M18 10a1 1 0 01-2 0V2.5a.5.5 0 00-.5-.5H8a1 1 0 010-2h7.5A2.5 2.5 0 0118 2.5V10zM2 9.5A.5.5 0 012.5 9H8a1 1 0 010 2H2.5a.5.5 0 01-.5-.5V2.5A2.5 2.5 0 015 0h7.5a1 1 0 010 2H5a.5.5 0 00-.5.5V9.5z" /></svg>
                        </button>
                        <button 
                          onClick={() => onImageRemove(index)} 
                          title="Entfernen"
                          className="bg-black/70 hover:bg-red-600 text-white rounded-md p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                    </div>
                  </div>

                  {/* Role Selector Buttons */}
                  {onImageRoleChange && (
                    <div className="flex gap-1 mt-1.5">
                      <button
                        type="button"
                        onClick={() => onImageRoleChange(index, 'portrait')}
                        title="KI nutzt dieses Bild zu 100% für Kopf & Gesichtszüge"
                        className={`flex-1 py-1 rounded text-[8px] font-black uppercase tracking-tight transition-all ${
                          currentRole === 'portrait'
                            ? 'bg-indigo-600 text-white shadow'
                            : isDarkMode ? 'bg-white/5 text-gray-400 hover:bg-white/10' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        👤 Kopf
                      </button>
                      <button
                        type="button"
                        onClick={() => onImageRoleChange(index, 'fullbody')}
                        title="KI nutzt dieses Bild für Statur & Tattoos"
                        className={`flex-1 py-1 rounded text-[8px] font-black uppercase tracking-tight transition-all ${
                          currentRole === 'fullbody'
                            ? 'bg-amber-600 text-white shadow'
                            : isDarkMode ? 'bg-white/5 text-gray-400 hover:bg-white/10' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        🧍 Körper & Tattoos
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            <button onClick={handleClick} className={`aspect-square min-h-[90px] flex flex-col items-center justify-center border-2 border-dashed rounded-xl transition-colors ${isDarkMode ? 'border-gray-700 hover:bg-gray-700/40 text-gray-500' : 'border-gray-300 hover:bg-gray-100 text-gray-400'}`}>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
              <span className="text-[9px] font-bold uppercase tracking-wider">+ Bild</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ImageUploader;