const canvas = document.getElementById('mainCanvas');
const ctx = canvas.getContext('2d');

let bgVideo = document.createElement('video');
bgVideo.loop = true;
bgVideo.muted = true;
bgVideo.playsInline = true;
let bgImage = null;
let isBgVideo = false;

let insetVideo = document.createElement('video');
insetVideo.loop = true;
insetVideo.muted = true;
insetVideo.playsInline = true;
let insetImage = null;
let isInsetVideo = false;

let dividerCounter = 1;

let state = {
  canvasWidth: 1080,
  canvasHeight: 1350,
  bgColor: '#0f172a',
  overlayOpacity: 0.4,
  selectedLayerId: 'text_main',

  elements: {
    text_main: {
      id: 'text_main',
      name: 'Headline Text',
      type: 'text',
      text: 'CREATING IMPACTFUL\nCULTURAL CONTENT\nFOR THE DIGITAL AGE',
      x: 70,
      y: 920,
      fontFamily: 'Inter',
      fontSize: 54,
      lineHeight: 1.25,
      textColor: '#ffffff',
      showBg: true,
      bgColor: '#000000',
      bgOpacity: 0.8,
      bgPadding: 16,
      bgRadius: 12,
      wordHighlights: {}
    },
    inset_frame: {
      id: 'inset_frame',
      name: 'Inset Media Frame',
      type: 'inset',
      visible: true,
      shape: 'circle',
      size: 380,
      x: 540,
      y: 480,
      zoom: 1.0,
      panX: 0,
      panY: 0,
      borderWidth: 6,
      borderColor: '#ffffff'
    },
    brand_handle: {
      id: 'brand_handle',
      name: 'Handle Watermark',
      type: 'handle',
      visible: true,
      text: '@thedailycultureclub',
      x: 540,
      y: 75
    },
    brand_swipe: {
      id: 'brand_swipe',
      name: 'Swipe Badge',
      type: 'swipe',
      visible: true,
      text: 'SWIPE FOR MORE ➔',
      x: 1010,
      y: 1280
    },
    divider_1: {
      id: 'divider_1',
      name: 'Divider 1',
      type: 'divider',
      visible: true,
      x: 70,
      y: 860,
      width: 90,
      thickness: 4,
      color: '#f43f5e',
      opacity: 1.0,
      style: 'solid'
    }
  }
};

let historyStack = [];
let historyStep = -1;
const MAX_HISTORY = 30;

function saveHistoryState() {
  if (historyStep < historyStack.length - 1) {
    historyStack = historyStack.slice(0, historyStep + 1);
  }
  historyStack.push(JSON.stringify(state));
  if (historyStack.length > MAX_HISTORY) historyStack.shift();
  historyStep = historyStack.length - 1;
  updateUndoRedoUI();
}

function updateUndoRedoUI() {
  document.getElementById('undoBtn').disabled = historyStep <= 0;
  document.getElementById('redoBtn').disabled = historyStep >= historyStack.length - 1;
  document.getElementById('deleteSelectedBtn').disabled = !state.selectedLayerId || !state.elements[state.selectedLayerId];
  renderLayerChips();
}

function resizeCanvasDisplay() {
  canvas.width = state.canvasWidth;
  canvas.height = state.canvasHeight;

  const wrapper = document.getElementById('canvasWrapper');
  const maxH = wrapper.parentElement.clientHeight - 80;
  const maxW = wrapper.parentElement.clientWidth - 80;

  const ratio = state.canvasWidth / state.canvasHeight;
  let displayH = maxH;
  let displayW = displayH * ratio;

  if (displayW > maxW) {
    displayW = maxW;
    displayH = displayW / ratio;
  }

  canvas.style.width = `${displayW}px`;
  canvas.style.height = `${displayH}px`;
}

