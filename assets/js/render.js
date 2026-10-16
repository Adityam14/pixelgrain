import { getTextBoxMetrics, hexToRgba } from './state.js';

export function resizeCanvasDisplay(app) {
  app.canvas.width = app.state.canvasWidth;
  app.canvas.height = app.state.canvasHeight;

  const wrapper = document.getElementById('canvasWrapper');
  const maxH = wrapper.parentElement.clientHeight - 80;
  const maxW = wrapper.parentElement.clientWidth - 80;

  const ratio = app.state.canvasWidth / app.state.canvasHeight;
  let displayH = maxH;
  let displayW = displayH * ratio;

  if (displayW > maxW) {
    displayW = maxW;
    displayH = displayW / ratio;
  }

  app.canvas.style.width = `${displayW}px`;
  app.canvas.style.height = `${displayH}px`;
  app.canvas.style.transform = `scale(${app.zoom || 1})`;
  app.canvas.style.transformOrigin = 'center center';
}

export function getLayoutRegions(app) {
  const cols = Math.max(1, app.state.postLayout.columns || 1);
  const rows = Math.max(1, app.state.postLayout.rows || 1);
  const gap = Math.max(0, app.state.postLayout.gap || 0);
  const margin = 0;
  const innerW = app.canvas.width - margin * 2;
  const innerH = app.canvas.height - margin * 2;
  const totalGapX = gap * (cols - 1);
  const totalGapY = gap * (rows - 1);
  const regionW = (innerW - totalGapX) / cols;
  const regionH = (innerH - totalGapY) / rows;

  const regions = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      regions.push({
        x: margin + col * (regionW + gap),
        y: margin + row * (regionH + gap),
        w: regionW,
        h: regionH
      });
    }
  }
  return regions;
}

