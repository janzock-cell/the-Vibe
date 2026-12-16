
import React from 'react';
import type { BatchResult, GeminiResult, GenerationVersion } from '../types';
import BeforeAfterSlider from './BeforeAfterSlider';
import VideoPlayer from './VideoPlayer'; // Import der neuen VideoPlayer-Komponente

interface ResultDisplayProps {
  results: BatchResult[];
  onImageClick: (url: string, originalUrl?: string) => void;
  onUseResultAsSource: (index: number) => void;
  onSaveClick: (url: string, originalFileName: string, mimeType: string) => void; // mimeType hinzugefügt
  onRetry: (index: number) => void;
  onVersionChange: (index: number, direction: 'prev' | 'next') => void;
  onFeedback: (index: number, versionIndex: number, feedback: 'up' | 'down') => void;
  onCreateVariation?: (index: number) => void;
  variationLoadingIndex?: number | null;
  imageFilter?: string;
  isDarkMode?: boolean;
}

const ResultItem: React.FC<{ 
    item: BatchResult, index: number, onImageClick: (url: string, originalUrl?: string) => void,
    onUseResultAsSource: (index: number) => void, onSaveClick: (url: string, originalFileName: string, mimeType: string) => void; // mimeType hinzugefügt
    onRetry: (index: number) => void; onVersionChange: (index: number, direction: 'prev' | 'next') => void;
    onFeedback: (index: number, versionIndex: number, feedback: 'up' | 'down') => void;
    onCreateVariation?: (index: number) => void;
    isGeneratingVariation?: boolean;
    imageFilter?: string;
    isDarkMode?: boolean;
}> = ({ item, index, onImageClick, onUseResultAsSource, onSaveClick, onRetry, onVersionChange, onFeedback, onCreateVariation, isGeneratingVariation = false, imageFilter, isDarkMode = true }) => {
    const { originalUrl, originalFileName, versions, currentVersionIndex } = item;
    const currentVersion = currentVersionIndex >= 0 ? versions[currentVersionIndex] : null;
    const containerClass = isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200';
    
    // Bestimme den MIME-Typ für die Speichern-Funktion
    const resultMimeType = currentVersion?.result?.type === 'image' ? 'image/jpeg' : (currentVersion?.result?.type === 'video' ? 'video/mp4' : 'application/octet-stream');

    return (
        <div className={`${containerClass} rounded-xl overflow-hidden border shadow-lg relative`}>
            {/* Header / Actions */}
            <div className={`p-3 border-b flex flex-wrap gap-2 justify-between items-center ${isDarkMode ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
                <div className="flex flex-col gap-0.5 max-w-[40%]">
                    <span className={`text-[10px] font-black uppercase tracking-widest ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>Ergebnis {index + 1}</span>
                    <span className={`text-xs font-bold truncate ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>{originalFileName}</span>
                </div>
                
                <div className="flex flex-wrap gap-2 items-center">
                     {/* History Nav */}
                     {versions.length > 1 && (
                        <div className={`flex rounded-lg overflow-hidden border ${isDarkMode ? 'bg-black/40 border-white/10' : 'bg-white border-gray-300'}`}>
                            <button 
                                onClick={() => onVersionChange(index, 'prev')} 
                                disabled={currentVersionIndex <= 0}
                                className="p-1.5 hover:bg-white/5 disabled:opacity-20 transition-all"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" /></svg>
                            </button>
                            <span className="px-2 flex items-center text-[10px] font-mono font-bold">{currentVersionIndex + 1}/{versions.length}</span>
                            <button 
                                onClick={() => onVersionChange(index, 'next')} 
                                disabled={currentVersionIndex >= versions.length - 1}
                                className="p-1.5 hover:bg-white/5 disabled:opacity-20 transition-all"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" /></svg>
                            </button>
                        </div>
                     )}

                     {currentVersion?.result && ( // Feedback-Buttons für alle Resultate (Bild/Video)
                        <div className="flex items-center gap-1.5 ml-1 border-l border-white/10 pl-2">
                            <button 
                                onClick={() => onFeedback(index, currentVersionIndex, 'up')}
                                title="Gefällt mir"
                                className={`p-1.5 rounded-lg transition-all ${currentVersion.feedback === 'up' ? 'bg-green-500/20 text-green-400 border border-green-500/50' : 'text-gray-500 hover:text-green-400 hover:bg-green-500/10'}`}
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z" /></svg>
                            </button>
                            <button 
                                onClick={() => onFeedback(index, currentVersionIndex, 'down')}
                                title="Gefällt mir nicht"
                                className={`p-1.5 rounded-lg transition-all ${currentVersion.feedback === 'down' ? 'bg-red-500/20 text-red-400 border border-red-500/50' : 'text-gray-500 hover:text-red-400 hover:bg-red-500/10'}`}
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M18 9.5a1.5 1.5 0 11-3 0v-6a1.5 1.5 0 013 0v6zM14 9.667v-5.43a2 2 0 00-1.106-1.79l-.05-.025A4 4 0 0011.057 2H5.64a2 2 0 00-1.962 1.608l-1.2 6A2 2 0 004.44 12H8v4a2 2 0 002 2 1 1 0 001-1v-.667a4 4 0 01.8-2.4l1.4-1.866a4 4 0 00.8-2.4z" /></svg>
                            </button>
                        </div>
                     )}

                     {/* Variante erstellen Button (direkt neben den Feedback Buttons) */}
                     {currentVersion?.result && currentVersion.result.type === 'image' && onCreateVariation && (
                        <button 
                            onClick={() => onCreateVariation(index)} 
                            disabled={isGeneratingVariation}
                            title="Erstellt eine neue Variante basierend auf diesem Bild mit leicht abgewandelten Parametern"
                            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[10px] font-black uppercase tracking-wider transition-all shadow-sm active:scale-95 disabled:opacity-50 ${
                                isDarkMode 
                                    ? 'bg-purple-600/20 border-purple-500/40 text-purple-300 hover:bg-purple-600/30 hover:border-purple-400' 
                                    : 'bg-purple-50 border-purple-200 text-purple-700 hover:bg-purple-100'
                            }`}
                        >
                            {isGeneratingVariation ? (
                                <>
                                    <svg className="animate-spin h-3.5 w-3.5 text-purple-400" viewBox="0 0 24 24" fill="none">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                                    </svg>
                                    <span>Variiere...</span>
                                </>
                            ) : (
                                <>
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                    </svg>
                                    <span>Variante erstellen</span>
                                </>
                            )}
                        </button>
                     )}

                     {currentVersion?.result && ( // Speichern-Button für Bild und Video
                        <>
                            {currentVersion.result.type === 'image' && (
                                <button onClick={() => onImageClick(currentVersion.result?.content as string, originalUrl)} className={`p-1.5 rounded-lg border hover:scale-110 transition-all ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-gray-100 border-gray-300'}`}>
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" /></svg>
                                </button>
                            )}
                            <button onClick={() => onSaveClick(currentVersion.result?.content as string, originalFileName, resultMimeType)} className="bg-green-600 hover:bg-green-500 text-white text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all shadow-md">
                                {currentVersion.result.type === 'video' && (
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
                                )}
                                Speichern
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Content Area */}
            <div className={`relative w-full aspect-[4/3] ${isDarkMode ? 'bg-black/40' : 'bg-gray-200'}`}>
                {currentVersion?.error ? (
                     <div className={`absolute inset-0 flex items-center justify-center p-6 text-center backdrop-blur-md z-10 ${isDarkMode ? 'bg-black/60' : 'bg-white/60'}`}>
                        <div className="flex flex-col items-center gap-4 max-w-sm">
                            <div className="bg-red-600/20 p-3 rounded-full border border-red-600/50">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                            </div>
                            <p className={`${isDarkMode ? 'text-gray-100' : 'text-gray-800'} text-sm font-bold`}>{currentVersion.error}</p>
                            <button onClick={() => onRetry(index)} className="px-6 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-lg active:scale-95">Erneut versuchen</button>
                        </div>
                     </div>
                ) : currentVersion?.result?.type === 'image' ? (
                     <BeforeAfterSlider originalUrl={originalUrl} generatedUrl={currentVersion.result.content} onImageClick={(url) => onImageClick(url, originalUrl)} imageFilter={imageFilter} className="w-full h-full" />
                ) : currentVersion?.result?.type === 'video' ? (
                    <div className="relative w-full h-full">
                        <VideoPlayer src={currentVersion.result.content} />
                        <div className={`absolute top-2 left-2 px-2 py-1 rounded-full text-[8px] font-black uppercase tracking-wider ${isDarkMode ? 'bg-white/10 text-white/70' : 'bg-black/20 text-black/70'}`}>VIDEO</div>
                    </div>
                ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-500 z-10">
                        <div className="relative">
                            <svg className="animate-spin h-10 w-10 mb-4 text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-[0.3em] animate-pulse">Processing {index + 1}</span>
                         <img src={originalUrl} className="absolute inset-0 w-full h-full object-contain opacity-20 grayscale pointer-events-none" alt="loading preview" />
                    </div>
                )}
            </div>
        </div>
    );
};

