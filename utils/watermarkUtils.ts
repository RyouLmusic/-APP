import { WatermarkConfig, WatermarkPosition, WatermarkType, WatermarkStyle } from '../types';

const loadElementImage = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
};

const drawRoundedRect = (
  ctx: CanvasRenderingContext2D, 
  x: number, 
  y: number, 
  width: number, 
  height: number, 
  radius: number
) => {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
};

export const applyWatermarkToImage = async (
  imageFile: File | string,
  config: WatermarkConfig
): Promise<Blob> => {
  const src = typeof imageFile === 'string' ? imageFile : URL.createObjectURL(imageFile);
  const originalImage = await loadElementImage(src);

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) throw new Error('Canvas context not available');

  const isFrameMode = config.style === WatermarkStyle.FRAME;

  // 1. Calculate Canvas Dimensions
  let finalWidth = originalImage.width;
  let finalHeight = originalImage.height;
  let imgX = 0;
  let imgY = 0;
  let imgW = originalImage.width;
  let imgH = originalImage.height;

  // In Frame mode, the canvas is larger than the image
  if (isFrameMode) {
    const paddingPx = (Math.max(imgW, imgH) * config.framePadding) / 100;
    // Standard photo matte usually has more space at bottom, but we'll do equal for now unless user wants "Polaroid" logic
    // Let's implement equal borders for simplicity but make it substantial
    finalWidth = imgW + (paddingPx * 2);
    finalHeight = imgH + (paddingPx * 2);
    
    imgX = paddingPx;
    imgY = paddingPx;
  }

  canvas.width = finalWidth;
  canvas.height = finalHeight;

  // 2. Draw Background (Frame Mode Only)
  if (isFrameMode) {
    if (config.isGlass) {
      // Draw the image stretched and blurred as background
      ctx.filter = `blur(${config.glassBlur}px)`;
      // Scale it slightly to avoid white edges from blur
      ctx.drawImage(originalImage, -50, -50, finalWidth + 100, finalHeight + 100);
      ctx.filter = 'none';
      
      // Overlay color tint
      ctx.fillStyle = config.frameColor; // Should be an rgba if we want tint, but we use globalAlpha for the overlay
      ctx.globalAlpha = config.glassOpacity; // Re-purposing glassOpacity for the tint strength
      ctx.fillRect(0, 0, finalWidth, finalHeight);
      ctx.globalAlpha = 1.0;
    } else {
      // Solid Color Background
      ctx.fillStyle = config.frameColor;
      ctx.fillRect(0, 0, finalWidth, finalHeight);
    }
  }

  // 3. Draw Original Image
  ctx.save();
  if (isFrameMode && config.frameRadius > 0) {
    // Clip for rounded corners
    drawRoundedRect(ctx, imgX, imgY, imgW, imgH, config.frameRadius);
    ctx.clip();
  }
  
  if (isFrameMode) {
      // Draw image inside the calculated frame area
      ctx.drawImage(originalImage, imgX, imgY, imgW, imgH);
      // Optional: Add a subtle shadow inside the frame for depth
      // ctx.shadowColor = "rgba(0,0,0,0.3)";
      // ctx.shadowBlur = 20;
  } else {
      // Overlay mode: just draw image 1:1
      ctx.drawImage(originalImage, 0, 0);
  }
  ctx.restore();


  // 4. Calculate Watermark Position
  // Important: In frame mode, coordinates are relative to the whole canvas (frame), not just the inner image
  const width = canvas.width;
  const height = canvas.height;
  
  // Logic for positioning
  let x = width / 2;
  let y = height / 2;
  
  const paddingX = (width * config.padding) / 100;
  const paddingY = (height * config.padding) / 100;

  switch (config.position) {
    case WatermarkPosition.TOP_LEFT:
      x = paddingX; y = paddingY; break;
    case WatermarkPosition.TOP_CENTER:
      x = width / 2; y = paddingY; break;
    case WatermarkPosition.TOP_RIGHT:
      x = width - paddingX; y = paddingY; break;
    case WatermarkPosition.CENTER_LEFT:
      x = paddingX; y = height / 2; break;
    case WatermarkPosition.CENTER:
      x = width / 2; y = height / 2; break;
    case WatermarkPosition.CENTER_RIGHT:
      x = width - paddingX; y = height / 2; break;
    case WatermarkPosition.BOTTOM_LEFT:
      x = paddingX; y = height - paddingY; break;
    case WatermarkPosition.BOTTOM_CENTER:
      x = width / 2; y = height - paddingY; break;
    case WatermarkPosition.BOTTOM_RIGHT:
      x = width - paddingX; y = height - paddingY; break;
  }

  ctx.globalAlpha = config.opacity;
  ctx.save();

  // 5. Draw Watermark Content
  if (config.type === WatermarkType.TEXT) {
    // Font sizing relative to final canvas
    const fontSize = (height * config.fontSize) / 100;
    
    // Ensure font string handles spaces in family names correctly
    ctx.font = `${config.isItalic ? 'italic' : ''} ${config.isBold ? 'bold' : ''} ${fontSize}px ${config.fontFamily}`;
    ctx.fillStyle = config.color;
    
    // Setup alignment
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    if (config.position.includes('LEFT')) ctx.textAlign = 'left';
    if (config.position.includes('RIGHT')) ctx.textAlign = 'right';
    if (config.position.includes('TOP')) ctx.textBaseline = 'top';
    if (config.position.includes('BOTTOM')) ctx.textBaseline = 'bottom';

    // Handle Rotation
    if (config.rotation !== 0) {
      ctx.translate(x, y);
      ctx.rotate((config.rotation * Math.PI) / 180);
      ctx.fillText(config.text, 0, 0);
    } else {
      ctx.fillText(config.text, x, y);
    }
  }
  else if (config.type === WatermarkType.IMAGE && config.imageSrc) {
    const watermarkImg = await loadElementImage(config.imageSrc);
    
    let wmWidth = (width * config.imageScale) / 100;
    let wmHeight = (watermarkImg.height / watermarkImg.width) * wmWidth;
    
    let drawX = x;
    let drawY = y;

    // Adjust anchors
    if (config.position.includes('CENTER')) {
        if (!config.position.includes('LEFT') && !config.position.includes('RIGHT')) drawX -= wmWidth / 2;
        drawY -= wmHeight / 2;
    }
    if (config.position.includes('RIGHT')) drawX -= wmWidth;
    if (config.position.includes('BOTTOM')) drawY -= wmHeight;
    
    // Center alignment special handling
    if (config.position === WatermarkPosition.CENTER) {
        drawX = (width - wmWidth) / 2;
        drawY = (height - wmHeight) / 2;
    }

    if (config.rotation !== 0) {
      ctx.translate(x, y);
      ctx.rotate((config.rotation * Math.PI) / 180);
      ctx.drawImage(watermarkImg, -wmWidth / 2, -wmHeight / 2, wmWidth, wmHeight);
    } else {
      ctx.drawImage(watermarkImg, drawX, drawY, wmWidth, wmHeight);
    }
  }

  ctx.restore();

  // Return high quality blob
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Blob creation failed'));
    }, 'image/jpeg', 0.98);
  });
};