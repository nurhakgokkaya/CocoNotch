const { spawn } = require('child_process');
const os = require('os');
const path = require('path');
const fs = require('fs');

const IS_WIN = process.platform === 'win32';

class WindowsBridge {
  constructor(onState) {
    this.onState = onState || (() => {});
    this.ps = null;
    this.buffer = '';
    this.lastState = {
      volume: 65,
      muted: false,
      micMuted: false,
      brightness: 80,
      wifiOn: true,
      wifiName: 'Wi-Fi',
      bluetoothOn: true,
      cpu: 14,
      ramPercent: 48,
      ramUsedGb: 7.7,
      ramTotalGb: 16,
      uptimeHours: 2.1,
      batteryPercent: 86,
      batteryCharging: true,
      hasBattery: true,
      overlapTop: false,
      fullscreen: false,
      activeWindowTitle: '',
      audioSessions: [],
      outputDevices: [],
      mediaSessions: [],
      notifications: [],
    };
  }

  start(logDir) {
    if (!IS_WIN) return;
    let scriptPath = path.join(__dirname, 'nativeHost.ps1');
    if (scriptPath.includes('app.asar') && !scriptPath.includes('app.asar.unpacked')) {
      scriptPath = scriptPath.replace('app.asar', 'app.asar.unpacked');
    }
    const logPath = logDir ? path.join(logDir, 'native.log') : null;
    try {
      this.ps = spawn(
        'powershell.exe',
        [
          '-NoProfile',
          '-NonInteractive',
          '-ExecutionPolicy',
          'Bypass',
          '-File',
          scriptPath,
          '-ElectronPid',
          String(process.pid),
        ],
        {
          windowsHide: true,
          stdio: ['pipe', 'pipe', 'pipe'],
        }
      );

      if (this.ps.stderr && logPath) {
        this.ps.stderr.on('data', (chunk) => {
          try {
            const text = chunk.toString('utf8');
            if (!text.trim()) return;
            fs.mkdirSync(logDir, { recursive: true });
            let size = 0;
            try { size = fs.statSync(logPath).size; } catch {}
            if (size > 65536) {
              fs.writeFileSync(logPath, text, 'utf8');
            } else {
              fs.appendFileSync(logPath, text, 'utf8');
            }
          } catch {}
        });
      }

      this.ps.stdout.on('data', (chunk) => {
        this.buffer += chunk.toString('utf8');
        let idx;
        while ((idx = this.buffer.indexOf('\n')) !== -1) {
          const line = this.buffer.slice(0, idx).trim();
          this.buffer = this.buffer.slice(idx + 1);
          if (!line.startsWith('{')) continue;
          try {
            const parsed = JSON.parse(line);
            if (parsed.type === 'state') {
              const totalMem = os.totalmem();
              const freeMem = os.freemem();
              const usedMem = totalMem - freeMem;
              this.lastState = {
                ...this.lastState,
                ...parsed,
                ramTotalGb: Math.round(totalMem / (1024 ** 3)),
                ramUsedGb: Number((usedMem / (1024 ** 3)).toFixed(1)),
                ramPercent: Math.round((usedMem / totalMem) * 100),
                uptimeHours: Number((os.uptime() / 3600).toFixed(1)),
                audioSessions: Array.isArray(parsed.audioSessions)
                  ? parsed.audioSessions
                  : parsed.audioSessions
                    ? [parsed.audioSessions]
                    : [],
                outputDevices: Array.isArray(parsed.outputDevices)
                  ? parsed.outputDevices
                  : parsed.outputDevices
                    ? [parsed.outputDevices]
                    : [],
                mediaSessions: Array.isArray(parsed.mediaSessions)
                  ? parsed.mediaSessions
                  : parsed.mediaSessions
                    ? [parsed.mediaSessions]
                    : [],
                notifications: Array.isArray(parsed.notifications)
                  ? parsed.notifications
                  : parsed.notifications
                    ? [parsed.notifications]
                    : [],
              };
              this.onState(this.lastState);
            }
          } catch {
            // ignore malformed partial JSON line
          }
        }
      });

      this.ps.on('exit', () => {
        this.ps = null;
      });
    } catch {
      this.ps = null;
    }
  }

  stop() {
    if (this.ps) {
      try { this.ps.kill(); } catch {}
      this.ps = null;
    }
  }

  send(payload) {
    if (this.ps && this.ps.stdin && !this.ps.stdin.destroyed) {
      try {
        this.ps.stdin.write(JSON.stringify(payload) + '\n', 'utf8');
      } catch {
        // ignore broken pipe
      }
    }
  }