const ResultDisplay: React.FC<ResultDisplayProps> = ({ results, onImageClick, onUseResultAsSource, onSaveClick, onRetry, onVersionChange, onFeedback, onCreateVariation, variationLoadingIndex, imageFilter, isDarkMode = true }) => {
  return (
    <div className="w-full h-full flex flex-col min-h-[500px]">
      <div className="flex justify-between items-center mb-6">
        <h2 className={`text-xl font-black uppercase tracking-widest ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>Produktions-Ergebnisse</h2>
        <span className={`text-[10px] font-black px-3 py-1 rounded-full ${isDarkMode ? 'text-gray-500 bg-gray-800' : 'text-gray-600 bg-gray-200'}`}>{results.length} Elemente</span>
      </div>
      <div className={`w-full flex-grow border border-dashed rounded-xl p-4 overflow-y-auto custom-scrollbar ${isDarkMode ? 'bg-gray-800/20 border-gray-700' : 'bg-gray-100/50 border-gray-300'}`}>
        {results.length === 0 && (
          <div className="w-full h-full flex items-center justify-center text-center text-gray-500">
            <div className="max-w-xs space-y-4">
              <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center ${isDarkMode ? 'bg-gray-800' : 'bg-gray-200'}`}>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              </div>
              <h3 className="text-lg font-bold">Warten auf Bilder</h3>
              <p className="text-sm opacity-60">Lade deine Fotos hoch und drücke auf "Start Production".</p>
            </div>
          </div>
        )}
        {results.length > 0 && (
            <div className="grid grid-cols-1 gap-8">
                {results.map((item, index) => (
                  <ResultItem 
                    key={`${item.originalUrl}-${index}`} 
                    item={item} 
                    index={index} 
                    onImageClick={onImageClick} 
                    onUseResultAsSource={onUseResultAsSource} 
                    onSaveClick={onSaveClick} 
                    onRetry={onRetry} 
                    onVersionChange={onVersionChange} 
                    onFeedback={onFeedback} 
                    onCreateVariation={onCreateVariation}
                    isGeneratingVariation={variationLoadingIndex === index}
                    imageFilter={imageFilter}
                    isDarkMode={isDarkMode} 
                  />
                ))}
            </div>
        )}
      </div>
    </div>
  );
};
export default ResultDisplay;