import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Upload, Download, X, Image as ImageIcon, Play, Loader2, Plus, ArrowUpRight } from 'lucide-react';
import { WatermarkConfig, WatermarkPosition, WatermarkType, WatermarkStyle, ProcessedImage } from './types';
import ControlPanel from './components/ControlPanel';
import FloatingPreview from './components/FloatingPreview';
import { applyWatermarkToImage } from './utils/watermarkUtils';
import JSZip from 'jszip';
import * as FileSaver from 'file-saver';

const INITIAL_CONFIG: WatermarkConfig = {
  style: WatermarkStyle.OVERLAY,
  type: WatermarkType.TEXT,
  text: '© PhotoMark Studio',
  fontSize: 4,
  fontFamily: '"Montserrat", sans-serif',
  color: '#ffffff',
  isBold: false,
  isItalic: false,
  imageSrc: null,
  imageScale: 20,
  opacity: 0.9,
  position: WatermarkPosition.BOTTOM_CENTER,
  padding: 5,
  rotation: 0,
  
  // New Frame Defaults
  frameColor: '#ffffff',
  framePadding: 8,
  frameRadius: 0,
  isGlass: false,
  glassBlur: 20,
  glassOpacity: 0.2
};

const App: React.FC = () => {
  const [images, setImages] = useState<ProcessedImage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [config, setConfig] = useState<WatermarkConfig>(INITIAL_CONFIG);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Scroll tracking for floating preview
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const [isPreviewInView, setIsPreviewInView] = useState(true);

  // Intersection Observer to detect if preview is off-screen
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsPreviewInView(entry.isIntersecting);
      },
      { threshold: 0.15 } // Trigger when 15% or less is visible
    );

    if (previewContainerRef.current) {
      observer.observe(previewContainerRef.current);
    }

    return () => observer.disconnect();
  }, [selectedId, images.length]); 

  const handleFiles = (files: FileList | File[]) => {
      const newImages: ProcessedImage[] = Array.from(files).map(file => ({
        id: Math.random().toString(36).substring(7),
        originalFile: file,
        previewUrl: URL.createObjectURL(file),
        status: 'pending'
      }));
      setImages(prev => [...prev, ...newImages]);
      if (!selectedId && newImages.length > 0) {
        setSelectedId(newImages[0].id);
      }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files);
      e.target.value = ''; // Reset input so same file can be selected again
    }
  };

  // Drag and Drop Handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const removeImage = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setImages(prev => {
      const newImages = prev.filter(img => img.id !== id);
      if (selectedId === id) {
        setSelectedId(newImages.length > 0 ? newImages[0].id : null);
      }
      return newImages;
    });
  };

  // Update preview when config or selected image changes
  useEffect(() => {
    let isActive = true;
    const updatePreview = async () => {
      const selectedImage = images.find(img => img.id === selectedId);
      if (!selectedImage) {
        setPreviewUrl(null);
        return;
      }

      try {
        const blob = await applyWatermarkToImage(selectedImage.originalFile, config);
        if (isActive) {
          const url = URL.createObjectURL(blob);
          setPreviewUrl(prev => {
            if (prev) URL.revokeObjectURL(prev);
            return url;
          });
        }
      } catch (err) {
        console.error("Preview generation failed", err);
      }
    };

    // Debounce preview updates
    const timeoutId = setTimeout(updatePreview, 250);
    return () => {
      isActive = false;
      clearTimeout(timeoutId);
    };
  }, [config, selectedId, images]); 

  const processAllImages = async () => {
    setIsProcessing(true);
    const zip = new JSZip();
    const folder = zip.folder("watermarked_photos");

    try {
      const promises = images.map(async (img) => {
        try {
           const blob = await applyWatermarkToImage(img.originalFile, config);
           folder?.file(`wm_${img.originalFile.name}`, blob);
           return { ...img, status: 'done' as const };
        } catch (e) {
           return { ...img, status: 'error' as const };
        }
      });

      await Promise.all(promises);
      
      const content = await zip.generateAsync({ type: "blob" });
      // Safe saveAs call for various module systems
      const saveAs = (FileSaver as any).saveAs || (FileSaver as any).default || FileSaver;
      saveAs(content, "photomark_batch.zip");
      
    } catch (error) {
      console.error("Batch processing failed", error);
      alert("Something went wrong during batch processing.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-200 lg:h-screen lg:overflow-hidden overflow-x-hidden">
      {/* Header */}
      <header className="bg-slate-900 border-b border-slate-800 px-4 lg:px-6 py-3 lg:py-4 flex items-center justify-between sticky top-0 z-50 shrink-0 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 lg:w-10 lg:h-10 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/30">
             <ImageIcon className="text-white w-5 h-5 lg:w-6 lg:h-6" />
          </div>
          <div>
            <h1 className="font-bold text-lg lg:text-xl text-white tracking-tight">PhotoMark AI</h1>
            <p className="text-[10px] lg:text-xs text-slate-400 hidden sm:block">Batch Watermark Studio</p>
          </div>
        </div>
        
        <div className="flex gap-2 lg:gap-3">
             <label className="cursor-pointer flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-3 py-2 lg:px-4 lg:py-2 rounded-lg transition-all border border-slate-700 text-sm active:scale-95">
                <Plus className="w-4 h-4" /> <span className="hidden sm:inline whitespace-nowrap">Add Photos</span>
                <input type="file" multiple accept="image/*" className="hidden" onChange={handleFileUpload} />
             </label>
             <button 
                onClick={processAllImages}
                disabled={images.length === 0 || isProcessing}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-600 text-white px-4 py-2 lg:px-6 lg:py-2 rounded-lg font-medium transition-all shadow-lg shadow-indigo-500/20 text-sm active:scale-95"
             >
                {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                <span className="hidden sm:inline whitespace-nowrap">Export All</span>
             </button>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-x-hidden lg:overflow-hidden">
        
        {/* Left: Sidebar / Controls */}
        <aside className="w-full lg:w-[400px] xl:w-[440px] p-2 lg:p-4 bg-slate-950 border-r border-slate-800 z-10 lg:h-full lg:overflow-y-auto shrink-0 order-2 lg:order-1">
          <ControlPanel 
            config={config} 
            onChange={setConfig} 
            onUpload={handleFileUpload} 
            onExport={processAllImages}
            isProcessing={isProcessing}
            imageCount={images.length}
          />
        </aside>

        {/* Center: Preview & Grid */}
        <main className="flex-1 flex flex-col min-w-0 bg-slate-900/50 relative lg:h-full lg:overflow-y-auto order-1 lg:order-2">
          
          {/* Preview Area (Drag & Drop Zone) */}
          {/* Mobile: Min height 40vh, Desktop: Flexible */}
          <div 
             ref={previewContainerRef}
             onDragOver={handleDragOver}
             onDragLeave={handleDragLeave}
             onDrop={handleDrop}
             className={`flex-1 p-4 lg:p-6 flex items-center justify-center relative min-h-[40vh] md:min-h-[50vh] lg:min-h-0 transition-colors duration-300 ${isDragging ? 'bg-indigo-900/30 border-4 border-indigo-500/50 border-dashed' : "bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')]"}`}
          >
             {isDragging && (
               <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-50 pointer-events-none">
                 <div className="text-2xl font-bold text-white animate-bounce flex items-center gap-2">
                    <Upload className="w-8 h-8" /> Drop Photos Here
                 </div>
               </div>
             )}

             {previewUrl ? (
                <div className="relative shadow-2xl shadow-black rounded-sm overflow-hidden w-full h-full flex items-center justify-center">
                  <img src={previewUrl} alt="Preview" className="max-h-[40vh] md:max-h-[50vh] lg:max-h-[calc(100vh-320px)] max-w-full object-contain" />
                </div>
             ) : (
                <div className="text-center p-6 lg:p-10 border-2 border-dashed border-slate-700 rounded-2xl bg-slate-900/50 mx-4">
                  <div className="w-12 h-12 lg:w-16 lg:h-16 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
                     <Upload className="w-6 h-6 lg:w-8 lg:h-8 text-slate-500" />
                  </div>
                  <h3 className="text-base lg:text-lg font-semibold text-white mb-2">No Image Selected</h3>
                  <p className="text-xs lg:text-sm text-slate-400 mb-6">Drag & drop photos here</p>
                  <label className="cursor-pointer inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 lg:px-6 lg:py-3 rounded-full transition-all shadow-lg shadow-indigo-500/25 text-sm font-medium active:scale-95">
                    Select Photos
                    <input type="file" multiple accept="image/*" className="hidden" onChange={handleFileUpload} />
                  </label>
                </div>
             )}
          </div>

          {/* Bottom Strip: Gallery */}
          <div className="h-28 lg:h-36 bg-slate-900 border-t border-slate-800 p-3 lg:p-4 overflow-x-auto whitespace-nowrap flex gap-3 items-center shrink-0 custom-scrollbar">
             {images.length === 0 && <span className="text-xs lg:text-sm text-slate-500 mx-auto">Upload images to see them here</span>}
             
             {images.map((img) => (
               <div 
                 key={img.id}
                 onClick={() => setSelectedId(img.id)}
                 className={`relative group cursor-pointer inline-block w-20 h-20 lg:w-24 lg:h-24 rounded-lg overflow-hidden border-2 transition-all shrink-0 ${selectedId === img.id ? 'border-indigo-500 ring-2 ring-indigo-500/20' : 'border-transparent hover:border-slate-600'}`}
               >
                  <img src={img.previewUrl} className="w-full h-full object-cover" alt="thumbnail" />
                  <button 
                    onClick={(e) => removeImage(img.id, e)}
                    className="absolute top-1 right-1 bg-black/50 hover:bg-red-500 text-white p-1 rounded-full opacity-100 lg:opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <X className="w-3 h-3" />
                  </button>
               </div>
             ))}
          </div>
        </main>
      </div>

      {/* Floating Preview Component */}
      <FloatingPreview 
        imageSrc={previewUrl} 
        isVisible={!isPreviewInView && !!previewUrl} 
      />
    </div>
  );
};

export default App;