function renderCanvas() {
  ctx.fillStyle = state.bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (isBgVideo && bgVideo.readyState >= 2) {
    drawCoverFitMedia(bgVideo);
  } else if (bgImage && bgImage.complete) {
    drawCoverFitMedia(bgImage);
  }

  if (state.overlayOpacity > 0) {
    ctx.fillStyle = `rgba(15, 23, 42, ${state.overlayOpacity})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  const inset = state.elements.inset_frame;
  if (inset && inset.visible) {
    drawInsetFrameLayer(inset);
  }

  Object.values(state.elements).forEach((el) => {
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

      if (state.selectedLayerId === el.id) {
        drawBoundingOutline(el.x - 5, el.y - 10, el.width + 10, (el.thickness || 4) + 16);
      }
      ctx.restore();
    }
  });

  const handle = state.elements.brand_handle;
  if (handle && handle.visible && handle.text) {
    ctx.save();
    ctx.font = `600 18px 'Inter', sans-serif`;
    const textMetrics = ctx.measureText(handle.text);
    const padX = 20;
    const boxW = textMetrics.width + padX * 2;
    const boxH = 38;
    const posX = handle.x - boxW / 2;
    const posY = handle.y - boxH / 2;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(posX, posY, boxW, boxH, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(handle.text, handle.x, handle.y);

    if (state.selectedLayerId === 'brand_handle') drawBoundingOutline(posX - 4, posY - 4, boxW + 8, boxH + 8);
    ctx.restore();
  }

  const swipe = state.elements.brand_swipe;
  if (swipe && swipe.visible && swipe.text) {
    ctx.save();
    ctx.font = `700 13px 'Inter', sans-serif`;
    const metrics = ctx.measureText(swipe.text);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(swipe.text, swipe.x, swipe.y);

    if (state.selectedLayerId === 'brand_swipe') drawBoundingOutline(swipe.x - metrics.width - 6, swipe.y - 20, metrics.width + 12, 24);
    ctx.restore();
  }

  const textObj = state.elements.text_main;
  if (textObj && textObj.text.trim()) {
    drawTextLayer(textObj);
  }

  requestAnimationFrame(renderCanvas);
}

function drawCoverFitMedia(media) {
  const mw = media.videoWidth || media.width;
  const mh = media.videoHeight || media.height;
  if (!mw || !mh) return;

  const scale = Math.max(canvas.width / mw, canvas.height / mh);
  const nw = mw * scale;
  const nh = mh * scale;
  const x = (canvas.width - nw) / 2;
  const y = (canvas.height - nh) / 2;

  ctx.drawImage(media, x, y, nw, nh);
}

function drawInsetFrameLayer(inset) {
  ctx.save();
  const size = inset.size;

  ctx.beginPath();
  if (inset.shape === 'circle') ctx.arc(inset.x, inset.y, size / 2, 0, Math.PI * 2);
  else if (inset.shape === 'square') ctx.rect(inset.x - size / 2, inset.y - size / 2, size, size);
  else ctx.roundRect(inset.x - size / 2, inset.y - size / 2, size, size, 28);
  ctx.closePath();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#1e293b';
  ctx.fill();

  const media = isInsetVideo ? insetVideo : insetImage;
  if (media && ((isInsetVideo && insetVideo.readyState >= 2) || (!isInsetVideo && media.complete))) {
    const mw = media.videoWidth || media.width;
    const mh = media.videoHeight || media.height;
    const baseScale = Math.max(size / mw, size / mh);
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

  if (state.selectedLayerId === 'inset_frame') {
    drawBoundingOutline(inset.x - size / 2 - 8, inset.y - size / 2 - 8, size + 16, size + 16);
  }

  ctx.restore();
}

function drawTextLayer(t) {
  ctx.save();
  ctx.font = `800 ${t.fontSize}px '${t.fontFamily}', sans-serif`;
  ctx.textBaseline = 'top';

  const lines = t.text.split('\n');
  const lineHeightPx = t.fontSize * t.lineHeight;

  let maxLineWidth = 0;
  const measuredLines = lines.map((lineStr) => {
    const words = lineStr.split(' ');
    let currentLineWidth = 0;
    const wordMeasurements = words.map((word) => {
      const wWidth = ctx.measureText(word + ' ').width;
      currentLineWidth += wWidth;
      return { word, width: wWidth };
    });
    if (currentLineWidth > maxLineWidth) maxLineWidth = currentLineWidth;
    return { words: wordMeasurements, totalWidth: currentLineWidth };
  });

  const totalHeight = measuredLines.length * lineHeightPx;

  if (t.showBg) {
    ctx.save();
    const pad = t.bgPadding;
    const boxX = t.x - pad;
    const boxY = t.y - pad;
    const boxW = maxLineWidth + pad * 2;
    const boxH = totalHeight + pad * 2;

    ctx.fillStyle = hexToRgba(t.bgColor, t.bgOpacity);
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, t.bgRadius);
    ctx.fill();
    ctx.restore();
  }

  measuredLines.forEach((lineData, lineIdx) => {
    const currentY = t.y + lineIdx * lineHeightPx;
    let currentX = t.x;

    lineData.words.forEach((item) => {
      const cleanWord = item.word.replace(/[^a-zA-Z0-9]/g, '');
      const highlightColor = t.wordHighlights[cleanWord] || t.wordHighlights[item.word];

      ctx.fillStyle = highlightColor || t.textColor;
      ctx.fillText(item.word, currentX, currentY);

      currentX += item.width;
    });
  });

  if (state.selectedLayerId === 'text_main') {
    const pad = t.showBg ? t.bgPadding : 8;
    drawBoundingOutline(t.x - pad, t.y - pad, maxLineWidth + pad * 2, totalHeight + pad * 2);
  }

  ctx.restore();
}

function drawBoundingOutline(x, y, w, h) {
  ctx.save();
  ctx.strokeStyle = '#f43f5e';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.strokeRect(x, y, w, h);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 5, y - 5, 10, 10);
  ctx.fillRect(x + w - 5, y - 5, 10, 10);
  ctx.fillRect(x - 5, y + h - 5, 10, 10);
  ctx.fillRect(x + w - 5, y + h - 5, 10, 10);
  ctx.restore();
}

function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16) || 0;
  const g = parseInt(hex.slice(3, 5), 16) || 0;
  const b = parseInt(hex.slice(5, 7), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function renderLayerChips() {
  const container = document.getElementById('layerListContainer');
  container.innerHTML = '';

  Object.values(state.elements).forEach((el) => {
    if (el.visible === false) return;
    const chip = document.createElement('button');
    const isActive = state.selectedLayerId === el.id;

    chip.className = `px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap border transition flex items-center gap-1.5 ${
      isActive ? 'border-rose-500 bg-rose-500/20 text-rose-300' : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700'
    }`;

    chip.innerHTML = `<span>${el.name}</span>`;
    chip.onclick = () => {
      state.selectedLayerId = el.id;
      syncControlsWithSelectedLayer();
      updateUndoRedoUI();
    };

    container.appendChild(chip);
  });
}

function syncControlsWithSelectedLayer() {
  const t = state.elements.text_main;
  if (t) {
    document.getElementById('mainTextInput').value = t.text;
    document.getElementById('fontFamilySelect').value = t.fontFamily;
    document.getElementById('fontSize').value = t.fontSize;
    document.getElementById('fontSizeVal').innerText = `${t.fontSize}px`;
    document.getElementById('lineHeight').value = t.lineHeight;
    document.getElementById('lineHeightVal').innerText = t.lineHeight.toFixed(2);
    document.getElementById('textColorPicker').value = t.textColor;

    document.getElementById('textBgToggle').checked = t.showBg;
    document.getElementById('textBgColorPicker').value = t.bgColor;
    document.getElementById('textBgOpacity').value = t.bgOpacity;
    document.getElementById('textBgOpacityVal').innerText = `${Math.round(t.bgOpacity * 100)}%`;
    document.getElementById('textBgPadding').value = t.bgPadding;
    document.getElementById('textBgPaddingVal').innerText = `${t.bgPadding}px`;
    document.getElementById('textBgRadius').value = t.bgRadius;
    document.getElementById('textBgRadiusVal').innerText = `${t.bgRadius}px`;

    updateWordHighlightPills();
  }

  const activeEl = state.elements[state.selectedLayerId];
  const divInspector = document.getElementById('dividerInspector');
  if (activeEl && activeEl.type === 'divider') {
    divInspector.classList.remove('hidden');
    document.getElementById('divWidth').value = activeEl.width;
    document.getElementById('divWidthVal').innerText = `${activeEl.width}px`;
    document.getElementById('divThickness').value = activeEl.thickness;
    document.getElementById('divThicknessVal').innerText = `${activeEl.thickness}px`;
    document.getElementById('divStyleSelect').value = activeEl.style;
    document.getElementById('divColorPicker').value = activeEl.color;
    document.getElementById('divOpacity').value = activeEl.opacity;
    document.getElementById('divOpacityVal').innerText = `${Math.round(activeEl.opacity * 100)}%`;
  } else {
    divInspector.classList.add('hidden');
  }
}

function updateWordHighlightPills() {
  const container = document.getElementById('wordHighlightPills');
  container.innerHTML = '';
  const t = state.elements.text_main;
  if (!t) return;

  const words = t.text.split(/\s+/).filter((w) => w.trim().length > 0);

  words.forEach((word) => {
    const cleanWord = word.replace(/[^a-zA-Z0-9]/g, '');
    const pill = document.createElement('button');
    const isHighlighted = t.wordHighlights[cleanWord] || t.wordHighlights[word];

    pill.className = `px-2 py-0.5 rounded-md text-xs font-semibold border transition flex items-center gap-1 ${
      isHighlighted ? 'border-amber-500 bg-amber-500/20 text-amber-300' : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700'
    }`;

    pill.innerHTML = `<span>${word}</span>`;
    if (isHighlighted) {
      pill.innerHTML += `<span class="w-2 h-2 rounded-full inline-block" style="background:${isHighlighted}"></span>`;
    }

    pill.onclick = () => {
      const colorPicker = document.getElementById('highlightColorPicker');
      if (isHighlighted) {
        delete t.wordHighlights[cleanWord];
        delete t.wordHighlights[word];
      } else {
        t.wordHighlights[cleanWord] = colorPicker.value;
      }
      saveHistoryState();
      updateWordHighlightPills();
    };

    container.appendChild(pill);
  });
}


document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => {
        b.classList.remove('text-rose-400', 'bg-slate-800');
        b.classList.add('text-slate-400');
      });
      btn.classList.add('text-rose-400', 'bg-slate-800');
      document.querySelectorAll('.tab-content').forEach((c) => c.classList.add('hidden'));
      document.getElementById(btn.dataset.tab).classList.remove('hidden');
    });
  });

  document.querySelectorAll('.aspect-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.aspect-btn').forEach((b) => {
        b.classList.remove('border-rose-500', 'bg-rose-500/10');
        b.classList.add('border-slate-800', 'bg-slate-800/40');
      });
      btn.classList.add('border-rose-500', 'bg-rose-500/10');

      state.canvasWidth = parseInt(btn.dataset.w);
      state.canvasHeight = parseInt(btn.dataset.h);
      document.getElementById('customWidthInput').value = state.canvasWidth;
      document.getElementById('customHeightInput').value = state.canvasHeight;

      resizeCanvasDisplay();
      saveHistoryState();
    });
  });

  document.getElementById('applyCustomDimBtn').addEventListener('click', () => {
    const w = parseInt(document.getElementById('customWidthInput').value);
    const h = parseInt(document.getElementById('customHeightInput').value);
    if (w >= 300 && h >= 300) {
      state.canvasWidth = w;
      state.canvasHeight = h;
      resizeCanvasDisplay();
      saveHistoryState();
    }
  });

  document.getElementById('bgColorPicker').addEventListener('input', (e) => {
    state.bgColor = e.target.value;
    document.getElementById('bgColorHex').innerText = e.target.value;
    saveHistoryState();
  });

  document.getElementById('overlayOpacity').addEventListener('input', (e) => {
    state.overlayOpacity = parseFloat(e.target.value);
    document.getElementById('overlayOpacityVal').innerText = `${Math.round(state.overlayOpacity * 100)}%`;
    saveHistoryState();
  });

  document.getElementById('bgMediaInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (file.type.startsWith('video/')) {
      isBgVideo = true;
      bgVideo.src = url;
      bgVideo.load();
      bgVideo.play().catch((err) => console.log(err));
    } else {
      isBgVideo = false;
      bgImage = new Image();
      bgImage.src = url;
    }
    saveHistoryState();
  });

  document.getElementById('clearBgMediaBtn').addEventListener('click', () => {
    bgImage = null;
    isBgVideo = false;
    bgVideo.pause();
    bgVideo.src = '';
    saveHistoryState();
  });

  document.getElementById('insetMediaInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (file.type.startsWith('video/')) {
      isInsetVideo = true;
      insetVideo.src = url;
      insetVideo.load();
      insetVideo.play().catch((err) => console.log(err));
    } else {
      isInsetVideo = false;
      insetImage = new Image();
      insetImage.src = url;
    }
    state.elements.inset_frame.visible = true;
    document.getElementById('toggleInsetToggle').checked = true;
    saveHistoryState();
  });

  document.getElementById('toggleInsetToggle').addEventListener('change', (e) => {
    state.elements.inset_frame.visible = e.target.checked;
    saveHistoryState();
  });

  document.querySelectorAll('.inset-shape-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.inset-shape-btn').forEach((b) => {
        b.classList.remove('border-amber-500', 'bg-amber-500/10', 'text-amber-300');
        b.classList.add('border-slate-800', 'bg-slate-800', 'text-slate-300');
      });
      btn.classList.add('border-amber-500', 'bg-amber-500/10', 'text-amber-300');
      state.elements.inset_frame.shape = btn.dataset.shape;
      saveHistoryState();
    });
  });

  document.getElementById('insetSize').addEventListener('input', (e) => {
    state.elements.inset_frame.size = parseInt(e.target.value);
    document.getElementById('insetSizeVal').innerText = `${e.target.value}px`;
    saveHistoryState();
  });

  document.getElementById('insetZoom').addEventListener('input', (e) => {
    state.elements.inset_frame.zoom = parseFloat(e.target.value);
    document.getElementById('insetZoomVal').innerText = `${parseFloat(e.target.value).toFixed(2)}x`;
    saveHistoryState();
  });

  document.getElementById('insetPanX').addEventListener('input', (e) => {
    state.elements.inset_frame.panX = parseInt(e.target.value);
    saveHistoryState();
  });

  document.getElementById('insetPanY').addEventListener('input', (e) => {
    state.elements.inset_frame.panY = parseInt(e.target.value);
    saveHistoryState();
  });

  document.getElementById('insetBorderColor').addEventListener('input', (e) => {
    state.elements.inset_frame.borderColor = e.target.value;
    saveHistoryState();
  });

  document.getElementById('mainTextInput').addEventListener('input', (e) => {
    state.elements.text_main.text = e.target.value;
    updateWordHighlightPills();
    saveHistoryState();
  });

  document.getElementById('fontFamilySelect').addEventListener('change', (e) => {
    state.elements.text_main.fontFamily = e.target.value;
    saveHistoryState();
  });

  document.getElementById('fontSize').addEventListener('input', (e) => {
    state.elements.text_main.fontSize = parseInt(e.target.value);
    document.getElementById('fontSizeVal').innerText = `${e.target.value}px`;
    saveHistoryState();
  });

  document.getElementById('lineHeight').addEventListener('input', (e) => {
    state.elements.text_main.lineHeight = parseFloat(e.target.value);
    document.getElementById('lineHeightVal').innerText = parseFloat(e.target.value).toFixed(2);
    saveHistoryState();
  });

  document.getElementById('textColorPicker').addEventListener('input', (e) => {
    state.elements.text_main.textColor = e.target.value;
    saveHistoryState();
  });

  document.getElementById('textBgToggle').addEventListener('change', (e) => {
    state.elements.text_main.showBg = e.target.checked;
    saveHistoryState();
  });

  document.getElementById('textBgColorPicker').addEventListener('input', (e) => {
    state.elements.text_main.bgColor = e.target.value;
    saveHistoryState();
  });

  document.getElementById('textBgOpacity').addEventListener('input', (e) => {
    state.elements.text_main.bgOpacity = parseFloat(e.target.value);
    document.getElementById('textBgOpacityVal').innerText = `${Math.round(e.target.value * 100)}%`;
    saveHistoryState();
  });

  document.getElementById('textBgPadding').addEventListener('input', (e) => {
    state.elements.text_main.bgPadding = parseInt(e.target.value);
    document.getElementById('textBgPaddingVal').innerText = `${e.target.value}px`;
    saveHistoryState();
  });

  document.getElementById('textBgRadius').addEventListener('input', (e) => {
    state.elements.text_main.bgRadius = parseInt(e.target.value);
    document.getElementById('textBgRadiusVal').innerText = `${e.target.value}px`;
    saveHistoryState();
  });

  document.getElementById('showHandleToggle').addEventListener('change', (e) => {
    state.elements.brand_handle.visible = e.target.checked;
    saveHistoryState();
  });

  document.getElementById('handleInput').addEventListener('input', (e) => {
    state.elements.brand_handle.text = e.target.value;
    saveHistoryState();
  });

  document.getElementById('showSwipeToggle').addEventListener('change', (e) => {
    state.elements.brand_swipe.visible = e.target.checked;
    saveHistoryState();
  });

  document.getElementById('swipeTextInput').addEventListener('input', (e) => {
    state.elements.brand_swipe.text = e.target.value;
    saveHistoryState();
  });

  document.getElementById('addDividerBtn').addEventListener('click', () => {
    dividerCounter++;
    const newId = `divider_${Date.now()}`;
    state.elements[newId] = {
      id: newId,
      name: `Divider ${dividerCounter}`,
      type: 'divider',
      visible: true,
      x: 70,
      y: 800 + dividerCounter * 20,
      width: 140,
      thickness: 4,
      color: '#f43f5e',
      opacity: 1.0,
      style: 'solid'
    };
    state.selectedLayerId = newId;
    syncControlsWithSelectedLayer();
    saveHistoryState();
  });

  document.getElementById('divWidth').addEventListener('input', (e) => {
    const el = state.elements[state.selectedLayerId];
    if (el && el.type === 'divider') {
      el.width = parseInt(e.target.value);
      document.getElementById('divWidthVal').innerText = `${e.target.value}px`;
      saveHistoryState();
    }
  });

  document.getElementById('divThickness').addEventListener('input', (e) => {
    const el = state.elements[state.selectedLayerId];
    if (el && el.type === 'divider') {
      el.thickness = parseInt(e.target.value);
      document.getElementById('divThicknessVal').innerText = `${e.target.value}px`;
      saveHistoryState();
    }
  });

  document.getElementById('divStyleSelect').addEventListener('change', (e) => {
    const el = state.elements[state.selectedLayerId];
    if (el && el.type === 'divider') {
      el.style = e.target.value;
      saveHistoryState();
    }
  });

  document.getElementById('divColorPicker').addEventListener('input', (e) => {
    const el = state.elements[state.selectedLayerId];
    if (el && el.type === 'divider') {
      el.color = e.target.value;
      saveHistoryState();
    }
  });

  document.getElementById('divOpacity').addEventListener('input', (e) => {
    const el = state.elements[state.selectedLayerId];
    if (el && el.type === 'divider') {
      el.opacity = parseFloat(e.target.value);
      document.getElementById('divOpacityVal').innerText = `${Math.round(e.target.value * 100)}%`;
      saveHistoryState();
    }
  });

  document.getElementById('deleteActiveDividerBtn').addEventListener('click', () => {
    document.getElementById('deleteSelectedBtn').click();
  });

  let isDragging = false;
  let dragOffset = { x: 0, y: 0 };

  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mouseX = (e.clientX - rect.left) * scaleX;
    const mouseY = (e.clientY - rect.top) * scaleY;

    let hit = null;

    const textObj = state.elements.text_main;
    if (textObj && textObj.text.trim()) {
      const lines = textObj.text.split('\n');
      const lineH = textObj.fontSize * textObj.lineHeight;
      const totalH = lines.length * lineH;
      if (mouseX >= textObj.x - 30 && mouseX <= textObj.x + 800 && mouseY >= textObj.y - 20 && mouseY <= textObj.y + totalH + 20) {
        hit = textObj.id;
      }
    }

    const inset = state.elements.inset_frame;
    if (!hit && inset && inset.visible) {
      const dist = Math.hypot(mouseX - inset.x, mouseY - inset.y);
      if (dist <= inset.size / 2) hit = inset.id;
    }

    const handle = state.elements.brand_handle;
    if (!hit && handle && handle.visible) {
      if (Math.abs(mouseX - handle.x) < 150 && Math.abs(mouseY - handle.y) < 30) hit = handle.id;
    }

    const swipe = state.elements.brand_swipe;
    if (!hit && swipe && swipe.visible) {
      if (Math.abs(mouseX - (swipe.x - 80)) < 120 && Math.abs(mouseY - swipe.y) < 30) hit = swipe.id;
    }

    if (!hit) {
      Object.values(state.elements).forEach((el) => {
        if (el.type === 'divider' && el.visible) {
          if (mouseX >= el.x - 20 && mouseX <= el.x + el.width + 20 && Math.abs(mouseY - el.y) < 20) {
            hit = el.id;
          }
        }
      });
    }

    if (hit) {
      isDragging = true;
      state.selectedLayerId = hit;
      const target = state.elements[hit];
      dragOffset.x = mouseX - target.x;
      dragOffset.y = mouseY - target.y;
      syncControlsWithSelectedLayer();
      updateUndoRedoUI();
    } else {
      state.selectedLayerId = null;
      syncControlsWithSelectedLayer();
      updateUndoRedoUI();
    }
  });

  canvas.addEventListener('mousemove', (e) => {
    if (!isDragging || !state.selectedLayerId) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mouseX = (e.clientX - rect.left) * scaleX;
    const mouseY = (e.clientY - rect.top) * scaleY;

    const target = state.elements[state.selectedLayerId];
    if (target) {
      target.x = Math.round(mouseX - dragOffset.x);
      target.y = Math.round(mouseY - dragOffset.y);
    }
  });

  window.addEventListener('mouseup', () => {
    if (isDragging) {
      isDragging = false;
      saveHistoryState();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
      e.preventDefault();
      document.getElementById('undoBtn').click();
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
      e.preventDefault();
      document.getElementById('redoBtn').click();
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      document.getElementById('deleteSelectedBtn').click();
    }
  });

  document.getElementById('undoBtn').onclick = () => {
    if (historyStep > 0) {
      historyStep--;
      state = JSON.parse(historyStack[historyStep]);
      syncControlsWithSelectedLayer();
      updateUndoRedoUI();
    }
  };

  document.getElementById('redoBtn').onclick = () => {
    if (historyStep < historyStack.length - 1) {
      historyStep++;
      state = JSON.parse(historyStack[historyStep]);
      syncControlsWithSelectedLayer();
      updateUndoRedoUI();
    }
  };

  document.getElementById('deleteSelectedBtn').onclick = () => {
    if (!state.selectedLayerId) return;
    const target = state.elements[state.selectedLayerId];
    if (target) {
      if (target.type === 'text') target.text = '';
      else if (target.type === 'divider') delete state.elements[target.id];
      else target.visible = false;

      state.selectedLayerId = null;
      syncControlsWithSelectedLayer();
      saveHistoryState();
      updateUndoRedoUI();
    }
  };

  document.getElementById('resetCanvasBtn').onclick = () => {
    state.elements.text_main.text = 'CREATING IMPACTFUL\nCULTURAL CONTENT\nFOR THE DIGITAL AGE';
    state.elements.text_main.x = 70;
    state.elements.text_main.y = 920;
    state.elements.text_main.wordHighlights = {};

    state.elements.inset_frame.visible = true;
    state.elements.inset_frame.x = 540;
    state.elements.inset_frame.y = 480;

    state.elements.brand_handle.visible = true;
    state.elements.brand_handle.x = 540;
    state.elements.brand_handle.y = 75;

    state.elements.brand_swipe.visible = true;
    state.elements.brand_swipe.x = 1010;
    state.elements.brand_swipe.y = 1280;

    syncControlsWithSelectedLayer();
    saveHistoryState();
  };

  document.getElementById('exportImageBtn').onclick = () => {
    const tempSelected = state.selectedLayerId;
    state.selectedLayerId = null;

    setTimeout(() => {
      const dataURL = canvas.toDataURL('image/png', 1.0);
      const link = document.createElement('a');
      link.download = `thedailycultureclub-${Date.now()}.png`;
      link.href = dataURL;
      link.click();
      state.selectedLayerId = tempSelected;
    }, 50);
  };

  let mediaRecorder = null;
  let recordedChunks = [];

  document.getElementById('exportVideoBtn').onclick = () => {
    const banner = document.getElementById('recordingBanner');
    const timerEl = document.getElementById('recTimer');

    banner.classList.remove('hidden');
    recordedChunks = [];
    const tempSelected = state.selectedLayerId;
    state.selectedLayerId = null;

    const stream = canvas.captureStream(30);
    mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) recordedChunks.push(e.data);
    };

    mediaRecorder.onstop = () => {
      banner.classList.add('hidden');
      state.selectedLayerId = tempSelected;
      const blob = new Blob(recordedChunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `thedailycultureclub-reel-${Date.now()}.webm`;
      a.click();
    };

    mediaRecorder.start();
    let seconds = 0;
    const interval = setInterval(() => {
      seconds++;
      timerEl.innerText = `${seconds}s`;
      if (seconds >= 6) {
        clearInterval(interval);
        mediaRecorder.stop();
      }
    }, 1000);
  };

  resizeCanvasDisplay();
  syncControlsWithSelectedLayer();
  saveHistoryState();

  requestAnimationFrame(renderCanvas);
});
