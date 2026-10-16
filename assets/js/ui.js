import { getActiveTextLayer, getTextBoxMetrics, saveHistoryState, syncControlsWithSelectedLayer, updateUndoRedoUI, updateWordHighlightPills } from './state.js';
import { exportCanvasImage, exportCanvasVideo } from './export.js';
import { resizeCanvasDisplay } from './render.js';

export function bindUiEvents(app) {
  const { canvas } = app;

  const clampZoom = (value) => Math.min(2.2, Math.max(0.75, value));

  const getCanvasPointFromEvent = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY
    };
  };

  const getPointerDistance = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

  const getTextBoxBounds = (layer) => {
    if (!layer || layer.type !== 'text') return null;
    const ctx = app.ctx;
    ctx.save();
    ctx.font = `800 ${layer.fontSize || 54}px '${layer.fontFamily || 'Inter'}', sans-serif`;
    const measured = getTextBoxMetrics(ctx, layer);
    const width = Math.max(layer.boxWidth || 0, measured.width);
    const height = Math.max(layer.boxHeight || 0, measured.height);
    ctx.restore();
    return {
      x: layer.x,
      y: layer.y,
      w: Math.max(140, width),
      h: Math.max(70, height)
    };
  };

  const getResizeHandle = (bounds, x, y) => {
    if (!bounds) return null;
    const handles = {
      nw: { x: bounds.x, y: bounds.y },
      n: { x: bounds.x + bounds.w / 2, y: bounds.y },
      ne: { x: bounds.x + bounds.w, y: bounds.y },
      w: { x: bounds.x, y: bounds.y + bounds.h / 2 },
      e: { x: bounds.x + bounds.w, y: bounds.y + bounds.h / 2 },
      sw: { x: bounds.x, y: bounds.y + bounds.h },
      s: { x: bounds.x + bounds.w / 2, y: bounds.y + bounds.h },
      se: { x: bounds.x + bounds.w, y: bounds.y + bounds.h }
    };

    let hit = null;
    Object.entries(handles).forEach(([name, point]) => {
      if (Math.hypot(x - point.x, y - point.y) <= 14) {
        hit = name;
      }
    });
    return hit;
  };

  const updateZoom = (nextZoom) => {
    app.zoom = clampZoom(nextZoom);
    resizeCanvasDisplay(app);
  };

  document.getElementById('zoomInBtn').addEventListener('click', () => updateZoom(app.zoom + 0.15));
  document.getElementById('zoomOutBtn').addEventListener('click', () => updateZoom(app.zoom - 0.15));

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

      app.state.canvasWidth = parseInt(btn.dataset.w, 10);
      app.state.canvasHeight = parseInt(btn.dataset.h, 10);
      document.getElementById('customWidthInput').value = app.state.canvasWidth;
      document.getElementById('customHeightInput').value = app.state.canvasHeight;

      resizeCanvasDisplay(app);
      saveHistoryState(app);
    });
  });

  document.getElementById('applyCustomDimBtn').addEventListener('click', () => {
    const w = parseInt(document.getElementById('customWidthInput').value, 10);
    const h = parseInt(document.getElementById('customHeightInput').value, 10);
    if (w >= 300 && h >= 300) {
      app.state.canvasWidth = w;
      app.state.canvasHeight = h;
      resizeCanvasDisplay(app);
      saveHistoryState(app);
    }
  });

  document.getElementById('bgColorPicker').addEventListener('input', (e) => {
    app.state.bgColor = e.target.value;
    document.getElementById('bgColorHex').innerText = e.target.value;
    saveHistoryState(app);
  });

  document.getElementById('overlayOpacity').addEventListener('input', (e) => {
    app.state.overlayOpacity = parseFloat(e.target.value);
    document.getElementById('overlayOpacityVal').innerText = `${Math.round(app.state.overlayOpacity * 100)}%`;
    saveHistoryState(app);
  });

  document.getElementById('bgMediaInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (file.type.startsWith('video/')) {
      app.isBgVideo = true;
      app.bgVideo.src = url;
      app.bgVideo.load();
      app.bgVideo.play().catch((err) => console.log(err));
    } else {
      app.isBgVideo = false;
      app.bgImage = new Image();
      app.bgImage.src = url;
    }
    saveHistoryState(app);
  });

  document.getElementById('clearBgMediaBtn').addEventListener('click', () => {
    app.bgImage = null;
    app.isBgVideo = false;
    app.bgVideo.pause();
    app.bgVideo.src = '';
    saveHistoryState(app);
  });

  document.getElementById('insetMediaInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (file.type.startsWith('video/')) {
      app.isInsetVideo = true;
      app.insetVideo.src = url;
      app.insetVideo.load();
      app.insetVideo.play().catch((err) => console.log(err));
    } else {
      app.isInsetVideo = false;
      app.insetImage = new Image();
      app.insetImage.src = url;
    }
    app.state.elements.inset_frame.visible = true;
    document.getElementById('toggleInsetToggle').checked = true;
    saveHistoryState(app);
  });

  document.getElementById('toggleInsetToggle').addEventListener('change', (e) => {
    app.state.elements.inset_frame.visible = e.target.checked;
    saveHistoryState(app);
  });

  document.querySelectorAll('.inset-shape-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.inset-shape-btn').forEach((b) => {
        b.classList.remove('border-amber-500', 'bg-amber-500/10', 'text-amber-300');
        b.classList.add('border-slate-800', 'bg-slate-800', 'text-slate-300');
      });
      btn.classList.add('border-amber-500', 'bg-amber-500/10', 'text-amber-300');
      app.state.elements.inset_frame.shape = btn.dataset.shape;
      saveHistoryState(app);
    });
  });

  document.getElementById('insetSize').addEventListener('input', (e) => {
    app.state.elements.inset_frame.size = parseInt(e.target.value, 10);
    document.getElementById('insetSizeVal').innerText = `${e.target.value}px`;
    saveHistoryState(app);
  });

  document.getElementById('insetZoom').addEventListener('input', (e) => {
    app.state.elements.inset_frame.zoom = parseFloat(e.target.value);
    document.getElementById('insetZoomVal').innerText = `${parseFloat(e.target.value).toFixed(2)}x`;
    saveHistoryState(app);
  });

  document.getElementById('insetPanX').addEventListener('input', (e) => {
    app.state.elements.inset_frame.panX = parseInt(e.target.value, 10);
    saveHistoryState(app);
  });

  document.getElementById('insetPanY').addEventListener('input', (e) => {
    app.state.elements.inset_frame.panY = parseInt(e.target.value, 10);
    saveHistoryState(app);
  });

  document.getElementById('insetBorderColor').addEventListener('input', (e) => {
    app.state.elements.inset_frame.borderColor = e.target.value;
    saveHistoryState(app);
  });

  document.getElementById('mainTextInput').addEventListener('input', (e) => {
    const activeText = getActiveTextLayer(app) || app.state.elements.text_main;
    if (activeText) activeText.text = e.target.value;
    updateWordHighlightPills(app);
    saveHistoryState(app);
  });

  document.getElementById('fontFamilySelect').addEventListener('change', (e) => {
    const activeText = getActiveTextLayer(app) || app.state.elements.text_main;
    if (activeText) activeText.fontFamily = e.target.value;
    saveHistoryState(app);
  });

  document.getElementById('fontSize').addEventListener('input', (e) => {
    const activeText = getActiveTextLayer(app) || app.state.elements.text_main;
    if (activeText) activeText.fontSize = parseInt(e.target.value, 10);
    document.getElementById('fontSizeVal').innerText = `${e.target.value}px`;
    saveHistoryState(app);
  });

  document.getElementById('lineHeight').addEventListener('input', (e) => {
    const activeText = getActiveTextLayer(app) || app.state.elements.text_main;
    if (activeText) activeText.lineHeight = parseFloat(e.target.value);
    document.getElementById('lineHeightVal').innerText = parseFloat(e.target.value).toFixed(2);
    saveHistoryState(app);
  });

  document.getElementById('textColorPicker').addEventListener('input', (e) => {
    const activeText = getActiveTextLayer(app) || app.state.elements.text_main;
    if (activeText) activeText.textColor = e.target.value;
    saveHistoryState(app);
  });

  document.getElementById('textBgToggle').addEventListener('change', (e) => {
    const activeText = getActiveTextLayer(app) || app.state.elements.text_main;
    if (activeText) activeText.showBg = e.target.checked;
    saveHistoryState(app);
  });

  document.getElementById('textBgColorPicker').addEventListener('input', (e) => {
    const activeText = getActiveTextLayer(app) || app.state.elements.text_main;
    if (activeText) activeText.bgColor = e.target.value;
    saveHistoryState(app);
  });

  document.getElementById('textBgOpacity').addEventListener('input', (e) => {
    const activeText = getActiveTextLayer(app) || app.state.elements.text_main;
    if (activeText) activeText.bgOpacity = parseFloat(e.target.value);
    document.getElementById('textBgOpacityVal').innerText = `${Math.round(e.target.value * 100)}%`;
    saveHistoryState(app);
  });

  document.getElementById('textBgPadding').addEventListener('input', (e) => {
    const activeText = getActiveTextLayer(app) || app.state.elements.text_main;
    if (activeText) activeText.bgPadding = parseInt(e.target.value, 10);
    document.getElementById('textBgPaddingVal').innerText = `${e.target.value}px`;
    saveHistoryState(app);
  });

  document.getElementById('textBgRadius').addEventListener('input', (e) => {
    const activeText = getActiveTextLayer(app) || app.state.elements.text_main;
    if (activeText) activeText.bgRadius = parseInt(e.target.value, 10);
    document.getElementById('textBgRadiusVal').innerText = `${e.target.value}px`;
    saveHistoryState(app);
  });

  document.getElementById('showHandleToggle').addEventListener('change', (e) => {
    app.state.elements.brand_handle.visible = e.target.checked;
    saveHistoryState(app);
  });

  document.getElementById('handleInput').addEventListener('input', (e) => {
    app.state.elements.brand_handle.text = e.target.value;
    saveHistoryState(app);
  });

  document.getElementById('handleIconSelect').addEventListener('change', (e) => {
    app.state.elements.brand_handle.icon = e.target.value;
    if (e.target.value !== 'custom') {
      app.state.elements.brand_handle.customIconData = '';
    }
    saveHistoryState(app);
  });

  document.getElementById('handleIconUpload').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      app.state.elements.brand_handle.customIconData = reader.result;
      app.state.elements.brand_handle.icon = 'custom';
      document.getElementById('handleIconSelect').value = 'custom';
      saveHistoryState(app);
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('handleIconColor').addEventListener('input', (e) => {
    app.state.elements.brand_handle.iconColor = e.target.value;
    saveHistoryState(app);
  });

  document.getElementById('handleIconSize').addEventListener('input', (e) => {
    app.state.elements.brand_handle.iconSize = parseInt(e.target.value, 10);
    document.getElementById('handleIconSizeVal').innerText = `${e.target.value}px`;
    saveHistoryState(app);
  });

  document.getElementById('handleTextColor').addEventListener('input', (e) => {
    app.state.elements.brand_handle.textColor = e.target.value;
    saveHistoryState(app);
  });

  document.getElementById('handleBgToggle').addEventListener('change', (e) => {
    app.state.elements.brand_handle.showBg = e.target.checked;
    saveHistoryState(app);
  });

  document.getElementById('handleBgColor').addEventListener('input', (e) => {
    app.state.elements.brand_handle.bgColor = e.target.value;
    saveHistoryState(app);
  });

  document.getElementById('handleBgOpacity').addEventListener('input', (e) => {
    app.state.elements.brand_handle.bgOpacity = parseFloat(e.target.value);
    document.getElementById('handleBgOpacityVal').innerText = `${Math.round(e.target.value * 100)}%`;
    saveHistoryState(app);
  });

  document.getElementById('handleBgPadding').addEventListener('input', (e) => {
    app.state.elements.brand_handle.bgPadding = parseInt(e.target.value, 10);
    document.getElementById('handleBgPaddingVal').innerText = `${e.target.value}px`;
    saveHistoryState(app);
  });

  document.getElementById('handleBgRadius').addEventListener('input', (e) => {
    app.state.elements.brand_handle.bgRadius = parseInt(e.target.value, 10);
    document.getElementById('handleBgRadiusVal').innerText = `${e.target.value}px`;
    saveHistoryState(app);
  });

  document.getElementById('handleFontSize').addEventListener('input', (e) => {
    app.state.elements.brand_handle.fontSize = parseInt(e.target.value, 10);
    document.getElementById('handleFontSizeVal').innerText = `${e.target.value}px`;
    saveHistoryState(app);
  });

  document.getElementById('showSwipeToggle').addEventListener('change', (e) => {
    app.state.elements.brand_swipe.visible = e.target.checked;
    saveHistoryState(app);
  });

  document.getElementById('swipeTextInput').addEventListener('input', (e) => {
    app.state.elements.brand_swipe.text = e.target.value;
    saveHistoryState(app);
  });

  document.getElementById('swipeTextColor').addEventListener('input', (e) => {
    app.state.elements.brand_swipe.textColor = e.target.value;
    saveHistoryState(app);
  });

  document.getElementById('swipeBgToggle').addEventListener('change', (e) => {
    app.state.elements.brand_swipe.showBg = e.target.checked;
    saveHistoryState(app);
  });

  document.getElementById('swipeBgColor').addEventListener('input', (e) => {
    app.state.elements.brand_swipe.bgColor = e.target.value;
    saveHistoryState(app);
  });

  document.getElementById('swipeBgOpacity').addEventListener('input', (e) => {
    app.state.elements.brand_swipe.bgOpacity = parseFloat(e.target.value);
    document.getElementById('swipeBgOpacityVal').innerText = `${Math.round(e.target.value * 100)}%`;
    saveHistoryState(app);
  });

  document.getElementById('swipeBgPadding').addEventListener('input', (e) => {
    app.state.elements.brand_swipe.bgPadding = parseInt(e.target.value, 10);
    document.getElementById('swipeBgPaddingVal').innerText = `${e.target.value}px`;
    saveHistoryState(app);
  });

  document.getElementById('swipeBgRadius').addEventListener('input', (e) => {
    app.state.elements.brand_swipe.bgRadius = parseInt(e.target.value, 10);
    document.getElementById('swipeBgRadiusVal').innerText = `${e.target.value}px`;
    saveHistoryState(app);
  });

  document.getElementById('swipeFontSize').addEventListener('input', (e) => {
    app.state.elements.brand_swipe.fontSize = parseInt(e.target.value, 10);
    document.getElementById('swipeFontSizeVal').innerText = `${e.target.value}px`;
    saveHistoryState(app);
  });

  document.getElementById('addDividerBtn').addEventListener('click', () => {
    app.dividerCounter++;
    const newId = `divider_${Date.now()}`;
    app.state.elements[newId] = {
      id: newId,
      name: `Divider ${app.dividerCounter}`,
      type: 'divider',
      visible: true,
      x: 70,
      y: 800 + app.dividerCounter * 20,
      width: 140,
      thickness: 4,
      color: '#f43f5e',
      opacity: 1.0,
      style: 'solid'
    };
    app.state.selectedLayerId = newId;
    syncControlsWithSelectedLayer(app);
    saveHistoryState(app);
  });

  document.getElementById('divWidth').addEventListener('input', (e) => {
    const el = app.state.elements[app.state.selectedLayerId];
    if (el && el.type === 'divider') {
      el.width = parseInt(e.target.value, 10);
      document.getElementById('divWidthVal').innerText = `${e.target.value}px`;
      saveHistoryState(app);
    }
  });

  document.getElementById('divThickness').addEventListener('input', (e) => {
    const el = app.state.elements[app.state.selectedLayerId];
    if (el && el.type === 'divider') {
      el.thickness = parseInt(e.target.value, 10);
      document.getElementById('divThicknessVal').innerText = `${e.target.value}px`;
      saveHistoryState(app);
    }
  });

  document.getElementById('divStyleSelect').addEventListener('change', (e) => {
    const el = app.state.elements[app.state.selectedLayerId];
    if (el && el.type === 'divider') {
      el.style = e.target.value;
      saveHistoryState(app);
    }
  });

  document.getElementById('divColorPicker').addEventListener('input', (e) => {
    const el = app.state.elements[app.state.selectedLayerId];
    if (el && el.type === 'divider') {
      el.color = e.target.value;
      saveHistoryState(app);
    }
  });

  document.getElementById('divOpacity').addEventListener('input', (e) => {
    const el = app.state.elements[app.state.selectedLayerId];
    if (el && el.type === 'divider') {
      el.opacity = parseFloat(e.target.value);
      document.getElementById('divOpacityVal').innerText = `${Math.round(e.target.value * 100)}%`;
      saveHistoryState(app);
    }
  });

  document.getElementById('deleteActiveDividerBtn').addEventListener('click', () => {
    document.getElementById('deleteSelectedBtn').click();
  });

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    app.activePointers.set(e.pointerId, e);

    if (app.activePointers.size === 2) {
      const [first, second] = [...app.activePointers.values()];
      app.isPinching = true;
      app.isDragging = false;
      app.pinchStartDistance = getPointerDistance(first, second);
      app.pinchStartZoom = app.zoom;
      return;
    }

    const point = getCanvasPointFromEvent(e);
    const mouseX = point.x;
    const mouseY = point.y;

    let hit = null;
    let resizeHandle = null;

    Object.values(app.state.elements).forEach((el) => {
      if (el.type === 'text') {
        const bounds = getTextBoxBounds(el);
        if (!bounds) return;
        if (mouseX >= bounds.x && mouseX <= bounds.x + bounds.w && mouseY >= bounds.y && mouseY <= bounds.y + bounds.h) {
          hit = el.id;
        }
        if (hit === el.id) {
          resizeHandle = getResizeHandle(bounds, mouseX, mouseY);
        }
      }
    });

    const inset = app.state.elements.inset_frame;
    if (!hit && inset && inset.visible) {
      const dist = Math.hypot(mouseX - inset.x, mouseY - inset.y);
      if (dist <= inset.size / 2) hit = inset.id;
    }

    const handle = app.state.elements.brand_handle;
    if (!hit && handle && handle.visible) {
      if (Math.abs(mouseX - handle.x) < 150 && Math.abs(mouseY - handle.y) < 30) hit = handle.id;
    }

    const swipe = app.state.elements.brand_swipe;
    if (!hit && swipe && swipe.visible) {
      if (Math.abs(mouseX - (swipe.x - 80)) < 120 && Math.abs(mouseY - swipe.y) < 30) hit = swipe.id;
    }

    if (!hit) {
      Object.values(app.state.elements).forEach((el) => {
        if (el.type === 'divider' && el.visible) {
          if (mouseX >= el.x - 20 && mouseX <= el.x + el.width + 20 && Math.abs(mouseY - el.y) < 20) {
            hit = el.id;
          }
        }
      });
    }

    if (hit) {
      app.isDragging = true;
      app.state.selectedLayerId = hit;
      const target = app.state.elements[hit];
      if (target && target.type === 'text') {
        if (resizeHandle) {
          app.resizeInfo = {
            id: hit,
            handle: resizeHandle,
            startX: mouseX,
            startY: mouseY,
            startBounds: getTextBoxBounds(target)
          };
        } else {
          app.dragOffset.x = mouseX - target.x;
          app.dragOffset.y = mouseY - target.y;
        }
      } else {
        app.dragOffset.x = mouseX - target.x;
        app.dragOffset.y = mouseY - target.y;
      }
      syncControlsWithSelectedLayer(app);
      updateUndoRedoUI(app);
    } else {
      app.state.selectedLayerId = null;
      syncControlsWithSelectedLayer(app);
      updateUndoRedoUI(app);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (app.activePointers.has(e.pointerId)) {
      app.activePointers.set(e.pointerId, e);
    }

    if (app.activePointers.size === 2 && app.isPinching) {
      const [first, second] = [...app.activePointers.values()];
      const nextDistance = getPointerDistance(first, second);
      if (nextDistance > 0) {
        const nextZoom = app.pinchStartZoom * (nextDistance / app.pinchStartDistance);
        updateZoom(nextZoom);
      }
      return;
    }

    if (!app.isDragging || !app.state.selectedLayerId) return;
    const point = getCanvasPointFromEvent(e);
    const target = app.state.elements[app.state.selectedLayerId];

    if (target && target.type === 'text' && app.resizeInfo && app.resizeInfo.id === target.id) {
      const startBounds = app.resizeInfo.startBounds;
      const dx = point.x - app.resizeInfo.startX;
      const dy = point.y - app.resizeInfo.startY;
      let nextX = startBounds.x;
      let nextY = startBounds.y;
      let nextW = startBounds.w;
      let nextH = startBounds.h;

      if (app.resizeInfo.handle.includes('e')) nextW = Math.max(120, startBounds.w + dx);
      if (app.resizeInfo.handle.includes('s')) nextH = Math.max(70, startBounds.h + dy);
      if (app.resizeInfo.handle.includes('w')) {
        nextX = startBounds.x + dx;
        nextW = Math.max(120, startBounds.w - dx);
      }
      if (app.resizeInfo.handle.includes('n')) {
        nextY = startBounds.y + dy;
        nextH = Math.max(70, startBounds.h - dy);
      }

      target.x = Math.round(nextX);
      target.y = Math.round(nextY);
      target.boxWidth = Math.round(nextW);
      target.boxHeight = Math.round(nextH);
      return;
    }

    if (target) {
      target.x = Math.round(point.x - app.dragOffset.x);
      target.y = Math.round(point.y - app.dragOffset.y);
    }
  });

  const endPointerInteraction = () => {
    if (app.isDragging || app.isPinching) {
      app.isDragging = false;
      app.isPinching = false;
      app.resizeInfo = null;
      app.pinchStartDistance = 0;
      app.pinchStartZoom = app.zoom;
      saveHistoryState(app);
    }
    app.activePointers.clear();
  };

  canvas.addEventListener('pointerup', endPointerInteraction);
  canvas.addEventListener('pointercancel', endPointerInteraction);
  window.addEventListener('pointerup', endPointerInteraction);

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
    if (app.historyStep > 0) {
      app.historyStep--;
      app.state = JSON.parse(app.historyStack[app.historyStep]);
      syncControlsWithSelectedLayer(app);
      updateUndoRedoUI(app);
    }
  };

  document.getElementById('redoBtn').onclick = () => {
    if (app.historyStep < app.historyStack.length - 1) {
      app.historyStep++;
      app.state = JSON.parse(app.historyStack[app.historyStep]);
      syncControlsWithSelectedLayer(app);
      updateUndoRedoUI(app);
    }
  };

  document.getElementById('deleteSelectedBtn').onclick = () => {
    if (!app.state.selectedLayerId) return;
    const target = app.state.elements[app.state.selectedLayerId];
    if (target) {
      if (target.type === 'text') {
        delete app.state.elements[target.id];
        if (!Object.values(app.state.elements).some((el) => el.type === 'text')) {
          app.state.elements.text_main = {
            ...app.state.elements.text_main,
            id: 'text_main',
            type: 'text',
            name: 'Headline Text',
            text: 'CREATING IMPACTFUL\nCULTURAL CONTENT\nFOR THE DIGITAL AGE',
            x: 70,
            y: 920,
            textAlign: 'center',
            boxWidth: 0,
            boxHeight: 0,
            wordHighlights: {}
          };
        }
      } else if (target.type === 'divider') {
        delete app.state.elements[target.id];
      } else {
        target.visible = false;
      }

      app.state.selectedLayerId = 'text_main';
      syncControlsWithSelectedLayer(app);
      saveHistoryState(app);
      updateUndoRedoUI(app);
    }
  };

  document.getElementById('addTextBoxBtn').addEventListener('click', () => {
    const textCount = Object.values(app.state.elements).filter((el) => el.type === 'text').length + 1;
    const newId = `text_box_${Date.now()}`;
    const textLayer = {
      id: newId,
      name: `Text Box ${textCount}`,
      type: 'text',
      text: 'ADD YOUR TEXT',
      x: 140,
      y: 180 + (textCount - 1) * 80,
      fontFamily: app.state.elements.text_main?.fontFamily || 'Inter',
      fontSize: 38,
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
    };

    app.state.elements[newId] = textLayer;
    app.state.selectedLayerId = newId;
    syncControlsWithSelectedLayer(app);
    saveHistoryState(app);
    updateUndoRedoUI(app);
  });

  document.querySelectorAll('.align-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const activeText = getActiveTextLayer(app) || app.state.elements.text_main;
      if (!activeText) return;
      activeText.textAlign = btn.dataset.align;
      syncControlsWithSelectedLayer(app);
      saveHistoryState(app);
    });
  });

  document.getElementById('resetCanvasBtn').onclick = () => {
    app.state.elements.text_main.text = 'CREATING IMPACTFUL\nCULTURAL CONTENT\nFOR THE DIGITAL AGE';
    app.state.elements.text_main.x = 70;
    app.state.elements.text_main.y = 920;
    app.state.elements.text_main.textAlign = 'center';
    app.state.elements.text_main.wordHighlights = {};
    app.state.elements.text_main.boxWidth = 0;
    app.state.elements.text_main.boxHeight = 0;

    app.state.elements.inset_frame.visible = false;
    app.state.elements.inset_frame.x = 540;
    app.state.elements.inset_frame.y = 480;

    app.state.elements.brand_handle.visible = true;
    app.state.elements.brand_handle.x = 540;
    app.state.elements.brand_handle.y = 75;

    app.state.elements.brand_swipe.visible = true;
    app.state.elements.brand_swipe.x = 1010;
    app.state.elements.brand_swipe.y = 1280;

    app.state.elements.divider_1.width = 850;
    app.state.elements.divider_1.y = 860;

    syncControlsWithSelectedLayer(app);
    saveHistoryState(app);
  };

  document.getElementById('exportImageBtn').addEventListener('click', () => exportCanvasImage(app));
  document.getElementById('exportVideoBtn').addEventListener('click', () => exportCanvasVideo(app));
}
