import React, { useState, useEffect, useRef } from 'react';
import { GripHorizontal } from 'lucide-react';

interface FloatingPreviewProps {
  imageSrc: string | null;
  isVisible: boolean;
}

type DockSide = 'left' | 'right' | null;

const FloatingPreview: React.FC<FloatingPreviewProps> = ({ imageSrc, isVisible }) => {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dockSide, setDockSide] = useState<DockSide>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);
  
  const ref = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const initialPosRef = useRef({ x: 0, y: 0 });

  // Initialize position to bottom-right on first load
  useEffect(() => {
    if (isVisible && !hasInitialized) {
      const windowWidth = window.innerWidth;
      const windowHeight = window.innerHeight;
      setPosition({
        x: windowWidth - 220, // Approx width offset
        y: windowHeight - 300 // Approx height offset
      });
      setHasInitialized(true);
    }
  }, [isVisible, hasInitialized]);

  // Handle pointer down (start dragging)
  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault(); // Prevent scrolling
    e.stopPropagation();
    
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    initialPosRef.current = { ...position };
    
    // If docked, undock immediately
    if (dockSide) {
      setDockSide(null);
      setPosition({ 
        x: dockSide === 'left' ? 20 : window.innerWidth - 220, 
        y: e.clientY - 50 
      });
    }
  };

  // Handle pointer move (dragging)
  const handlePointerMove = (e: PointerEvent) => {
    if (!isDragging) return;
    e.preventDefault();

    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;

    setPosition({
      x: initialPosRef.current.x + dx,
      y: initialPosRef.current.y + dy,
    });
  };

  // Handle pointer up (end dragging & check docking)
  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);

    if (!ref.current) return;
    
    // Boundaries
    const { innerWidth, innerHeight } = window;
    const rect = ref.current.getBoundingClientRect();
    
    // Docking Threshold
    const DOCK_THRESHOLD = 60;

    let newX = position.x;
    let newY = position.y;
    let newDockSide: DockSide = null;

    // Check Horizontal Docking
    if (rect.left < DOCK_THRESHOLD) {
      newDockSide = 'left';
    } else if (rect.right > innerWidth - DOCK_THRESHOLD) {
      newDockSide = 'right';
    } else {
      // Keep fully on screen if not docking
      if (newX < 10) newX = 10;
      if (newX + rect.width > innerWidth - 10) newX = innerWidth - rect.width - 10;
    }

    // Keep Vertical within bounds
    if (newY < 70) newY = 70; // Avoid header
    if (newY + rect.height > innerHeight - 10) newY = innerHeight - rect.height - 10;

    if (newDockSide) {
      setDockSide(newDockSide);
    } else {
      setPosition({ x: newX, y: newY });
    }
  };

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
    }
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isDragging, dockSide]);

  if (!isVisible || !imageSrc) return null;

  // Render Docked Handle
  if (dockSide) {
    return (
      <div
        onClick={() => setDockSide(null)}
        className={`fixed top-0 bottom-0 flex items-center z-50 transition-all duration-300 ${
          dockSide === 'left' ? 'left-0' : 'right-0'
        }`}
        style={{ top: position.y, height: '0px' }} // Height 0 to let CSS transform handle positioning visually relative to this point
      >
        <div className={`
          relative -top-12 h-24 w-5 bg-slate-800/80 backdrop-blur-md border border-slate-600/50
          hover:bg-indigo-600 hover:w-8 transition-all cursor-pointer shadow-xl
          flex items-center justify-center group
          ${dockSide === 'left' ? 'rounded-r-xl border-l-0' : 'rounded-l-xl border-r-0'}
        `}>
           <div className="h-8 w-1 bg-slate-400 group-hover:bg-white rounded-full" />
        </div>
      </div>
    );
  }

  // Render Floating Window
  return (
    <div
      ref={ref}
      onPointerDown={handlePointerDown}
      className={`fixed z-50 touch-none select-none
        w-40 md:w-56 max-h-[50vh]
        flex flex-col
        transition-shadow duration-200
        ${isDragging ? 'cursor-grabbing scale-105' : 'cursor-grab'}
      `}
      style={{
        left: position.x,
        top: position.y,
        // Only animate position when NOT dragging to make it feel responsive
        transition: isDragging ? 'transform 0.1s, opacity 0.2s' : 'left 0.3s cubic-bezier(0.25, 0.8, 0.25, 1), top 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)'
      }}
    >
      {/* Image Container - Fits content naturally */}
      <div className="relative rounded-lg overflow-hidden shadow-2xl shadow-black/50 border-2 border-white/10 bg-slate-900">
        <img 
          src={imageSrc} 
          alt="Floating Preview" 
          draggable={false}
          className="w-full h-auto block object-contain max-h-[50vh]" 
        />
        
        {/* Subtle Grip Handle Overlay */}
        <div className={`absolute top-2 right-2 p-1 rounded bg-black/40 backdrop-blur-sm text-white/70 transition-opacity ${isDragging ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
           <GripHorizontal className="w-4 h-4" />
        </div>

        {/* Hover hint */}
        {!isDragging && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 hover:opacity-100 transition-opacity pointer-events-none">
            {/* Transparent overlay to signal interactivity */}
          </div>
        )}
      </div>
    </div>
  );
};

export default FloatingPreview;
