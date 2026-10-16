import { createInitialState, saveHistoryState, syncControlsWithSelectedLayer, updateUndoRedoUI } from './state.js';
import { resizeCanvasDisplay, renderCanvas } from './render.js';
import { bindUiEvents } from './ui.js';

document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('mainCanvas');
  const app = {
    canvas,
    ctx: canvas.getContext('2d'),
    bgVideo: document.createElement('video'),
    bgImage: null,
    isBgVideo: false,
    insetVideo: document.createElement('video'),
    insetImage: null,
    isInsetVideo: false,
    dividerCounter: 1,
    state: createInitialState(),
    historyStack: [],
    historyStep: -1,
    isDragging: false,
    isPinching: false,
    zoom: 1,
    dragOffset: { x: 0, y: 0 },
    resizeInfo: null,
    pinchStartDistance: 0,
    pinchStartZoom: 1,
    activePointers: new Map(),
    pendingMediaSlot: null,
    selectedMediaSlot: null,
    recordedChunks: [],
    mediaRecorder: null
  };

  const defaultTheme = {
    accent: '#5d8fd8',
    accentSoft: '#a9d4f8',
    strong: '#57b7aa',
    dark: '#071827',
    panel: '#11263b',
    panelStrong: '#16364d'
  };

  const root = document.documentElement;

  function applyTheme(theme) {
    Object.entries(theme).forEach(([key, value]) => {
      root.style.setProperty(`--brand-${key === 'accent' ? 'accent' : key === 'accentSoft' ? 'accent-soft' : key === 'strong' ? 'strong' : key === 'dark' ? 'dark' : key === 'panel' ? 'panel' : 'panel-strong'}`, value);
    });

    document.getElementById('themeAccentColor').value = theme.accent;
    document.getElementById('themeAccentSoftColor').value = theme.accentSoft;
    document.getElementById('themeStrongColor').value = theme.strong;
    document.getElementById('themeDarkColor').value = theme.dark;
    document.getElementById('themePanelColor').value = theme.panel;
  }

  const themeSettingsBtn = document.getElementById('themeSettingsBtn');
  const themeSettingsPanel = document.getElementById('themeSettingsPanel');
  const themeResetBtn = document.getElementById('themeResetBtn');

  function toggleThemePanel() {
    themeSettingsPanel.classList.toggle('hidden');
  }

  themeSettingsBtn.addEventListener('click', toggleThemePanel);

  document.addEventListener('click', (event) => {
    if (!themeSettingsPanel.contains(event.target) && !themeSettingsBtn.contains(event.target)) {
      themeSettingsPanel.classList.add('hidden');
    }
  });

  const themeInputs = {
    accent: document.getElementById('themeAccentColor'),
    accentSoft: document.getElementById('themeAccentSoftColor'),
    strong: document.getElementById('themeStrongColor'),
    dark: document.getElementById('themeDarkColor'),
    panel: document.getElementById('themePanelColor')
  };

  Object.entries(themeInputs).forEach(([key, input]) => {
    input.addEventListener('input', (e) => {
      const nextTheme = { ...defaultTheme, [key]: e.target.value };
      applyTheme(nextTheme);
    });
  });

  themeResetBtn.addEventListener('click', () => {
    applyTheme(defaultTheme);
  });

  applyTheme(defaultTheme);

  app.bgVideo.loop = true;
  app.bgVideo.muted = true;
  app.bgVideo.playsInline = true;

  app.insetVideo.loop = true;
  app.insetVideo.muted = true;
  app.insetVideo.playsInline = true;

  bindUiEvents(app);
  resizeCanvasDisplay(app);
  syncControlsWithSelectedLayer(app);
  saveHistoryState(app);
  updateUndoRedoUI(app);
  requestAnimationFrame(() => renderCanvas(app));
});
