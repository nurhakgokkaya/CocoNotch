const {
  app,
  BrowserWindow,
  clipboard,
  globalShortcut,
  ipcMain,
  Menu,
  nativeImage,
  powerSaveBlocker,
  screen,
  shell,
  Tray,
} = require('electron');
const path = require('path');
const fs = require('fs');
const { WindowsBridge } = require('./windowsBridge.cjs');

// Disable default Chromium application menu to eliminate any top-edge bar/title strip
Menu.setApplicationMenu(null);

let mainWindow = null;
let settingsWindow = null;
let volumeHudWindow = null;
let brightnessHudWindow = null;
let tray = null;
let powerBlockId = null;
let lastClipText = '';
let currentMode = 'fixed';

const SETTINGS_PATH = path.join(app.getPath('userData'), 'settings.json');
const NOTCH_WIN_W = 600;
const NOTCH_WIN_H = 420;
const HUD_WIN_W = 68;
const HUD_WIN_H = 224;
const HUD_STACK_OFFSET = 118;

const DEFAULT_NATIVE_SETTINGS = {
  edgeVolumeHud: true,
  edgeBrightnessHud: true,
  screenCaptureStealth: false,
  notchDisplayId: 'primary',
  volumeHudDisplayId: 'primary',
  volumeHudSide: 'left',
  brightnessHudDisplayId: 'primary',
  brightnessHudSide: 'right',
};

let currentSettings = { ...DEFAULT_NATIVE_SETTINGS };

function loadSavedSettingsSync() {
  try {
    if (fs.existsSync(SETTINGS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        currentSettings = { ...DEFAULT_NATIVE_SETTINGS, ...parsed };
      }
    }
  } catch {}
}

function broadcastToAllWindows(channel, payload) {
  const targets = [mainWindow, settingsWindow, volumeHudWindow, brightnessHudWindow];
  for (const win of targets) {
    if (win && !win.isDestroyed()) {
      try {
        win.webContents.send(channel, payload);
      } catch {}
    }
  }
}

const bridge = new WindowsBridge((liveState) => {
  broadcastToAllWindows('notch:live-state', liveState);
});

function stripWindowChrome(win) {
  if (process.platform !== 'win32' || !win || win.isDestroyed()) return;
  try {
    const buf = win.getNativeWindowHandle();
    const hwndStr = buf.length >= 8 ? buf.readBigInt64LE(0).toString() : String(buf.readInt32LE(0));
    bridge.stripWindowChrome(hwndStr);
  } catch {}
}

function getSortedDisplays() {
  return [...screen.getAllDisplays()].sort((a, b) => a.bounds.x - b.bounds.x || a.bounds.y - b.bounds.y);
}

function getDisplayList() {
  const primaryId = screen.getPrimaryDisplay().id;
  return getSortedDisplays().map((d, idx) => {
    const isPrimary = d.id === primaryId;
    const baseName = `Monitör ${idx + 1}`;
    return {
      id: String(d.id),
      index: idx + 1,
      label: `${baseName} · ${d.bounds.width}×${d.bounds.height}${isPrimary ? ' (Ana)' : ''}`,
      name: baseName,
      isPrimary,
      internal: Boolean(d.internal),
      bounds: { ...d.bounds },
      workArea: { ...d.workArea },
      scaleFactor: d.scaleFactor || 1,
    };
  });
}

function resolveDisplay(displayId) {
  const primary = screen.getPrimaryDisplay();
  if (!displayId || displayId === 'primary') return primary;
  const match = screen.getAllDisplays().find((d) => String(d.id) === String(displayId));
  return match || primary;
}

function positionMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const display = resolveDisplay(currentSettings.notchDisplayId);
  const { bounds } = display;
  const x = bounds.x + Math.round((bounds.width - NOTCH_WIN_W) / 2);
  const y = bounds.y;
  mainWindow.setBounds({ x, y, width: NOTCH_WIN_W, height: NOTCH_WIN_H });
  try {
    const tl = screen.dipToScreenPoint({ x: bounds.x, y: bounds.y });
    const br = screen.dipToScreenPoint({ x: bounds.x + bounds.width, y: bounds.y + bounds.height });
    bridge.setNotchBounds(tl.x, tl.y, br.x, br.y);
  } catch {}
  stripWindowChrome(mainWindow);
}

