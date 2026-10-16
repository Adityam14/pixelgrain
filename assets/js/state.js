export function createInitialState() {
  return {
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
        textAlign: 'center',
        showBg: true,
        bgColor: '#000000',
        bgOpacity: 0.8,
        bgPadding: 16,
        bgRadius: 12,
        boxWidth: 0,
        boxHeight: 0,
        wordHighlights: {}
      },
      inset_frame: {
        id: 'inset_frame',
        name: 'Inset Media Frame',
        type: 'inset',
        visible: false,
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
        text: '@rare.society.in',
        textColor: '#ffffff',
        showBg: true,
        bgColor: '#0b1324',
        bgOpacity: 0.8,
        bgPadding: 18,
        bgRadius: 18,
        fontSize: 18,
        icon: 'star',
        iconColor: '#f8fafc',
        iconSize: 18,
        customIconData: '',
        x: 540,
        y: 75
      },
      brand_swipe: {
        id: 'brand_swipe',
        name: 'Swipe Badge',
        type: 'swipe',
        visible: true,
        text: 'SWIPE FOR MORE ➔',
        textColor: '#ffffff',
        showBg: true,
        bgColor: '#0b1324',
        bgOpacity: 0.85,
        bgPadding: 12,
        bgRadius: 16,
        fontSize: 13,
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
        width: 850,
        thickness: 4,
        color: '#f43f5e',
        opacity: 1.0,
        style: 'solid'
      }
    }
  };
}

