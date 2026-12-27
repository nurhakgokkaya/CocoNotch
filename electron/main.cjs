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
let tray = null;
let powerBlockId = null;
let lastClipText = '';
let currentMode = 'fixed';

const SETTINGS_PATH = path.join(app.getPath('userData'), 'settings.json');

const bridge = new WindowsBridge((liveState) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('notch:live-state', liveState);
  }
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.webContents.send('notch:live-state', liveState);
  }
});

function stripMainChrome() {
  if (process.platform !== 'win32' || !mainWindow || mainWindow.isDestroyed()) return;
  try {
    const buf = mainWindow.getNativeWindowHandle();
    const hwndStr = buf.length >= 8 ? buf.readBigInt64LE(0).toString() : String(buf.readInt32LE(0));
    bridge.stripWindowChrome(hwndStr);
  } catch {}
}

function createMainWindow() {
  const primary = screen.getPrimaryDisplay();
  const { bounds } = primary;
  const winW = 600;
  const winH = 420;

  mainWindow = new BrowserWindow({
    title: '',
    x: bounds.x + Math.round((bounds.width - winW) / 2),
    y: bounds.y,
    width: winW,
    height: winH,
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

  mainWindow.once('ready-to-show', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.showInactive();
    stripMainChrome();
    setTimeout(stripMainChrome, 450);
  });

  const distIndex = path.join(__dirname, '..', 'dist', 'index.html');
  mainWindow.loadFile(distIndex);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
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
    width: 760,
    height: 560,
    minWidth: 660,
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
    { label: 'CocoNotch v1.0', enabled: false },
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
  // Fast fire-and-forget IPC for zero-latency mouse forwarding & sliders
  ipcMain.on('notch:set-ignore-mouse', (_, ignore) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.setIgnoreMouseEvents(Boolean(ignore), { forward: true });
  });
  ipcMain.on('notch:set-focusable', (_, val) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const f = Boolean(val);
    mainWindow.setFocusable(f);
    if (f) {
      mainWindow.focus();
    } else if (process.platform === 'win32') {
      setTimeout(stripMainChrome, 60);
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
    mainWindow?.setContentProtection(Boolean(enabled));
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
  ipcMain.on('notch:set-brightness', (_, v) => bridge.setBrightness(v));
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
      fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2), 'utf8');
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('notch:settings-updated', settings);
      }
      if (settingsWindow && !settingsWindow.isDestroyed()) {
        settingsWindow.webContents.send('notch:settings-updated', settings);
      }
      return true;
    } catch {
      return false;
    }
  });
}

app.whenReady().then(() => {
  bridge.start(app.getPath('userData'));
  registerIpc();
  createMainWindow();
  createTray();
  registerShortcuts();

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