  refresh() {
    this.send({ cmd: 'refresh' });
  }

  stripWindowChrome(hwndStr) {
    this.send({ cmd: 'strip_chrome', hwnd: String(hwndStr) });
  }

  setUiActive(active) {
    this.send({ cmd: 'ui_active', active: Boolean(active) });
  }

  setVolume(value) {
    const v = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
    this.lastState.volume = v;
    if (v > 0) this.lastState.muted = false;
    this.send({ cmd: 'volume', value: v });
  }

  setMute(muted) {
    this.lastState.muted = Boolean(muted);
    this.send({ cmd: 'mute', value: Boolean(muted) });
  }

  setAppVolume(pid, value) {
    const v = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
    this.send({ cmd: 'app_volume', pid: Number(pid), value: v });
  }

  setAppMute(pid, muted) {
    this.send({ cmd: 'app_mute', pid: Number(pid), value: Boolean(muted) });
  }

  setAudioDevice(id) {
    this.send({ cmd: 'audio_device', id: String(id) });
  }

  setMicMute(muted) {
    this.lastState.micMuted = Boolean(muted);
    this.send({ cmd: 'mic_mute', value: Boolean(muted) });
  }

  setNotchBounds(left, top, right, bottom) {
    this.send({
      cmd: 'notch_bounds',
      left: Math.round(Number(left) || 0),
      top: Math.round(Number(top) || 0),
      right: Math.round(Number(right) || 0),
      bottom: Math.round(Number(bottom) || 0),
    });
  }

  setBrightness(value, target) {
    const b = Math.max(5, Math.min(100, Math.round(Number(value) || 5)));
    this.lastState.brightness = b;
    const payload = { cmd: 'brightness', value: b };
    if (target && typeof target.x === 'number' && typeof target.y === 'number') {
      payload.x = Math.round(target.x);
      payload.y = Math.round(target.y);
      payload.internal = Boolean(target.internal);
    }
    this.send(payload);
  }

  mediaCommand(action, opts = {}) {
    this.send({
      cmd: 'media',
      action: String(action),
      sessionId: opts.sessionId || '',
      positionSec: typeof opts.positionSec === 'number' ? opts.positionSec : 0,
    });
  }

  focusMediaApp(sessionId) {
    this.send({ cmd: 'focus_media', sessionId: String(sessionId || '') });
  }

  setWifi(enabled) {
    this.lastState.wifiOn = Boolean(enabled);
    this.send({ cmd: 'wifi', enabled: Boolean(enabled) });
  }

  setBluetooth(enabled) {
    this.lastState.bluetoothOn = Boolean(enabled);
    this.send({ cmd: 'bluetooth', enabled: Boolean(enabled) });
  }

  getSnapshot() {
    if (!IS_WIN) {
      const totalMem = os.totalmem();
      const freeMem = os.freemem();
      const usedMem = totalMem - freeMem;
      this.lastState.ramTotalGb = Math.round(totalMem / (1024 ** 3));
      this.lastState.ramUsedGb = Number((usedMem / (1024 ** 3)).toFixed(1));
      this.lastState.ramPercent = Math.round((usedMem / totalMem) * 100);
      this.lastState.uptimeHours = Number((os.uptime() / 3600).toFixed(1));
      this.lastState.cpu = Math.max(4, Math.min(98, Math.round((os.loadavg()[0] || 0.35) * 22)));
    }
    return this.lastState;
  }

  async searchFilesAndApps(query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return [];
    const results = [];
    const dirs = IS_WIN
      ? [
          path.join(process.env.ProgramData || 'C:\\ProgramData', 'Microsoft\\Windows\\Start Menu\\Programs'),
          path.join(process.env.APPDATA || '', 'Microsoft\\Windows\\Start Menu\\Programs'),
          path.join(os.homedir(), 'Desktop'),
          path.join(os.homedir(), 'Documents'),
        ]
      : [os.homedir()];

    for (const dir of dirs) {
      try {
        if (!fs.existsSync(dir)) continue;
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const ent of entries) {
          if (ent.name.toLowerCase().includes(q)) {
            results.push({
              name: ent.name.replace(/\.lnk$/i, ''),
              path: path.join(dir, ent.name),
              kind: ent.name.endsWith('.lnk') ? 'app' : 'file',
            });
            if (results.length >= 10) return results;
          }
        }
      } catch {}
    }
    return results;
  }
}

module.exports = { WindowsBridge };
