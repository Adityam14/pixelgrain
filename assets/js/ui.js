import { saveHistoryState, syncControlsWithSelectedLayer, updateUndoRedoUI, updateWordHighlightPills } from './state.js';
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
    app.state.elements.text_main.text = e.target.value;
    updateWordHighlightPills(app);
    saveHistoryState(app);
  });

  document.getElementById('fontFamilySelect').addEventListener('change', (e) => {
    app.state.elements.text_main.fontFamily = e.target.value;
    saveHistoryState(app);
  });

  document.getElementById('fontSize').addEventListener('input', (e) => {
    app.state.elements.text_main.fontSize = parseInt(e.target.value, 10);
    document.getElementById('fontSizeVal').innerText = `${e.target.value}px`;
    saveHistoryState(app);
  });

  document.getElementById('lineHeight').addEventListener('input', (e) => {
    app.state.elements.text_main.lineHeight = parseFloat(e.target.value);
    document.getElementById('lineHeightVal').innerText = parseFloat(e.target.value).toFixed(2);
    saveHistoryState(app);
  });

  document.getElementById('textColorPicker').addEventListener('input', (e) => {
    app.state.elements.text_main.textColor = e.target.value;
    saveHistoryState(app);
  });

  document.getElementById('textBgToggle').addEventListener('change', (e) => {
    app.state.elements.text_main.showBg = e.target.checked;
    saveHistoryState(app);
  });

  document.getElementById('textBgColorPicker').addEventListener('input', (e) => {
    app.state.elements.text_main.bgColor = e.target.value;
    saveHistoryState(app);
  });

  document.getElementById('textBgOpacity').addEventListener('input', (e) => {
    app.state.elements.text_main.bgOpacity = parseFloat(e.target.value);
    document.getElementById('textBgOpacityVal').innerText = `${Math.round(e.target.value * 100)}%`;
    saveHistoryState(app);
  });

  document.getElementById('textBgPadding').addEventListener('input', (e) => {
    app.state.elements.text_main.bgPadding = parseInt(e.target.value, 10);
    document.getElementById('textBgPaddingVal').innerText = `${e.target.value}px`;
    saveHistoryState(app);
  });

  document.getElementById('textBgRadius').addEventListener('input', (e) => {
    app.state.elements.text_main.bgRadius = parseInt(e.target.value, 10);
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

    const textObj = app.state.elements.text_main;
    if (textObj && textObj.text.trim()) {
      const lines = textObj.text.split('\n');
      const lineH = textObj.fontSize * textObj.lineHeight;
      const totalH = lines.length * lineH;
      if (mouseX >= textObj.x - 30 && mouseX <= textObj.x + 800 && mouseY >= textObj.y - 20 && mouseY <= textObj.y + totalH + 20) {
        hit = textObj.id;
      }
    }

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
      app.dragOffset.x = mouseX - target.x;
      app.dragOffset.y = mouseY - target.y;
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
    if (target) {
      target.x = Math.round(point.x - app.dragOffset.x);
      target.y = Math.round(point.y - app.dragOffset.y);
    }
  });

  const endPointerInteraction = () => {
    if (app.isDragging || app.isPinching) {
      app.isDragging = false;
      app.isPinching = false;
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
      if (target.type === 'text') target.text = '';
      else if (target.type === 'divider') delete app.state.elements[target.id];
      else target.visible = false;

      app.state.selectedLayerId = null;
      syncControlsWithSelectedLayer(app);
      saveHistoryState(app);
      updateUndoRedoUI(app);
    }
  };

  document.getElementById('resetCanvasBtn').onclick = () => {
    app.state.elements.text_main.text = 'CREATING IMPACTFUL\nCULTURAL CONTENT\nFOR THE DIGITAL AGE';
    app.state.elements.text_main.x = 70;
    app.state.elements.text_main.y = 920;
    app.state.elements.text_main.wordHighlights = {};

    app.state.elements.inset_frame.visible = true;
    app.state.elements.inset_frame.x = 540;
    app.state.elements.inset_frame.y = 480;

    app.state.elements.brand_handle.visible = true;
    app.state.elements.brand_handle.x = 540;
    app.state.elements.brand_handle.y = 75;

    app.state.elements.brand_swipe.visible = true;
    app.state.elements.brand_swipe.x = 1010;
    app.state.elements.brand_swipe.y = 1280;

    syncControlsWithSelectedLayer(app);
    saveHistoryState(app);
  };

  document.getElementById('exportImageBtn').addEventListener('click', () => exportCanvasImage(app));
  document.getElementById('exportVideoBtn').addEventListener('click', () => exportCanvasVideo(app));
}
