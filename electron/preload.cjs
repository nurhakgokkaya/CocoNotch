const { contextBridge, ipcRenderer } = require('electron');

const subscribe = (channel, cb) => {
  const listener = (_, payload) => cb(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
};

contextBridge.exposeInMainWorld('novaElectron', {
  isElectron: true,
  platform: process.platform,
  setIgnoreMouseEvents: (ignore) => ipcRenderer.send('notch:set-ignore-mouse', Boolean(ignore)),
  setContentProtection: (enabled) => ipcRenderer.send('notch:set-content-protection', Boolean(enabled)),
  setKeepAwake: (enabled) => ipcRenderer.send('notch:set-keep-awake', Boolean(enabled)),
  setVisibilityMode: (mode) => ipcRenderer.send('notch:set-visibility-mode', mode),
  setFocusable: (focusable) => ipcRenderer.send('notch:set-focusable', Boolean(focusable)),
  setUiActive: (active) => ipcRenderer.send('notch:ui-active', Boolean(active)),
  syncSettingsTheme: (bgHex) => ipcRenderer.send('notch:sync-settings-theme', bgHex),

  // Instant fire-and-forget hardware & Windows controls
  setVolume: (value) => ipcRenderer.send('notch:set-volume', value),
  setMute: (muted) => ipcRenderer.send('notch:set-mute', Boolean(muted)),
  setAppVolume: (pid, value) => ipcRenderer.send('notch:set-app-volume', { pid, value }),
  setAppMute: (pid, muted) => ipcRenderer.send('notch:set-app-mute', { pid, muted }),
  setAudioDevice: (id) => ipcRenderer.send('notch:set-audio-device', id),
  setMicMute: (muted) => ipcRenderer.send('notch:set-mic-mute', Boolean(muted)),
  setBrightness: (value, displayId) => ipcRenderer.send('notch:set-brightness', { value, displayId }),
  setWifi: (enabled) => ipcRenderer.send('notch:set-wifi', Boolean(enabled)),
  setBluetooth: (enabled) => ipcRenderer.send('notch:set-bluetooth', Boolean(enabled)),
  mediaCommand: (action, opts) =>
    ipcRenderer.send('notch:media-cmd', typeof action === 'string' ? { action, ...(opts || {}) } : action),
  focusMediaApp: (sessionId) => ipcRenderer.send('notch:focus-media', sessionId),
  refreshMedia: () => ipcRenderer.send('notch:refresh-native'),

  // Windows & Settings management
  openSettingsWindow: (tab) => ipcRenderer.send('notch:open-settings', tab || 'modules'),
  windowControl: (action) => ipcRenderer.send('notch:window-control', action),
  minimizeOrQuit: (action) => ipcRenderer.send('notch:app-action', action),
  openPath: (target) => ipcRenderer.invoke('notch:open-path', target),
  searchFilesAndApps: (query) => ipcRenderer.invoke('notch:search-files', query),
  readSettings: () => ipcRenderer.invoke('notch:read-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('notch:save-settings', settings),
  getSystemSnapshot: () => ipcRenderer.invoke('notch:system-snapshot'),
  getDisplays: () => ipcRenderer.invoke('notch:get-displays'),
  readClipboardText: () => ipcRenderer.invoke('notch:read-clipboard'),
  writeClipboardText: (text) => ipcRenderer.invoke('notch:write-clipboard', text),

  // Live event streams
  onLiveState: (cb) => subscribe('notch:live-state', cb),
  onSettingsUpdated: (cb) => subscribe('notch:settings-updated', cb),
  onSettingsNavigate: (cb) => subscribe('notch:settings-navigate', cb),
  onGlobalShortcut: (cb) => subscribe('notch:shortcut', cb),
  onClipboardChange: (cb) => subscribe('notch:clipboard-change', cb),
  onTrayModeChange: (cb) => subscribe('notch:tray-mode-change', cb),
  onDisplaysUpdated: (cb) => subscribe('notch:displays-updated', cb),
});