function drawLayoutGuides(app) {
  const cols = Math.max(1, app.state.postLayout.columns || 1);
  const rows = Math.max(1, app.state.postLayout.rows || 1);
  if (cols <= 1 && rows <= 1) return;

  const { ctx } = app;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.24)';
  ctx.setLineDash([2, 7]);
  ctx.lineWidth = 1;
  const gap = Math.max(0, app.state.postLayout.gap || 0);
  const margin = 0;
  const innerW = app.canvas.width - margin * 2;
  const innerH = app.canvas.height - margin * 2;
  const totalGapX = gap * (cols - 1);
  const totalGapY = gap * (rows - 1);
  const regionW = (innerW - totalGapX) / cols;
  const regionH = (innerH - totalGapY) / rows;

  for (let col = 1; col < cols; col += 1) {
    const x = margin + col * regionW + (col - 1) * gap + gap / 2;
    ctx.beginPath();
    ctx.moveTo(x, margin);
    ctx.lineTo(x, margin + innerH);
    ctx.stroke();
  }

  for (let row = 1; row < rows; row += 1) {
    const y = margin + row * regionH + (row - 1) * gap + gap / 2;
    ctx.beginPath();
    ctx.moveTo(margin, y);
    ctx.lineTo(margin + innerW, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMediaSlot(app, media, region) {
  if (!media) return;
  const { ctx } = app;
  ctx.save();
  ctx.beginPath();
  ctx.rect(region.x, region.y, region.w, region.h);
  ctx.clip();

  const sourceW = media.videoWidth || media.width || 1;
  const sourceH = media.videoHeight || media.height || 1;
  const scale = Math.max(region.w / sourceW, region.h / sourceH);
  const drawW = sourceW * scale;
  const drawH = sourceH * scale;
  const drawX = region.x + (region.w - drawW) / 2;
  const drawY = region.y + (region.h - drawH) / 2;

  ctx.drawImage(media, drawX, drawY, drawW, drawH);
  ctx.restore();
}

function drawSlotAddButton(app, region, index) {
  const { ctx } = app;
  const slotMedia = app.state.postLayout.mediaSlots || [];
  if (slotMedia[index]) return;

  const radius = Math.min(region.w, region.h) * 0.12;
  const cx = region.x + region.w / 2;
  const cy = region.y + region.h / 2;

  ctx.save();
  ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.5, cy);
  ctx.lineTo(cx + radius * 0.5, cy);
  ctx.moveTo(cx, cy - radius * 0.5);
  ctx.lineTo(cx, cy + radius * 0.5);
  ctx.stroke();
  ctx.restore();
}

export function renderCanvas(app) {
  const { ctx } = app;
  ctx.fillStyle = app.state.bgColor;
  ctx.fillRect(0, 0, app.canvas.width, app.canvas.height);

  const splitColumns = Math.max(1, app.state.postLayout.columns || 1);
  const splitRows = Math.max(1, app.state.postLayout.rows || 1);
  const slotMedia = app.state.postLayout.mediaSlots || [];

  if ((splitColumns > 1 || splitRows > 1) && slotMedia.length > 0) {
    const regions = getLayoutRegions(app);
    slotMedia.forEach((entry, index) => {
      if (!entry) {
        drawSlotAddButton(app, regions[index] || regions[0], index);
        return;
      }
      const region = regions[index] || regions[0];
      const media = entry.media;
      if (entry.type === 'video' && media && media.readyState >= 2) {
        drawMediaSlot(app, media, region);
      } else if (entry.type === 'image' && media && media.complete) {
        drawMediaSlot(app, media, region);
      }
    });
  } else if (app.isBgVideo && app.bgVideo.readyState >= 2) {
    drawCoverFitMedia(app, app.bgVideo);
  } else if (app.bgImage && app.bgImage.complete) {
    drawCoverFitMedia(app, app.bgImage);
  }

  if (splitColumns > 1 || splitRows > 1) {
    drawLayoutGuides(app);
  }

  if (app.state.overlayOpacity > 0) {
    ctx.fillStyle = `rgba(15, 23, 42, ${app.state.overlayOpacity})`;
    ctx.fillRect(0, 0, app.canvas.width, app.canvas.height);
  }

  const inset = app.state.elements.inset_frame;
  if (inset && inset.visible) {
    drawInsetFrameLayer(app, inset);
  }

  Object.values(app.state.elements).forEach((el) => {
    if (el.type === 'divider' && el.visible) {
      ctx.save();
      ctx.strokeStyle = el.color;
      ctx.globalAlpha = el.opacity || 1.0;
      ctx.lineWidth = el.thickness || 4;

      if (el.style === 'dashed') ctx.setLineDash([12, 8]);
      else if (el.style === 'dotted') ctx.setLineDash([4, 6]);
      else ctx.setLineDash([]);

      ctx.beginPath();
      ctx.moveTo(el.x, el.y);
      ctx.lineTo(el.x + el.width, el.y);
      ctx.stroke();

      if (app.state.selectedLayerId === el.id) {
        drawBoundingOutline(app, el.x - 5, el.y - 10, el.width + 10, (el.thickness || 4) + 16);
      }
      ctx.restore();
    }
  });

  const handle = app.state.elements.brand_handle;
  if (handle && handle.visible && handle.text) {
    ctx.save();
    const iconGlyph = handle.icon && handle.icon !== 'none' && handle.icon !== 'custom' ? {
      star: '✦',
      camera: '◉',
      flash: '✧',
      dot: '◎',
      leaf: '❋'
    }[handle.icon] || '' : '';
    const iconSize = handle.iconSize || 18;
    const gap = 8;
    ctx.font = `600 ${handle.fontSize || 18}px 'Inter', sans-serif`;
    const textMetrics = ctx.measureText(handle.text);
    const iconMetrics = iconGlyph ? ctx.measureText(iconGlyph) : { width: 0 };
    const customIconImage = handle.customIconData ? new Image() : null;
    if (customIconImage) customIconImage.src = handle.customIconData;
    const iconWidth = handle.icon === 'custom' && customIconImage && customIconImage.width ? customIconImage.width : iconMetrics.width;
    const totalW = textMetrics.width + (iconGlyph || handle.icon === 'custom' ? iconWidth + gap : 0);
    const padX = handle.showBg ? (handle.bgPadding || 18) : 8;
    const boxW = handle.showBg ? totalW + padX * 2 : totalW + 12;
    const boxH = handle.showBg ? (handle.fontSize || 18) + (handle.bgPadding || 18) : (handle.fontSize || 18) + 8;
    const posX = handle.x - boxW / 2;
    const posY = handle.y - boxH / 2;

    if (handle.showBg) {
      ctx.fillStyle = hexToRgba(handle.bgColor || '#0b1324', handle.bgOpacity ?? 0.8);
      ctx.beginPath();
      ctx.roundRect(posX, posY, boxW, boxH, handle.bgRadius || 18);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.textBaseline = 'middle';
    let textStartX = handle.x - totalW / 2;
    if (handle.icon === 'custom' && handle.customIconData && customIconImage) {
      const targetSize = iconSize || 18;
      const imageWidth = Math.max(10, targetSize);
      const imageHeight = Math.max(10, targetSize);
      ctx.drawImage(customIconImage, textStartX, handle.y - imageHeight / 2, imageWidth, imageHeight);
      textStartX += imageWidth + gap;
    } else if (iconGlyph) {
      ctx.font = `600 ${iconSize}px 'Inter', sans-serif`;
      ctx.fillStyle = handle.iconColor || handle.textColor || '#ffffff';
      ctx.textAlign = 'left';
      ctx.fillText(iconGlyph, textStartX, handle.y);
      textStartX += iconMetrics.width + gap;
    }

    ctx.font = `600 ${handle.fontSize || 18}px 'Inter', sans-serif`;
    ctx.fillStyle = handle.textColor || '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(handle.text, textStartX, handle.y);

    if (app.state.selectedLayerId === 'brand_handle') {
      drawBoundingOutline(app, posX - 4, posY - 4, boxW + 8, boxH + 8);
    }
    ctx.restore();
  }

  const swipe = app.state.elements.brand_swipe;
  if (swipe && swipe.visible && swipe.text) {
    ctx.save();
    ctx.font = `700 ${swipe.fontSize || 13}px 'Inter', sans-serif`;
    const metrics = ctx.measureText(swipe.text);
    const padX = swipe.showBg ? (swipe.bgPadding || 12) : 4;
    const boxW = swipe.showBg ? metrics.width + padX * 2 : metrics.width + 10;
    const boxH = swipe.showBg ? (swipe.fontSize || 13) + (swipe.bgPadding || 12) : (swipe.fontSize || 13) + 8;
    const boxX = swipe.x - boxW;
    const boxY = swipe.y - boxH / 2;

    if (swipe.showBg) {
      ctx.fillStyle = hexToRgba(swipe.bgColor || '#0b1324', swipe.bgOpacity ?? 0.85);
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, swipe.bgRadius || 16);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.fillStyle = swipe.textColor || '#ffffff';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(swipe.text, swipe.x, swipe.y);

    if (app.state.selectedLayerId === 'brand_swipe') {
      drawBoundingOutline(app, boxX - 6, boxY - 6, boxW + 12, boxH + 12);
    }
    ctx.restore();
  }

  Object.values(app.state.elements).forEach((el) => {
    if (el && el.type === 'text' && el.visible !== false && el.text && el.text.trim()) {
      drawTextLayer(app, el);
    }
  });

  requestAnimationFrame(() => renderCanvas(app));
}

function drawCoverFitMedia(app, media) {
  const { ctx } = app;
  const mw = media.videoWidth || media.width;
  const mh = media.videoHeight || media.height;
  if (!mw || !mh) return;

  const scale = Math.max(app.canvas.width / mw, app.canvas.height / mh);
  const nw = mw * scale;
  const nh = mh * scale;
  const x = (app.canvas.width - nw) / 2;
  const y = (app.canvas.height - nh) / 2;

  ctx.drawImage(media, x, y, nw, nh);
}

function drawInsetFrameLayer(app, inset) {
  const { ctx } = app;
  ctx.save();
  const width = inset.width || inset.size || 380;
  const height = inset.height || inset.size || 380;
  const rectX = inset.x - width / 2;
  const rectY = inset.y - height / 2;

  ctx.beginPath();
  if (inset.shape === 'circle') {
    const size = Math.max(width, height);
    ctx.arc(inset.x, inset.y, size / 2, 0, Math.PI * 2);
  } else if (inset.shape === 'square') {
    const size = Math.max(width, height);
    ctx.rect(inset.x - size / 2, inset.y - size / 2, size, size);
  } else if (inset.shape === 'rounded') {
    ctx.roundRect(rectX, rectY, width, height, inset.radius || 28);
  } else {
    ctx.rect(rectX, rectY, width, height);
  }
  ctx.closePath();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#1e293b';
  ctx.fill();

  const media = app.isInsetVideo ? app.insetVideo : app.insetImage;
  if (media && ((app.isInsetVideo && app.insetVideo.readyState >= 2) || (!app.isInsetVideo && media.complete))) {
    const mw = media.videoWidth || media.width;
    const mh = media.videoHeight || media.height;
    const baseScale = Math.max(width / mw, height / mh);
    const finalScale = baseScale * inset.zoom;
    const nw = mw * finalScale;
    const nh = mh * finalScale;
    const imgX = inset.x - nw / 2 + inset.panX;
    const imgY = inset.y - nh / 2 + inset.panY;

    ctx.drawImage(media, imgX, imgY, nw, nh);
  }
  ctx.restore();

  if (inset.borderWidth > 0) {
    ctx.lineWidth = inset.borderWidth;
    ctx.strokeStyle = inset.borderColor;
    ctx.stroke();
  }

  if (app.state.selectedLayerId === 'inset_frame') {
    if (inset.shape === 'circle') {
      const diameter = Math.max(width, height);
      drawBoundingOutline(app, inset.x - diameter / 2 - 8, inset.y - diameter / 2 - 8, diameter + 16, diameter + 16);
    } else {
      drawBoundingOutline(app, rectX - 8, rectY - 8, width + 16, height + 16);
    }
  }

  ctx.restore();
}

function drawTextLayer(app, t) {
  if (!t || t.visible === false) return;

  const { ctx } = app;
  ctx.save();
  ctx.font = `800 ${t.fontSize}px '${t.fontFamily}', sans-serif`;
  ctx.textBaseline = 'middle';

  const pad = t.bgPadding || 16;
  const measured = getTextBoxMetrics(ctx, t);
  const boxW = Math.max(180, t.boxWidth || measured.width);
  const boxH = Math.max(60, t.boxHeight || measured.height);
  const boxX = t.x;
  const boxY = t.y;

  if (t.showBg) {
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, t.bgRadius || 12);
    if (t.bgGradientEnabled !== false) {
      const gradient = ctx.createLinearGradient(boxX, boxY + boxH, boxX, boxY);
      const topColor = t.bgGradientTop || t.bgColor || '#0f172a';
      const bottomColor = t.bgGradientBottom || t.bgColor || '#000000';
      gradient.addColorStop(0, hexToRgba(bottomColor, Math.max(0.3, t.bgOpacity ?? 0.8)));
      gradient.addColorStop(0.55, hexToRgba(bottomColor, Math.max(0.15, (t.bgOpacity ?? 0.8) * 0.7)));
      gradient.addColorStop(1, hexToRgba(topColor, 0));
      ctx.fillStyle = gradient;
    } else {
      ctx.fillStyle = hexToRgba(t.bgColor || '#000000', t.bgOpacity ?? 0.8);
    }
    ctx.fill();
  }

  const align = t.textAlign || 'center';
  const lineHeightPx = (t.fontSize || 54) * (t.lineHeight || 1.25);
  const highlightMap = t.wordHighlights || {};

  measured.lines.forEach((line, index) => {
    const words = line.split(/\s+/).filter(Boolean);
    if (!words.length) return;

    const lineWidth = words.reduce((total, word) => total + ctx.measureText(word + ' ').width, 0);
    let cursorX = boxX + pad;

    if (align === 'center') {
      cursorX = boxX + boxW / 2 - lineWidth / 2;
    } else if (align === 'right') {
      cursorX = boxX + boxW - pad - lineWidth;
    }

    const textY = boxY + pad + lineHeightPx * (index + 0.5);
    words.forEach((word) => {
      const cleanWord = word.replace(/[^a-zA-Z0-9]/g, '');
      const wordColor = highlightMap[cleanWord] || highlightMap[word] || t.textColor || '#ffffff';
      ctx.fillStyle = wordColor;
      ctx.textAlign = 'left';
      ctx.fillText(word, cursorX, textY);
      cursorX += ctx.measureText(word + ' ').width;
    });
  });

  if (app.state.selectedLayerId === t.id) {
    drawBoundingOutline(app, boxX, boxY, boxW, boxH);
  }

  ctx.restore();
}

function drawBoundingOutline(app, x, y, w, h) {
  const { ctx } = app;
  ctx.save();
  ctx.strokeStyle = '#f43f5e';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.strokeRect(x, y, w, h);

  const handles = [
    [x, y],
    [x + w / 2, y],
    [x + w, y],
    [x, y + h / 2],
    [x + w, y + h / 2],
    [x, y + h],
    [x + w / 2, y + h],
    [x + w, y + h]
  ];

  ctx.setLineDash([]);
  ctx.fillStyle = '#ffffff';
  handles.forEach(([hx, hy]) => {
    ctx.fillRect(hx - 5, hy - 5, 10, 10);
  });
  ctx.restore();
}
