export enum WatermarkType {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE'
}

export enum WatermarkStyle {
  OVERLAY = 'OVERLAY',
  FRAME = 'FRAME'
}

export enum WatermarkPosition {
  TOP_LEFT = 'TOP_LEFT',
  TOP_CENTER = 'TOP_CENTER',
  TOP_RIGHT = 'TOP_RIGHT',
  CENTER_LEFT = 'CENTER_LEFT',
  CENTER = 'CENTER',
  CENTER_RIGHT = 'CENTER_RIGHT',
  BOTTOM_LEFT = 'BOTTOM_LEFT',
  BOTTOM_CENTER = 'BOTTOM_CENTER',
  BOTTOM_RIGHT = 'BOTTOM_RIGHT',
  // TILED = 'TILED' // Simplified for now
}

export interface WatermarkConfig {
  style: WatermarkStyle;
  type: WatermarkType;
  
  // Text Settings
  text: string;
  fontSize: number; // percentage of image height
  fontFamily: string;
  color: string;
  isBold: boolean;
  isItalic: boolean;
  
  // Image Settings
  imageSrc: string | null;
  imageScale: number; // percentage
  
  // Frame Settings (New)
  frameColor: string;
  framePadding: number; // percentage of image size to add as border
  frameRadius: number; // px radius for image corners
  isGlass: boolean; // Enable frosted glass background
  glassBlur: number; // Blur intensity
  glassOpacity: number; // Background overlay opacity
  
  // Common Settings
  opacity: number; // 0-1 (for watermark content)
  position: WatermarkPosition;
  padding: number; // percentage (margin from edge in overlay mode)
  rotation: number; // degrees
}

export interface ProcessedImage {
  id: string;
  originalFile: File;
  previewUrl: string;
  status: 'pending' | 'processing' | 'done' | 'error';
  processedBlob?: Blob;
}

export const FONT_OPTIONS = [
  { label: 'Standard Sans', value: 'Inter, sans-serif' },
  { label: 'Elegant Serif', value: '"Playfair Display", serif' },
  { label: 'Handwritten', value: '"Dancing Script", cursive' },
  { label: 'Cinematic', value: '"Cinzel", serif' },
  { label: 'Vibe Script', value: '"Great Vibes", cursive' },
  { label: 'Modern Geometric', value: '"Montserrat", sans-serif' },
];