function createMainWindow() {
  const display = resolveDisplay(currentSettings.notchDisplayId);
  const { bounds } = display;

  mainWindow = new BrowserWindow({
    title: '',
    x: bounds.x + Math.round((bounds.width - NOTCH_WIN_W) / 2),
    y: bounds.y,
    width: NOTCH_WIN_W,
    height: NOTCH_WIN_H,
    transparent: true,
    frame: false,
    thickFrame: false,
    autoHideMenuBar: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    hasShadow: false,
    roundedCorners: false,
    focusable: false,
    show: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);
  mainWindow.setTitle('');
  mainWindow.on('page-title-updated', (e) => e.preventDefault());
  mainWindow.setAlwaysOnTop(true, 'screen-saver');
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  mainWindow.setIgnoreMouseEvents(true, { forward: true });
  mainWindow.setContentProtection(Boolean(currentSettings.screenCaptureStealth));

  mainWindow.once('ready-to-show', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.showInactive();
    positionMainWindow();
    setTimeout(() => stripWindowChrome(mainWindow), 450);
  });

  const distIndex = path.join(__dirname, '..', 'dist', 'index.html');
  mainWindow.loadFile(distIndex);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function getEdgeHudBounds(display, side, verticalOffset = 0) {
  const wa = display.workArea;
  const x = side === 'right' ? wa.x + wa.width - HUD_WIN_W : wa.x;
  const rawY = wa.y + Math.round((wa.height - HUD_WIN_H) / 2) + verticalOffset;
  const minY = wa.y;
  const maxY = Math.max(wa.y, wa.y + wa.height - HUD_WIN_H);
  const y = Math.max(minY, Math.min(maxY, rawY));
  return { x, y, width: HUD_WIN_W, height: HUD_WIN_H };
}

function createEdgeHudWindow(kind, bounds) {
  const win = new BrowserWindow({
    title: '',
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    transparent: true,
    frame: false,
    thickFrame: false,
    autoHideMenuBar: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    hasShadow: false,
    roundedCorners: false,
    focusable: false,
    show: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.setMenuBarVisibility(false);
  win.setTitle('');
  win.on('page-title-updated', (e) => e.preventDefault());
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.setIgnoreMouseEvents(true, { forward: true });
  win.setContentProtection(Boolean(currentSettings.screenCaptureStealth));

  win.once('ready-to-show', () => {
    if (!win || win.isDestroyed()) return;
    win.showInactive();
    stripWindowChrome(win);
    setTimeout(() => stripWindowChrome(win), 450);
  });

  const distIndex = path.join(__dirname, '..', 'dist', 'index.html');
  win.loadFile(distIndex, {
    query: { window: 'edge-hud', kind },
  });

  win.on('closed', () => {
    if (kind === 'volume' && volumeHudWindow === win) volumeHudWindow = null;
    if (kind === 'brightness' && brightnessHudWindow === win) brightnessHudWindow = null;
  });

  return win;
}

function syncEdgeHudWindows() {
  const volEnabled = currentSettings.edgeVolumeHud !== false;
  const brEnabled = currentSettings.edgeBrightnessHud !== false;
  const volSide = currentSettings.volumeHudSide === 'right' ? 'right' : 'left';
  const brSide = currentSettings.brightnessHudSide === 'left' ? 'left' : 'right';
  const volDisplay = resolveDisplay(currentSettings.volumeHudDisplayId);
  const brDisplay = resolveDisplay(currentSettings.brightnessHudDisplayId);
  const stacked = volEnabled && brEnabled && volDisplay.id === brDisplay.id && volSide === brSide;

  if (volEnabled) {
    const volBounds = getEdgeHudBounds(volDisplay, volSide, stacked ? -HUD_STACK_OFFSET : 0);
    if (!volumeHudWindow || volumeHudWindow.isDestroyed()) {
      volumeHudWindow = createEdgeHudWindow('volume', volBounds);
    } else {
      volumeHudWindow.setBounds(volBounds);
      stripWindowChrome(volumeHudWindow);
    }
  } else if (volumeHudWindow && !volumeHudWindow.isDestroyed()) {
    volumeHudWindow.close();
    volumeHudWindow = null;
  }

  if (brEnabled) {
    const brBounds = getEdgeHudBounds(brDisplay, brSide, stacked ? HUD_STACK_OFFSET : 0);
    if (!brightnessHudWindow || brightnessHudWindow.isDestroyed()) {
      brightnessHudWindow = createEdgeHudWindow('brightness', brBounds);
    } else {
      brightnessHudWindow.setBounds(brBounds);
      stripWindowChrome(brightnessHudWindow);
    }
  } else if (brightnessHudWindow && !brightnessHudWindow.isDestroyed()) {
    brightnessHudWindow.close();
    brightnessHudWindow = null;
  }
}

function openSettingsWindow(initialTab = 'modules') {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    if (settingsWindow.isMinimized()) settingsWindow.restore();
    settingsWindow.focus();
    settingsWindow.webContents.send('notch:settings-navigate', initialTab);
    return;
  }

  settingsWindow = new BrowserWindow({
    title: 'CocoNotch Ayarlar',
    width: 780,
    height: 580,
    minWidth: 680,
    minHeight: 480,
    center: true,
    frame: false,
    transparent: false,
    show: false,
    backgroundColor: '#0e1015',
    resizable: true,
    skipTaskbar: false,
    hasShadow: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: true,
    },
  });

  settingsWindow.once('ready-to-show', () => {
    if (settingsWindow && !settingsWindow.isDestroyed()) settingsWindow.show();
  });

  settingsWindow.setMenuBarVisibility(false);
  const distIndex = path.join(__dirname, '..', 'dist', 'index.html');
  settingsWindow.loadFile(distIndex, {
    query: { window: 'settings', tab: initialTab },
  });

  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
}

function buildTrayMenu() {
  const menu = Menu.buildFromTemplate([
    { label: 'CocoNotch v1.1', enabled: false },
    { type: 'separator' },
    {
      label: 'Akıllı (Pencere Gelince Gizle)',
      type: 'radio',
      checked: currentMode === 'smart',
      click: () => {
        currentMode = 'smart';
        mainWindow?.webContents.send('notch:tray-mode-change', 'smart');
      },
    },
    {
      label: 'Sabit (Hep Görünür)',
      type: 'radio',
      checked: currentMode === 'fixed',
      click: () => {
        currentMode = 'fixed';
        mainWindow?.webContents.send('notch:tray-mode-change', 'fixed');
      },
    },
    {
      label: 'Gözetleme (Peek)',
      type: 'radio',
      checked: currentMode === 'peek',
      click: () => {
        currentMode = 'peek';
        mainWindow?.webContents.send('notch:tray-mode-change', 'peek');
      },
    },
    { type: 'separator' },
    { label: 'Ekran & HUD Ayarları', click: () => openSettingsWindow('displays') },
    { label: 'Ayarları Aç', click: () => openSettingsWindow('modules') },
    { label: 'Yeniden Başlat', click: () => { app.relaunch(); app.exit(0); } },
    { label: 'Çıkış', click: () => app.quit() },
  ]);
  tray?.setContextMenu(menu);
}

function createTray() {
  const svgIcon = `data:image/svg+xml;base64,${Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#0c0d11"/><circle cx="16" cy="17" r="9" fill="#fff7ed"/><circle cx="13" cy="16" r="1.5" fill="#1e1b24"/><circle cx="19" cy="16" r="1.5" fill="#1e1b24"/><rect x="10" y="3" width="12" height="3" rx="1.5" fill="#f59e0b"/></svg>'
  ).toString('base64')}`;
  tray = new Tray(nativeImage.createFromDataURL(svgIcon));
  tray.setToolTip('CocoNotch');
  tray.on('double-click', () => openSettingsWindow('modules'));
  buildTrayMenu();
}

function registerShortcuts() {
  globalShortcut.register('CommandOrControl+Alt+N', () => mainWindow?.webContents.send('notch:shortcut', 'toggle-notch'));
  globalShortcut.register('CommandOrControl+Alt+M', () => mainWindow?.webContents.send('notch:shortcut', 'toggle-mic'));
  globalShortcut.register('CommandOrControl+Alt+S', () => openSettingsWindow('modules'));
}

function registerIpc() {
  // Per-window click-through forwarding so notch and each edge HUD control their own region
  ipcMain.on('notch:set-ignore-mouse', (event, ignore) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win || win.isDestroyed()) return;
    win.setIgnoreMouseEvents(Boolean(ignore), { forward: true });
  });
  ipcMain.on('notch:set-focusable', (_, val) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const f = Boolean(val);
    mainWindow.setFocusable(f);
    if (f) {
      mainWindow.focus();
    } else if (process.platform === 'win32') {
      setTimeout(() => stripWindowChrome(mainWindow), 60);
    }
  });
  ipcMain.on('notch:ui-active', (_, active) => {
    bridge.setUiActive(Boolean(active));
  });
  ipcMain.on('notch:sync-settings-theme', (_, bgHex) => {
    if (!settingsWindow || settingsWindow.isDestroyed()) return;
    if (typeof bgHex === 'string' && /^#[0-9a-f]{6}$/i.test(bgHex)) {
      settingsWindow.setBackgroundColor(bgHex);
    }
  });
  ipcMain.on('notch:set-content-protection', (_, enabled) => {
    const flag = Boolean(enabled);
    currentSettings.screenCaptureStealth = flag;
    mainWindow?.setContentProtection(flag);
    volumeHudWindow?.setContentProtection(flag);
    brightnessHudWindow?.setContentProtection(flag);
  });
  ipcMain.on('notch:set-keep-awake', (_, enabled) => {
    if (enabled && powerBlockId === null) powerBlockId = powerSaveBlocker.start('prevent-display-sleep');
    if (!enabled && powerBlockId !== null) { powerSaveBlocker.stop(powerBlockId); powerBlockId = null; }
  });
  ipcMain.on('notch:set-visibility-mode', (_, mode) => {
    currentMode = mode;
    buildTrayMenu();
  });

  ipcMain.on('notch:set-volume', (_, v) => bridge.setVolume(v));
  ipcMain.on('notch:set-mute', (_, m) => bridge.setMute(m));
  ipcMain.on('notch:set-app-volume', (_, { pid, value }) => bridge.setAppVolume(pid, value));
  ipcMain.on('notch:set-app-mute', (_, { pid, muted }) => bridge.setAppMute(pid, muted));
  ipcMain.on('notch:set-audio-device', (_, id) => bridge.setAudioDevice(id));
  ipcMain.on('notch:set-mic-mute', (_, muted) => bridge.setMicMute(muted));
  ipcMain.on('notch:set-brightness', (_, payload) => {
    const value = typeof payload === 'object' && payload !== null ? payload.value : payload;
    const displayId =
      typeof payload === 'object' && payload !== null && payload.displayId
        ? payload.displayId
        : currentSettings.brightnessHudDisplayId;
    const display = resolveDisplay(displayId);
    let target = null;
    try {
      const centerDip = {
        x: display.bounds.x + Math.round(display.bounds.width / 2),
        y: display.bounds.y + Math.round(display.bounds.height / 2),
      };
      const centerPx = screen.dipToScreenPoint(centerDip);
      target = { x: centerPx.x, y: centerPx.y, internal: Boolean(display.internal) };
    } catch {}
    bridge.setBrightness(value, target);
  });
  ipcMain.on('notch:set-wifi', (_, enabled) => bridge.setWifi(enabled));
  ipcMain.on('notch:set-bluetooth', (_, enabled) => bridge.setBluetooth(enabled));
  ipcMain.on('notch:media-cmd', (_, payload) => {
    if (typeof payload === 'string') bridge.mediaCommand(payload);
    else bridge.mediaCommand(payload.action, payload);
  });
  ipcMain.on('notch:focus-media', (_, sessionId) => bridge.focusMediaApp(sessionId));
  ipcMain.on('notch:refresh-native', () => bridge.refresh());

  ipcMain.on('notch:open-settings', (_, tab) => openSettingsWindow(tab || 'modules'));
  ipcMain.on('notch:window-control', (event, action) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win) return;
    if (action === 'close') win.close();
    if (action === 'minimize') win.minimize();
    if (action === 'maximize') {
      if (win.isMaximized()) win.unmaximize();
      else win.maximize();
    }
  });
  ipcMain.on('notch:app-action', (_, action) => {
    if (action === 'quit') app.quit();
    if (action === 'relaunch') { app.relaunch(); app.exit(0); }
  });

  ipcMain.handle('notch:system-snapshot', () => bridge.getSnapshot());
  ipcMain.handle('notch:get-displays', () => getDisplayList());
  ipcMain.handle('notch:search-files', (_, q) => bridge.searchFilesAndApps(q));
  ipcMain.handle('notch:read-clipboard', () => clipboard.readText());
  ipcMain.handle('notch:write-clipboard', (_, text) => {
    lastClipText = String(text);
    clipboard.writeText(lastClipText);
  });
  ipcMain.handle('notch:open-path', async (_, target) => {
    try {
      if (/^https?:\/\//i.test(target) || /^[a-z0-9-]+:/i.test(target)) {
        await shell.openExternal(target);
        return true;
      }
      const err = await shell.openPath(target);
      return !err;
    } catch {
      return false;
    }
  });
  ipcMain.handle('notch:read-settings', () => {
    try {
      if (fs.existsSync(SETTINGS_PATH)) return JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf8'));
    } catch {}
    return null;
  });
  ipcMain.handle('notch:save-settings', (_, settings) => {
    try {
      currentSettings = { ...DEFAULT_NATIVE_SETTINGS, ...(settings || {}) };
      fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2), 'utf8');
      positionMainWindow();
      syncEdgeHudWindows();
      broadcastToAllWindows('notch:settings-updated', settings);
      return true;
    } catch {
      return false;
    }
  });
}

function handleDisplayTopologyChange() {
  positionMainWindow();
  syncEdgeHudWindows();
  broadcastToAllWindows('notch:displays-updated', getDisplayList());
}

app.whenReady().then(() => {
  loadSavedSettingsSync();
  bridge.start(app.getPath('userData'));
  registerIpc();
  createMainWindow();
  positionMainWindow();
  syncEdgeHudWindows();
  createTray();
  registerShortcuts();

  screen.on('display-added', handleDisplayTopologyChange);
  screen.on('display-removed', handleDisplayTopologyChange);
  screen.on('display-metrics-changed', handleDisplayTopologyChange);

  setInterval(() => {
    const text = clipboard.readText();
    if (text && text !== lastClipText) {
      lastClipText = text;
      mainWindow?.webContents.send('notch:clipboard-change', text);
    }
  }, 2500);
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  bridge.stop();
});