export function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16) || 0;
  const g = parseInt(hex.slice(3, 5), 16) || 0;
  const b = parseInt(hex.slice(5, 7), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function saveHistoryState(app) {
  if (app.historyStep < app.historyStack.length - 1) {
    app.historyStack = app.historyStack.slice(0, app.historyStep + 1);
  }

  app.historyStack.push(JSON.stringify(app.state));
  if (app.historyStack.length > 30) app.historyStack.shift();
  app.historyStep = app.historyStack.length - 1;
  updateUndoRedoUI(app);
}

export function updateUndoRedoUI(app) {
  const undoBtn = document.getElementById('undoBtn');
  const redoBtn = document.getElementById('redoBtn');
  const deleteBtn = document.getElementById('deleteSelectedBtn');

  if (undoBtn) undoBtn.disabled = app.historyStep <= 0;
  if (redoBtn) redoBtn.disabled = app.historyStep >= app.historyStack.length - 1;
  if (deleteBtn) deleteBtn.disabled = !app.state.selectedLayerId || !app.state.elements[app.state.selectedLayerId];

  renderLayerChips(app);
}

export function renderLayerChips(app) {
  const container = document.getElementById('layerListContainer');
  if (!container) return;

  container.innerHTML = '';

  Object.values(app.state.elements).forEach((el) => {
    if (el.visible === false) return;

    const chip = document.createElement('button');
    const isActive = app.state.selectedLayerId === el.id;

    chip.className = `px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap border transition flex items-center gap-1.5 ${
      isActive ? 'border-rose-500 bg-rose-500/20 text-rose-300' : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700'
    }`;

    chip.innerHTML = `<span>${el.name}</span>`;
    chip.onclick = () => {
      app.state.selectedLayerId = el.id;
      syncControlsWithSelectedLayer(app);
      updateUndoRedoUI(app);
    };

    container.appendChild(chip);
  });
}

export function getActiveTextLayer(app) {
  if (app.state.selectedLayerId && app.state.elements[app.state.selectedLayerId]?.type === 'text') {
    return app.state.elements[app.state.selectedLayerId];
  }

  const firstText = Object.values(app.state.elements).find((el) => el.type === 'text');
  return firstText || app.state.elements.text_main || null;
}

export function getTextBoxMetrics(ctx, layer) {
  const safeText = (layer.text || '').trim() || 'Text';
  const rawLines = safeText.split(/\n/);
  const padding = layer.bgPadding || 16;
  const lineHeight = (layer.fontSize || 54) * (layer.lineHeight || 1.25);
  const explicitWidth = layer.boxWidth && layer.boxWidth > 0 ? layer.boxWidth : null;
  const wrapLimit = explicitWidth ? Math.max(180, explicitWidth - padding * 2) : 900;
  const wrappedLines = [];

  rawLines.forEach((rawLine) => {
    const words = rawLine ? rawLine.split(/\s+/) : [''];
    let current = '';

    words.forEach((word) => {
      if (!word) return;
      const candidate = current ? `${current} ${word}` : word;

      if (!current) {
        current = word;
      } else if (ctx.measureText(candidate).width <= wrapLimit) {
        current = candidate;
      } else {
        wrappedLines.push(current);
        current = word;
      }
    });

    if (current) wrappedLines.push(current);
  });

  let maxWidth = 180;
  wrappedLines.forEach((line) => {
    maxWidth = Math.max(maxWidth, ctx.measureText(line).width + padding * 2);
  });

  const width = Math.max(180, explicitWidth || maxWidth);
  const height = Math.max(60, (wrappedLines.length || 1) * lineHeight + padding * 2, layer.boxHeight || 0);

  return {
    lines: wrappedLines.length ? wrappedLines : ['Text'],
    width,
    height,
    pad: padding,
    lineHeight
  };
}

export function syncControlsWithSelectedLayer(app) {
  const text = getActiveTextLayer(app) || app.state.elements.text_main;
  if (text) {
    const mainTextInput = document.getElementById('mainTextInput');
    const fontFamilySelect = document.getElementById('fontFamilySelect');
    const fontSize = document.getElementById('fontSize');
    const lineHeight = document.getElementById('lineHeight');
    const textColorPicker = document.getElementById('textColorPicker');
    const textBgToggle = document.getElementById('textBgToggle');
    const textBgColorPicker = document.getElementById('textBgColorPicker');
    const textBgOpacity = document.getElementById('textBgOpacity');
    const textBgPadding = document.getElementById('textBgPadding');
    const textBgRadius = document.getElementById('textBgRadius');

    if (mainTextInput) mainTextInput.value = text.text;
    if (fontFamilySelect) fontFamilySelect.value = text.fontFamily;
    if (fontSize) fontSize.value = text.fontSize;
    const fontSizeVal = document.getElementById('fontSizeVal');
    if (fontSizeVal) fontSizeVal.innerText = `${text.fontSize}px`;
    if (lineHeight) lineHeight.value = text.lineHeight;
    const lineHeightVal = document.getElementById('lineHeightVal');
    if (lineHeightVal) lineHeightVal.innerText = text.lineHeight.toFixed(2);
    if (textColorPicker) textColorPicker.value = text.textColor;
    if (textBgToggle) textBgToggle.checked = text.showBg;
    if (textBgColorPicker) textBgColorPicker.value = text.bgColor;
    if (textBgOpacity) textBgOpacity.value = text.bgOpacity;
    const bgOpacityVal = document.getElementById('textBgOpacityVal');
    if (bgOpacityVal) bgOpacityVal.innerText = `${Math.round(text.bgOpacity * 100)}%`;
    if (textBgPadding) textBgPadding.value = text.bgPadding;
    const bgPaddingVal = document.getElementById('textBgPaddingVal');
    if (bgPaddingVal) bgPaddingVal.innerText = `${text.bgPadding}px`;
    if (textBgRadius) textBgRadius.value = text.bgRadius;
    const bgRadiusVal = document.getElementById('textBgRadiusVal');
    if (bgRadiusVal) bgRadiusVal.innerText = `${text.bgRadius}px`;

    document.querySelectorAll('.align-btn').forEach((btn) => {
      const isActive = btn.dataset.align === (text.textAlign || 'center');
      btn.classList.toggle('bg-rose-500/20', isActive);
      btn.classList.toggle('border-rose-500', isActive);
      btn.classList.toggle('text-rose-300', isActive);
      btn.classList.toggle('text-slate-300', !isActive);
    });

    updateWordHighlightPills(app);
  }

  const activeEl = app.state.elements[app.state.selectedLayerId];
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
  } else if (divInspector) {
    divInspector.classList.add('hidden');
  }

  const handleEl = app.state.elements.brand_handle;
  const swipeEl = app.state.elements.brand_swipe;

  if (handleEl) {
    const showHandleToggle = document.getElementById('showHandleToggle');
    const handleInput = document.getElementById('handleInput');
    const handleTextColor = document.getElementById('handleTextColor');
    const handleBgToggle = document.getElementById('handleBgToggle');
    const handleBgColor = document.getElementById('handleBgColor');
    const handleBgOpacity = document.getElementById('handleBgOpacity');
    const handleBgPadding = document.getElementById('handleBgPadding');
    const handleBgRadius = document.getElementById('handleBgRadius');
    const handleFontSize = document.getElementById('handleFontSize');
    const handleIconSelect = document.getElementById('handleIconSelect');
    const handleIconColor = document.getElementById('handleIconColor');
    const handleIconSize = document.getElementById('handleIconSize');

    if (showHandleToggle) showHandleToggle.checked = handleEl.visible;
    if (handleInput) handleInput.value = handleEl.text;
    if (handleTextColor) handleTextColor.value = handleEl.textColor;
    if (handleBgToggle) handleBgToggle.checked = handleEl.showBg;
    if (handleBgColor) handleBgColor.value = handleEl.bgColor;
    if (handleBgOpacity) handleBgOpacity.value = handleEl.bgOpacity;
    if (handleBgPadding) handleBgPadding.value = handleEl.bgPadding;
    if (handleBgRadius) handleBgRadius.value = handleEl.bgRadius;
    if (handleFontSize) handleFontSize.value = handleEl.fontSize;
    if (handleIconSelect) handleIconSelect.value = handleEl.icon || 'star';
    if (handleIconColor) handleIconColor.value = handleEl.iconColor || '#ffffff';
    if (handleIconSize) handleIconSize.value = handleEl.iconSize || 18;

    const handleBgOpacityVal = document.getElementById('handleBgOpacityVal');
    const handleBgPaddingVal = document.getElementById('handleBgPaddingVal');
    const handleBgRadiusVal = document.getElementById('handleBgRadiusVal');
    const handleFontSizeVal = document.getElementById('handleFontSizeVal');
    const handleIconSizeVal = document.getElementById('handleIconSizeVal');
    if (handleBgOpacityVal) handleBgOpacityVal.innerText = `${Math.round(handleEl.bgOpacity * 100)}%`;
    if (handleBgPaddingVal) handleBgPaddingVal.innerText = `${handleEl.bgPadding}px`;
    if (handleBgRadiusVal) handleBgRadiusVal.innerText = `${handleEl.bgRadius}px`;
    if (handleFontSizeVal) handleFontSizeVal.innerText = `${handleEl.fontSize}px`;
    if (handleIconSizeVal) handleIconSizeVal.innerText = `${handleEl.iconSize || 18}px`;
  }

  if (swipeEl) {
    const showSwipeToggle = document.getElementById('showSwipeToggle');
    const swipeTextInput = document.getElementById('swipeTextInput');
    const swipeTextColor = document.getElementById('swipeTextColor');
    const swipeBgToggle = document.getElementById('swipeBgToggle');
    const swipeBgColor = document.getElementById('swipeBgColor');
    const swipeBgOpacity = document.getElementById('swipeBgOpacity');
    const swipeBgPadding = document.getElementById('swipeBgPadding');
    const swipeBgRadius = document.getElementById('swipeBgRadius');
    const swipeFontSize = document.getElementById('swipeFontSize');

    if (showSwipeToggle) showSwipeToggle.checked = swipeEl.visible;
    if (swipeTextInput) swipeTextInput.value = swipeEl.text;
    if (swipeTextColor) swipeTextColor.value = swipeEl.textColor;
    if (swipeBgToggle) swipeBgToggle.checked = swipeEl.showBg;
    if (swipeBgColor) swipeBgColor.value = swipeEl.bgColor;
    if (swipeBgOpacity) swipeBgOpacity.value = swipeEl.bgOpacity;
    if (swipeBgPadding) swipeBgPadding.value = swipeEl.bgPadding;
    if (swipeBgRadius) swipeBgRadius.value = swipeEl.bgRadius;
    if (swipeFontSize) swipeFontSize.value = swipeEl.fontSize;

    const swipeBgOpacityVal = document.getElementById('swipeBgOpacityVal');
    const swipeBgPaddingVal = document.getElementById('swipeBgPaddingVal');
    const swipeBgRadiusVal = document.getElementById('swipeBgRadiusVal');
    const swipeFontSizeVal = document.getElementById('swipeFontSizeVal');
    if (swipeBgOpacityVal) swipeBgOpacityVal.innerText = `${Math.round(swipeEl.bgOpacity * 100)}%`;
    if (swipeBgPaddingVal) swipeBgPaddingVal.innerText = `${swipeEl.bgPadding}px`;
    if (swipeBgRadiusVal) swipeBgRadiusVal.innerText = `${swipeEl.bgRadius}px`;
    if (swipeFontSizeVal) swipeFontSizeVal.innerText = `${swipeEl.fontSize}px`;
  }
}

export function updateWordHighlightPills(app) {
  const container = document.getElementById('wordHighlightPills');
  if (!container) return;

  container.innerHTML = '';
  const text = getActiveTextLayer(app) || app.state.elements.text_main;
  if (!text || text.type !== 'text') return;

  const words = text.text.split(/\s+/).filter((word) => word.trim().length > 0);

  words.forEach((word) => {
    const cleanWord = word.replace(/[^a-zA-Z0-9]/g, '');
    const pill = document.createElement('button');
    const isHighlighted = text.wordHighlights[cleanWord] || text.wordHighlights[word];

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
        delete text.wordHighlights[cleanWord];
        delete text.wordHighlights[word];
      } else {
        text.wordHighlights[cleanWord] = colorPicker.value;
      }
      saveHistoryState(app);
      updateWordHighlightPills(app);
    };

    container.appendChild(pill);
  });
}
