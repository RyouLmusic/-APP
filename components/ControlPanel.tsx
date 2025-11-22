import React, { useState } from 'react';
import { WatermarkConfig, WatermarkType, WatermarkPosition, WatermarkStyle, FONT_OPTIONS } from '../types';
import { Type, Image as ImageIcon, Wand2, Frame, Layers, Loader2, Palette, Upload, Download, Plus } from 'lucide-react';
import { generateAiLogo } from '../services/geminiService';

interface ControlPanelProps {
  config: WatermarkConfig;
  onChange: (config: WatermarkConfig) => void;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onExport: () => void;
  isProcessing: boolean;
  imageCount: number;
}

const ControlPanel: React.FC<ControlPanelProps> = ({ 
  config, 
  onChange, 
  onUpload, 
  onExport, 
  isProcessing,
  imageCount 
}) => {
  const [aiPrompt, setAiPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const updateConfig = (key: keyof WatermarkConfig, value: any) => {
    onChange({ ...config, [key]: value });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        updateConfig('imageSrc', event.target?.result as string);
        updateConfig('type', WatermarkType.IMAGE);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerateLogo = async () => {
    if (!aiPrompt.trim()) return;
    setIsGenerating(true);
    try {
      const base64Image = await generateAiLogo(aiPrompt);
      updateConfig('imageSrc', base64Image);
      updateConfig('type', WatermarkType.IMAGE);
    } catch (e) {
      alert('Failed to generate logo. Please check API Key or try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="bg-slate-800 p-4 lg:p-6 rounded-xl shadow-xl border border-slate-700 h-auto lg:h-full lg:overflow-y-auto flex flex-col">
      
      {/* Batch Actions Section */}
      <div className="mb-4 lg:mb-6 pb-4 lg:pb-6 border-b border-slate-700 shrink-0">
        <h2 className="text-xs lg:text-sm font-bold text-slate-400 uppercase mb-3 tracking-wider flex items-center gap-2">
           Batch Operations
        </h2>
        <div className="grid grid-cols-2 gap-3">
           <label className="cursor-pointer bg-indigo-600 hover:bg-indigo-500 text-white py-2 lg:py-2.5 px-3 rounded-lg flex items-center justify-center gap-2 text-xs lg:text-sm font-medium transition-all shadow-lg shadow-indigo-500/20 active:scale-95">
              <Plus className="w-4 h-4" /> Add Photos
              <input type="file" multiple accept="image/*" className="hidden" onChange={onUpload} />
           </label>
           <button 
              onClick={onExport}
              disabled={imageCount === 0 || isProcessing}
              className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-500 text-white py-2 lg:py-2.5 px-3 rounded-lg flex items-center justify-center gap-2 text-xs lg:text-sm font-medium transition-all shadow-lg shadow-emerald-500/20 active:scale-95"
           >
              {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              Export ({imageCount})
           </button>
        </div>
      </div>

      <h2 className="text-lg lg:text-xl font-bold mb-4 lg:mb-6 text-white flex items-center gap-2 shrink-0">
        <Palette className="w-5 h-5 text-indigo-400" />
        Studio Settings
      </h2>

      {/* Style Tabs */}
      <div className="bg-slate-900 p-1 rounded-lg flex mb-6 border border-slate-700 shrink-0">
        <button
          onClick={() => updateConfig('style', WatermarkStyle.OVERLAY)}
          className={`flex-1 py-2 rounded-md text-xs lg:text-sm font-medium transition-all flex items-center justify-center gap-2 ${
            config.style === WatermarkStyle.OVERLAY
              ? 'bg-slate-700 text-white shadow-md'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Layers className="w-4 h-4" /> Overlay
        </button>
        <button
          onClick={() => updateConfig('style', WatermarkStyle.FRAME)}
          className={`flex-1 py-2 rounded-md text-xs lg:text-sm font-medium transition-all flex items-center justify-center gap-2 ${
            config.style === WatermarkStyle.FRAME
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Frame className="w-4 h-4" /> Frame
        </button>
      </div>

      <div className="flex-1 overflow-y-visible lg:overflow-y-auto pr-0 lg:pr-2 custom-scrollbar">
        {/* 
          Tablet Optimization: 
          On medium screens (md), display settings in a grid to save vertical space.
          On mobile (default) and desktop (lg), keep vertical stack.
        */}
        <div className="space-y-6 md:grid md:grid-cols-2 md:gap-6 md:space-y-0 lg:block lg:space-y-6">
          
          {/* Column 1: Content & Frame Config */}
          <div className="space-y-6">
            {/* Frame Settings */}
            {config.style === WatermarkStyle.FRAME && (
              <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700 space-y-4 animate-in fade-in slide-in-from-left-2 duration-300">
                <h3 className="text-xs font-bold text-slate-300 uppercase flex items-center gap-2">
                  <Frame className="w-3 h-3" /> Frame Properties
                </h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Padding</label>
                    <input
                      type="range" min="0" max="40" step="1"
                      value={config.framePadding}
                      onChange={(e) => updateConfig('framePadding', Number(e.target.value))}
                      className="w-full accent-indigo-500 touch-pan-x"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Radius</label>
                    <input
                      type="range" min="0" max="200" step="10"
                      value={config.frameRadius}
                      onChange={(e) => updateConfig('frameRadius', Number(e.target.value))}
                      className="w-full accent-indigo-500 touch-pan-x"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4">
                   <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer select-none">
                     <input 
                       type="checkbox" 
                       checked={config.isGlass}
                       onChange={(e) => updateConfig('isGlass', e.target.checked)}
                       className="w-4 h-4 rounded border-slate-600 text-indigo-600 focus:ring-indigo-500 bg-slate-800"
                     />
                     Frosted Glass
                   </label>
                   {!config.isGlass && (
                     <div className="flex items-center gap-2">
                       <span className="text-xs text-slate-400">Color</span>
                       <input
                          type="color"
                          value={config.frameColor}
                          onChange={(e) => updateConfig('frameColor', e.target.value)}
                          className="h-6 w-8 rounded bg-transparent border-0 cursor-pointer"
                       />
                     </div>
                   )}
                </div>

                {config.isGlass && (
                  <div className="space-y-3 pt-2 border-t border-slate-700/50">
                    <div>
                       <label className="block text-xs text-slate-400 mb-1">Blur</label>
                       <input
                          type="range" min="0" max="50"
                          value={config.glassBlur}
                          onChange={(e) => updateConfig('glassBlur', Number(e.target.value))}
                          className="w-full accent-indigo-500 touch-pan-x"
                       />
                    </div>
                    <div>
                       <label className="block text-xs text-slate-400 mb-1">Tint Opacity</label>
                       <input
                          type="range" min="0" max="1" step="0.05"
                          value={config.glassOpacity}
                          onChange={(e) => updateConfig('glassOpacity', Number(e.target.value))}
                          className="w-full accent-indigo-500 touch-pan-x"
                       />
                       <div className="flex justify-end mt-1">
                         <input
                            type="color"
                            value={config.frameColor}
                            onChange={(e) => updateConfig('frameColor', e.target.value)}
                            className="h-5 w-5 rounded bg-transparent border-0 cursor-pointer"
                         />
                       </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Content Type Toggle */}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => updateConfig('type', WatermarkType.TEXT)}
                  className={`p-3 rounded-lg flex items-center justify-center gap-2 transition-all border ${
                    config.type === WatermarkType.TEXT
                      ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                      : 'bg-slate-700 border-transparent text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  <Type className="w-4 h-4" /> Text
                </button>
                <button
                  onClick={() => updateConfig('type', WatermarkType.IMAGE)}
                  className={`p-3 rounded-lg flex items-center justify-center gap-2 transition-all border ${
                    config.type === WatermarkType.IMAGE
                      ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                      : 'bg-slate-700 border-transparent text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  <ImageIcon className="w-4 h-4" /> Logo
                </button>
              </div>

              {/* Text Controls */}
              {config.type === WatermarkType.TEXT && (
                <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                  <input
                    type="text"
                    value={config.text}
                    onChange={(e) => updateConfig('text', e.target.value)}
                    className="w-full bg-slate-900 border border-slate-600 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="© Text here..."
                  />
                  
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase mb-2">Typography</label>
                    <select 
                      value={config.fontFamily}
                      onChange={(e) => updateConfig('fontFamily', e.target.value)}
                      className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none mb-3"
                    >
                      {FONT_OPTIONS.map(font => (
                        <option key={font.value} value={font.value}>{font.label}</option>
                      ))}
                    </select>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">Size</label>
                        <input
                            type="range" min="1" max="20"
                            value={config.fontSize}
                            onChange={(e) => updateConfig('fontSize', Number(e.target.value))}
                            className="w-full accent-indigo-500 touch-pan-x"
                        />
                      </div>
                       <div>
                         <label className="block text-xs text-slate-400 mb-1">Color</label>
                         <div className="flex gap-2">
                           <input
                              type="color"
                              value={config.color}
                              onChange={(e) => updateConfig('color', e.target.value)}
                              className="h-6 w-full rounded bg-transparent border-0 cursor-pointer"
                           />
                         </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                     <button
                        onClick={() => updateConfig('isBold', !config.isBold)}
                        className={`flex-1 py-2 lg:py-1.5 rounded text-xs font-medium border border-slate-600 transition-colors ${config.isBold ? 'bg-slate-200 text-slate-900' : 'bg-slate-800 text-slate-400'}`}
                     >
                       Bold
                     </button>
                     <button
                        onClick={() => updateConfig('isItalic', !config.isItalic)}
                        className={`flex-1 py-2 lg:py-1.5 rounded text-xs font-medium border border-slate-600 transition-colors ${config.isItalic ? 'bg-slate-200 text-slate-900' : 'bg-slate-800 text-slate-400'}`}
                     >
                       Italic
                     </button>
                  </div>
                </div>
              )}

              {/* Image Controls */}
              {config.type === WatermarkType.IMAGE && (
                <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="bg-slate-900 p-3 rounded-lg border border-slate-700 border-dashed">
                     <div className="flex items-center justify-between">
                       <label className="cursor-pointer bg-slate-700 hover:bg-slate-600 text-slate-200 px-3 py-2 rounded text-xs font-medium transition-colors">
                         Upload File
                         <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                       </label>
                       {config.imageSrc && <span className="text-[10px] text-green-400 bg-green-900/30 px-2 py-1 rounded">Image Loaded</span>}
                     </div>
                  </div>

                  {/* AI Gen Section */}
                  <div className="bg-gradient-to-r from-indigo-900/30 to-purple-900/30 p-3 rounded-lg border border-indigo-500/30">
                    <label className="text-[10px] font-bold text-indigo-300 uppercase mb-2 flex items-center gap-1">
                       <Wand2 className="w-3 h-3" /> AI Generator
                    </label>
                    <div className="flex gap-2 mb-1">
                      <input 
                        type="text" 
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        placeholder="e.g. Minimalist camera..." 
                        className="flex-1 bg-slate-900 border border-slate-600 rounded px-2 py-2 text-xs text-white focus:ring-1 focus:ring-indigo-500 outline-none"
                      />
                      <button 
                        onClick={handleGenerateLogo}
                        disabled={isGenerating || !aiPrompt}
                        className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 text-white px-3 py-2 rounded transition-colors"
                      >
                        {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                     <label className="block text-xs text-slate-400 mb-1">Logo Scale</label>
                     <input
                        type="range" min="5" max="80"
                        value={config.imageScale}
                        onChange={(e) => updateConfig('imageScale', Number(e.target.value))}
                        className="w-full accent-indigo-500 touch-pan-x"
                     />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Column 2: Global Settings */}
          <div className="space-y-6">
             <hr className="border-slate-700 md:hidden lg:block" />

             {/* Global Position & Opacity */}
             <div className="space-y-4">
               <div>
                 <label className="block text-xs font-semibold text-slate-400 uppercase mb-2">Opacity</label>
                 <input
                    type="range" min="0" max="1" step="0.05"
                    value={config.opacity}
                    onChange={(e) => updateConfig('opacity', Number(e.target.value))}
                    className="w-full accent-indigo-500 touch-pan-x"
                 />
               </div>

               <div>
                 <label className="block text-xs font-semibold text-slate-400 uppercase mb-2 flex items-center justify-between">
                   <span>Position</span>
                   <span className="text-[10px] font-normal lowercase bg-slate-700 px-1.5 py-0.5 rounded">Margin: {config.padding}%</span>
                 </label>
                 <div className="flex gap-4">
                    <div className="grid grid-cols-3 gap-1.5 bg-slate-900 p-2 rounded-lg border border-slate-700 w-[100px] h-[100px] shrink-0">
                        {[
                          WatermarkPosition.TOP_LEFT, WatermarkPosition.TOP_CENTER, WatermarkPosition.TOP_RIGHT,
                          WatermarkPosition.CENTER_LEFT, WatermarkPosition.CENTER, WatermarkPosition.CENTER_RIGHT,
                          WatermarkPosition.BOTTOM_LEFT, WatermarkPosition.BOTTOM_CENTER, WatermarkPosition.BOTTOM_RIGHT
                        ].map((pos) => (
                          <button
                            key={pos}
                            onClick={() => updateConfig('position', pos)}
                            className={`rounded-sm hover:bg-slate-700 transition-colors ${config.position === pos ? 'bg-indigo-500' : 'bg-slate-800'}`}
                          />
                        ))}
                    </div>
                    <div className="flex-1 space-y-4">
                       <div>
                        <label className="block text-xs text-slate-400 mb-1">Margin</label>
                        <input
                          type="range" min="0" max="20"
                          value={config.padding}
                          onChange={(e) => updateConfig('padding', Number(e.target.value))}
                          className="w-full accent-indigo-500 touch-pan-x"
                       />
                       </div>
                       <div>
                        <label className="block text-xs text-slate-400 mb-1">Rotation ({config.rotation}°)</label>
                         <input
                            type="range" min="-180" max="180"
                            value={config.rotation}
                            onChange={(e) => updateConfig('rotation', Number(e.target.value))}
                            className="w-full accent-indigo-500 touch-pan-x"
                         />
                       </div>
                    </div>
                 </div>
               </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default ControlPanel;