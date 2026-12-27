param(
  [int]$ElectronPid = 0
)

[Console]::InputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = 'SilentlyContinue'

function Write-NativeLog([string]$msg) {
  try { [Console]::Error.WriteLine("[$([DateTime]::Now.ToString('HH:mm:ss'))] $msg") } catch {}
}

$csharp = @"
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;

public static class NovaNative {
  [StructLayout(LayoutKind.Sequential)]
  public struct RECT { public int Left, Top, Right, Bottom; }

  [StructLayout(LayoutKind.Sequential)]
  public struct POINT { public int X, Y; }

  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Auto)]
  public struct PHYSICAL_MONITOR {
    public IntPtr hPhysicalMonitor;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)]
    public string szPhysicalMonitorDescription;
  }

  [StructLayout(LayoutKind.Sequential)]
  public struct PROPERTYKEY {
    public Guid fmtid;
    public uint pid;
  }

  [StructLayout(LayoutKind.Explicit)]
  public struct PROPVARIANT {
    [FieldOffset(0)] public ushort vt;
    [FieldOffset(8)] public IntPtr pwszVal;
  }

  // Win32 window inspection
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
  [DllImport("user32.dll", CharSet = CharSet.Auto)] public static extern int GetClassName(IntPtr hWnd, StringBuilder lpClassName, int nMaxCount);
  [DllImport("user32.dll", CharSet = CharSet.Auto)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);
  [DllImport("user32.dll")] public static extern int GetSystemMetrics(int nIndex);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern IntPtr MonitorFromPoint(POINT pt, uint dwFlags);
  [DllImport("user32.dll")] public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);
  [DllImport("user32.dll", SetLastError = true)] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
  [DllImport("user32.dll", EntryPoint = "GetWindowLong")] private static extern int GetWindowLong32(IntPtr hWnd, int nIndex);
  [DllImport("user32.dll", EntryPoint = "GetWindowLongPtr")] private static extern IntPtr GetWindowLongPtr64(IntPtr hWnd, int nIndex);
  [DllImport("user32.dll", EntryPoint = "SetWindowLong")] private static extern int SetWindowLong32(IntPtr hWnd, int nIndex, int dwNewLong);
  [DllImport("user32.dll", EntryPoint = "SetWindowLongPtr")] private static extern IntPtr SetWindowLongPtr64(IntPtr hWnd, int nIndex, IntPtr dwNewLong);
  [DllImport("dwmapi.dll")] public static extern int DwmSetWindowAttribute(IntPtr hwnd, int dwAttribute, ref int pvAttribute, int cbAttribute);

  private static long GetWinLong(IntPtr hWnd, int nIndex) {
    return IntPtr.Size == 8 ? GetWindowLongPtr64(hWnd, nIndex).ToInt64() : GetWindowLong32(hWnd, nIndex);
  }
  private static void SetWinLong(IntPtr hWnd, int nIndex, long val) {
    if (IntPtr.Size == 8) SetWindowLongPtr64(hWnd, nIndex, new IntPtr(val));
    else SetWindowLong32(hWnd, nIndex, unchecked((int)val));
  }

  public static void StripWindowChrome(long hwndVal) {
    try {
      if (hwndVal == 0) return;
      IntPtr hwnd = new IntPtr(hwndVal);
      const int GWL_STYLE = -16;
      const int GWL_EXSTYLE = -20;
      const long WS_CAPTION = 0x00C00000L;
      const long WS_BORDER = 0x00800000L;
      const long WS_DLGFRAME = 0x00400000L;
      const long WS_THICKFRAME = 0x00040000L;
      const long WS_SYSMENU = 0x00080000L;
      const long WS_POPUP = 0x80000000L;
      const long WS_EX_TOOLWINDOW = 0x00000080L;

      long style = GetWinLong(hwnd, GWL_STYLE);
      style &= ~(WS_CAPTION | WS_BORDER | WS_DLGFRAME | WS_THICKFRAME | WS_SYSMENU);
      style |= WS_POPUP;
      SetWinLong(hwnd, GWL_STYLE, style);

      long exStyle = GetWinLong(hwnd, GWL_EXSTYLE);
      exStyle |= WS_EX_TOOLWINDOW;
      SetWinLong(hwnd, GWL_EXSTYLE, exStyle);

      int noRound = 1; // DWMWCP_DONOTROUND
      DwmSetWindowAttribute(hwnd, 33, ref noRound, sizeof(int));
      int colorNone = unchecked((int)0xFFFFFFFE); // DWMWA_COLOR_NONE
      DwmSetWindowAttribute(hwnd, 34, ref colorNone, sizeof(int)); // DWMWA_BORDER_COLOR
      DwmSetWindowAttribute(hwnd, 35, ref colorNone, sizeof(int)); // DWMWA_CAPTION_COLOR

      SetWindowPos(hwnd, IntPtr.Zero, 0, 0, 0, 0, 0x0037); // NOMOVE | NOSIZE | NOZORDER | NOACTIVATE | FRAMECHANGED
    } catch {}
  }

  // DDC/CI Monitor Brightness
  [DllImport("dxva2.dll", SetLastError = true)]
  public static extern bool GetNumberOfPhysicalMonitorsFromHMONITOR(IntPtr hMonitor, ref uint pdwNumberOfPhysicalMonitors);
  [DllImport("dxva2.dll", SetLastError = true)]
  public static extern bool GetPhysicalMonitorsFromHMONITOR(IntPtr hMonitor, uint dwPhysicalMonitorArraySize, [Out] PHYSICAL_MONITOR[] pPhysicalMonitorArray);
  [DllImport("dxva2.dll", SetLastError = true)]
  public static extern bool SetMonitorBrightness(IntPtr hMonitor, uint dwNewBrightness);
  [DllImport("dxva2.dll", SetLastError = true)]
  public static extern bool DestroyPhysicalMonitors(uint dwPhysicalMonitorArraySize, [In] PHYSICAL_MONITOR[] pPhysicalMonitorArray);

  [DllImport("ole32.dll")]
  public static extern int PropVariantClear(ref PROPVARIANT pvar);

  // CoreAudio COM Interfaces
  private static readonly Guid CLSID_MMDeviceEnumerator = new Guid("BCDE0395-E52F-467C-8E3D-C4579291692E");
  private static readonly Guid IID_IAudioEndpointVolume = new Guid("5CDF2C82-841E-4546-9722-0CF74078229A");
  private static readonly Guid IID_IAudioSessionManager2 = new Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F");
  private static readonly Guid CLSID_PolicyConfigClient = new Guid("870AF99C-171D-4F9E-AF0D-E63DF40C2BC9");
  private static readonly PROPERTYKEY PKEY_Device_FriendlyName = new PROPERTYKEY {
    fmtid = new Guid("A45C254E-DF1C-4EFD-8020-67D146A850E0"),
    pid = 14
  };

  [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  private interface IMMDeviceEnumerator {
    int EnumAudioEndpoints(int dataFlow, int dwStateMask, out IMMDeviceCollection ppDevices);
    int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice ppEndpoint);
    int GetDevice([MarshalAs(UnmanagedType.LPWStr)] string pwstrId, out IMMDevice ppDevice);
    int RegisterEndpointNotificationCallback(IntPtr pClient);
    int UnregisterEndpointNotificationCallback(IntPtr pClient);
  }

  [ComImport, Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  private interface IMMDeviceCollection {
    int GetCount(out uint pcDevices);
    int Item(uint nDevice, out IMMDevice ppDevice);
  }

  [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  private interface IMMDevice {
    int Activate(ref Guid iid, int dwClsCtx, IntPtr pActivationParams, [MarshalAs(UnmanagedType.IUnknown)] out object ppInterface);
    int OpenPropertyStore(int stgmAccess, out IPropertyStore ppProperties);
    int GetId([MarshalAs(UnmanagedType.LPWStr)] out string ppstrId);
    int GetState(out uint pdwState);
  }

  [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  private interface IPropertyStore {
    int GetCount(out uint cProps);
    int GetAt(uint iProp, out PROPERTYKEY pkey);
    int GetValue(ref PROPERTYKEY key, out PROPVARIANT pv);
    int SetValue(ref PROPERTYKEY key, ref PROPVARIANT pv);
    int Commit();
  }

  [ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  private interface IAudioEndpointVolume {
    int RegisterControlChangeNotify(IntPtr pNotify);
    int UnregisterControlChangeNotify(IntPtr pNotify);
    int GetChannelCount(out uint pnChannelCount);
    int SetMasterVolumeLevel(float fLevelDB, Guid pguidEventContext);
    int SetMasterVolumeLevelScalar(float fLevel, Guid pguidEventContext);
    int GetMasterVolumeLevel(out float pfLevelDB);
    int GetMasterVolumeLevelScalar(out float pfLevel);
    int SetChannelVolumeLevel(uint nChannel, float fLevelDB, Guid pguidEventContext);
    int SetChannelVolumeLevelScalar(uint nChannel, float fLevel, Guid pguidEventContext);
    int GetChannelVolumeLevel(uint nChannel, out float pfLevelDB);
    int GetChannelVolumeLevelScalar(uint nChannel, out float pfLevel);
    int SetMute([MarshalAs(UnmanagedType.Bool)] bool bMute, Guid pguidEventContext);
    int GetMute([MarshalAs(UnmanagedType.Bool)] out bool pbMute);
  }

  [ComImport, Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  private interface IAudioSessionManager2 {
    // IAudioSessionManager slots (2 slots MUST come first)
    int GetAudioSessionControl(IntPtr AudioSessionGuid, uint StreamFlags, out IntPtr SessionControl);
    int GetSimpleAudioVolume(IntPtr AudioSessionGuid, uint StreamFlags, out ISimpleAudioVolume AudioVolume);
    // IAudioSessionManager2 slots
    int GetSessionEnumerator(out IAudioSessionEnumerator SessionEnum);
    int RegisterSessionNotification(IntPtr SessionNotification);
    int UnregisterSessionNotification(IntPtr SessionNotification);
    int RegisterDuckNotification([MarshalAs(UnmanagedType.LPWStr)] string sessionID, IntPtr duckNotification);
    int UnregisterDuckNotification(IntPtr duckNotification);
  }

  [ComImport, Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  private interface IAudioSessionEnumerator {
    int GetCount(out int SessionCount);
    int GetSession(int SessionCount, out IAudioSessionControl2 Session);
  }

  [ComImport, Guid("BFB7FF88-7239-4FC9-8FA2-07C950BE9C6D"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  private interface IAudioSessionControl2 {
    // IAudioSessionControl slots (9 slots MUST come first)
    int GetState(out int pRetVal);
    int GetDisplayName([MarshalAs(UnmanagedType.LPWStr)] out string pRetVal);
    int SetDisplayName([MarshalAs(UnmanagedType.LPWStr)] string Value, Guid EventContext);
    int GetIconPath([MarshalAs(UnmanagedType.LPWStr)] out string pRetVal);
    int SetIconPath([MarshalAs(UnmanagedType.LPWStr)] string Value, Guid EventContext);
    int GetGroupingParam(out Guid pRetVal);
    int SetGroupingParam(Guid Override, Guid EventContext);
    int RegisterAudioSessionNotification(IntPtr NewNotifications);
    int UnregisterAudioSessionNotification(IntPtr NewNotifications);
    // IAudioSessionControl2 slots
    int GetSessionIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string pRetVal);
    int GetSessionInstanceIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string pRetVal);
    int GetProcessId(out uint pRetVal);
    int IsSystemSoundsSession();
    int SetDuckingPreference([MarshalAs(UnmanagedType.Bool)] bool optOut);
  }

  [ComImport, Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  private interface ISimpleAudioVolume {
    int SetMasterVolume(float fLevel, ref Guid EventContext);
    int GetMasterVolume(out float pfLevel);
    int SetMute([MarshalAs(UnmanagedType.Bool)] bool bMute, ref Guid EventContext);
    int GetMute([MarshalAs(UnmanagedType.Bool)] out bool pbMute);
  }

  [ComImport, Guid("C02216F6-8C67-4B5B-9D00-D008E73E0064"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  private interface IAudioMeterInformation {
    int GetPeakValue(out float pfPeak);
  }

  [ComImport, Guid("F8679F50-850A-41CF-9C72-430F290290C8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  private interface IPolicyConfig {
    int GetMixFormat(string pwstrDeviceId, IntPtr ppFormat);
    int GetDeviceFormat(string pwstrDeviceId, int bDefault, IntPtr ppFormat);
    int ResetDeviceFormat(string pwstrDeviceId);
    int SetDeviceFormat(string pwstrDeviceId, IntPtr pEndpointFormat, IntPtr MixFormat);
    int GetProcessingPeriod(string pwstrDeviceId, int bDefault, IntPtr pmftDefaultPeriod, IntPtr pmftMinimumPeriod);
    int SetProcessingPeriod(string pwstrDeviceId, IntPtr pmftPeriod);
    int GetShareMode(string pwstrDeviceId, IntPtr pMode);
    int SetShareMode(string pwstrDeviceId, IntPtr mode);
    int GetPropertyValue(string pwstrDeviceId, ref PROPERTYKEY key, IntPtr pv);
    int SetPropertyValue(string pwstrDeviceId, ref PROPERTYKEY key, IntPtr pv);
    int SetDefaultEndpoint([MarshalAs(UnmanagedType.LPWStr)] string pwstrDeviceId, int role);
    int SetEndpointVisibility(string pwstrDeviceId, int bVisible);
  }

  private static IMMDeviceEnumerator GetEnumerator() {
    Type t = Type.GetTypeFromCLSID(CLSID_MMDeviceEnumerator);
    return (IMMDeviceEnumerator)Activator.CreateInstance(t);
  }

  private static IAudioEndpointVolume GetEndpointVolume(int dataFlow) {
    IMMDeviceEnumerator en = GetEnumerator();
    IMMDevice dev;
    en.GetDefaultAudioEndpoint(dataFlow, 1, out dev);
    Guid iid = IID_IAudioEndpointVolume;
    object obj;
    dev.Activate(ref iid, 23, IntPtr.Zero, out obj);
    return (IAudioEndpointVolume)obj;
  }

  public static int GetMasterVolume() {
    try {
      float lvl;
      GetEndpointVolume(0).GetMasterVolumeLevelScalar(out lvl);
      return (int)Math.Round(lvl * 100f);
    } catch { return -1; }
  }

  public static bool GetMasterMute() {
    try {
      bool m;
      GetEndpointVolume(0).GetMute(out m);
      return m;
    } catch { return false; }
  }

  public static void SetMasterVolume(float scalar) {
    try {
      float c = Math.Max(0f, Math.Min(1f, scalar));
      var ep = GetEndpointVolume(0);
      ep.SetMasterVolumeLevelScalar(c, Guid.Empty);
      if (c > 0.001f) ep.SetMute(false, Guid.Empty);
    } catch {}
  }

  public static void SetMasterMute(bool mute) {
    try { GetEndpointVolume(0).SetMute(mute, Guid.Empty); } catch {}
  }

  public static bool GetMicMute() {
    try {
      bool m;
      GetEndpointVolume(1).GetMute(out m);
      return m;
    } catch { return false; }
  }

  public static void SetMicMute(bool mute) {
    try { GetEndpointVolume(1).SetMute(mute, Guid.Empty); } catch {}
  }

  public class AppSessionDto {
    public int pid;
    public string name;
    public int volume;
    public bool muted;
    public float peak;
  }

  public static List<AppSessionDto> GetAudioSessions() {
    var grouped = new Dictionary<int, AppSessionDto>();
    try {
      IMMDeviceEnumerator en = GetEnumerator();
      IMMDevice dev;
      en.GetDefaultAudioEndpoint(0, 1, out dev);
      Guid iid = IID_IAudioSessionManager2;
      object mgrObj;
      dev.Activate(ref iid, 23, IntPtr.Zero, out mgrObj);
      var mgr = (IAudioSessionManager2)mgrObj;
      IAudioSessionEnumerator sesEnum;
      mgr.GetSessionEnumerator(out sesEnum);
      int count;
      sesEnum.GetCount(out count);
      for (int i = 0; i < count; i++) {
        try {
          IAudioSessionControl2 ctrl;
          sesEnum.GetSession(i, out ctrl);
          uint pid;
          ctrl.GetProcessId(out pid);
          if (pid == 0) continue;
          int state;
          ctrl.GetState(out state);
          if (state == 2) continue; // Expired

          var sav = (ISimpleAudioVolume)ctrl;
          float vol; bool muted;
          sav.GetMasterVolume(out vol);
          sav.GetMute(out muted);

          float peak = 0f;
          try { ((IAudioMeterInformation)ctrl).GetPeakValue(out peak); } catch {}

          int ipid = (int)pid;
          if (grouped.ContainsKey(ipid)) {
            if (peak > grouped[ipid].peak) grouped[ipid].peak = peak;
            continue;
          }

          string name = "App";
          try {
            var p = Process.GetProcessById(ipid);
            name = p.ProcessName;
            if (!string.IsNullOrEmpty(name)) {
              name = char.ToUpper(name[0]) + name.Substring(1);
            }
          } catch {}
          if (name == "Idle" || name == "System") continue;
          grouped[ipid] = new AppSessionDto {
            pid = ipid,
            name = name,
            volume = (int)Math.Round(vol * 100f),
            muted = muted,
            peak = (float)Math.Round(peak, 2)
          };
        } catch {}
      }
    } catch {}
    return new List<AppSessionDto>(grouped.Values);
  }

  public static void SetAppVolume(int targetPid, float scalar) {
    try {
      float c = Math.Max(0f, Math.Min(1f, scalar));
      IMMDeviceEnumerator en = GetEnumerator();
      IMMDevice dev;
      en.GetDefaultAudioEndpoint(0, 1, out dev);
      Guid iid = IID_IAudioSessionManager2;
      object mgrObj;
      dev.Activate(ref iid, 23, IntPtr.Zero, out mgrObj);
      IAudioSessionEnumerator sesEnum;
      ((IAudioSessionManager2)mgrObj).GetSessionEnumerator(out sesEnum);
      int count;
      sesEnum.GetCount(out count);
      Guid ctx = Guid.Empty;
      for (int i = 0; i < count; i++) {
        try {
          IAudioSessionControl2 ctrl;
          sesEnum.GetSession(i, out ctrl);
          uint pid;
          ctrl.GetProcessId(out pid);
          if ((int)pid == targetPid) {
            var sav = (ISimpleAudioVolume)ctrl;
            sav.SetMasterVolume(c, ref ctx);
            if (c > 0.001f) sav.SetMute(false, ref ctx);
          }
        } catch {}
      }
    } catch {}
  }

  public static void SetAppMute(int targetPid, bool mute) {
    try {
      IMMDeviceEnumerator en = GetEnumerator();
      IMMDevice dev;
      en.GetDefaultAudioEndpoint(0, 1, out dev);
      Guid iid = IID_IAudioSessionManager2;
      object mgrObj;
      dev.Activate(ref iid, 23, IntPtr.Zero, out mgrObj);
      IAudioSessionEnumerator sesEnum;
      ((IAudioSessionManager2)mgrObj).GetSessionEnumerator(out sesEnum);
      int count;
      sesEnum.GetCount(out count);
      Guid ctx = Guid.Empty;
      for (int i = 0; i < count; i++) {
        try {
          IAudioSessionControl2 ctrl;
          sesEnum.GetSession(i, out ctrl);
          uint pid;
          ctrl.GetProcessId(out pid);
          if ((int)pid == targetPid) {
            ((ISimpleAudioVolume)ctrl).SetMute(mute, ref ctx);
          }
        } catch {}
      }
    } catch {}
  }

  public class OutputDeviceDto {
    public string id;
    public string name;
    public bool isDefault;
  }

  public static List<OutputDeviceDto> GetOutputDevices() {
    var list = new List<OutputDeviceDto>();
    try {
      IMMDeviceEnumerator en = GetEnumerator();
      string defId = "";
      try {
        IMMDevice defDev;
        en.GetDefaultAudioEndpoint(0, 0, out defDev);
        defDev.GetId(out defId);
      } catch {}

      IMMDeviceCollection col;
      en.EnumAudioEndpoints(0, 1, out col); // DEVICE_STATE_ACTIVE
      uint count;
      col.GetCount(out count);
      for (uint i = 0; i < count; i++) {
        try {
          IMMDevice d;
          col.Item(i, out d);
          string id;
          d.GetId(out id);
          string name = "Audio Device";
          try {
            IPropertyStore store;
            d.OpenPropertyStore(0, out store);
            PROPERTYKEY key = PKEY_Device_FriendlyName;
            PROPVARIANT pv;
            store.GetValue(ref key, out pv);
            if (pv.vt == 31 && pv.pwszVal != IntPtr.Zero) {
              name = Marshal.PtrToStringUni(pv.pwszVal) ?? name;
            }
            PropVariantClear(ref pv);
          } catch {}
          list.Add(new OutputDeviceDto { id = id, name = name, isDefault = (id == defId) });
        } catch {}
      }
    } catch {}
    return list;
  }

  public static void SetDefaultOutputDevice(string id) {
    try {
      Type t = Type.GetTypeFromCLSID(CLSID_PolicyConfigClient);
      var cfg = (IPolicyConfig)Activator.CreateInstance(t);
      cfg.SetDefaultEndpoint(id, 0); // eConsole
      cfg.SetDefaultEndpoint(id, 1); // eMultimedia
      cfg.SetDefaultEndpoint(id, 2); // eCommunications
    } catch {}
  }

  public static bool SetDdcBrightnessAt(uint level, int px, int py) {
    try {
      IntPtr hMon = MonitorFromPoint(new POINT { X = px, Y = py }, 2);
      uint count = 0;
      if (!GetNumberOfPhysicalMonitorsFromHMONITOR(hMon, ref count) || count == 0) return false;
      var arr = new PHYSICAL_MONITOR[count];
      if (!GetPhysicalMonitorsFromHMONITOR(hMon, count, arr)) return false;
      bool ok = false;
      foreach (var m in arr) {
        if (SetMonitorBrightness(m.hPhysicalMonitor, level)) ok = true;
      }
      DestroyPhysicalMonitors(count, arr);
      return ok;
    } catch { return false; }
  }

  public static bool SetDdcBrightness(uint level) {
    return SetDdcBrightnessAt(level, 100, 100);
  }

  public static void SendMediaKey(byte vk) {
    try {
      keybd_event(vk, 0, 0, UIntPtr.Zero);
      keybd_event(vk, 0, 2, UIntPtr.Zero);
    } catch {}
  }

  public static void FocusProcessByName(string appHint) {
    try {
      string q = (appHint ?? "").ToLowerInvariant();
      foreach (var p in Process.GetProcesses()) {
        if (p.MainWindowHandle == IntPtr.Zero) continue;
        string pn = p.ProcessName.ToLowerInvariant();
        if (pn.Contains(q) || q.Contains(pn)) {
          ShowWindowAsync(p.MainWindowHandle, 9);
          SetForegroundWindow(p.MainWindowHandle);
          break;
        }
      }
    } catch {}
  }

  public class OverlapInfo {
    public bool overlapTop;
    public bool fullscreen;
    public string title;
  }

  public static OverlapInfo CheckForeground(int electronPid, int selfPid, int monLeft, int monTop, int monRight, int monBottom) {
    var info = new OverlapInfo { overlapTop = false, fullscreen = false, title = "" };
    try {
      IntPtr hwnd = GetForegroundWindow();
      if (hwnd == IntPtr.Zero) return info;
      uint pid;
      GetWindowThreadProcessId(hwnd, out pid);
      if ((electronPid > 0 && pid == (uint)electronPid) || pid == (uint)selfPid) return info;

      var clsSb = new StringBuilder(128);
      GetClassName(hwnd, clsSb, 128);
      string cls = clsSb.ToString();
      if (cls == "Progman" || cls == "WorkerW" || cls == "Shell_TrayWnd" || cls == "Shell_SecondaryTrayWnd" || cls == "Windows.UI.Core.CoreWindow") {
        return info;
      }

      var titleSb = new StringBuilder(256);
      GetWindowText(hwnd, titleSb, 256);
      info.title = titleSb.ToString();
      if (string.IsNullOrWhiteSpace(info.title)) return info;

      RECT rect;
      GetWindowRect(hwnd, out rect);
      int ml = 0;
      int mt = 0;
      int mr = GetSystemMetrics(0);
      int mb = GetSystemMetrics(1);
      if (monRight > monLeft && monBottom > monTop) {
        ml = monLeft;
        mt = monTop;
        mr = monRight;
        mb = monBottom;
      }
      int mid = (ml + mr) / 2;

      info.fullscreen = (rect.Left <= ml && rect.Top <= mt && rect.Right >= mr && rect.Bottom >= mb);
      info.overlapTop = (rect.Top <= mt + 42 && rect.Bottom > mt + 8 && rect.Left < mid + 210 && rect.Right > mid - 210);
    } catch {}
    return info;
  }
}
"@

Add-Type -TypeDefinition $csharp -Language CSharp | Out-Null

# Cache WinRT runtime assemblies (SMTC Media + Streams + Radios)
Add-Type -AssemblyName System.Runtime.WindowsRuntime | Out-Null

# Explicitly preload ALL WinRT types for Windows PowerShell 5.1 before referencing [Type]
$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType=WindowsRuntime]
$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSession, Windows.Media.Control, ContentType=WindowsRuntime]
$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media.Control, ContentType=WindowsRuntime]
$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionPlaybackInfo, Windows.Media.Control, ContentType=WindowsRuntime]
$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionTimelineProperties, Windows.Media.Control, ContentType=WindowsRuntime]
$null = [Windows.Storage.Streams.IRandomAccessStreamWithContentType, Windows.Storage.Streams, ContentType=WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType=WindowsRuntime]
$null = [Windows.Storage.Streams.Buffer, Windows.Storage.Streams, ContentType=WindowsRuntime]

$script:asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
}) | Select-Object -First 1

function Await-WinRt($asyncOp, [Type]$resultType) {
  if ($null -eq $asyncOp -or $null -eq $script:asTaskGeneric -or $null -eq $resultType) { return $null }
  try {
    $task = $script:asTaskGeneric.MakeGenericMethod($resultType).Invoke($null, @($asyncOp))
    if ($task.Wait(1800) -and -not $task.IsFaulted -and -not $task.IsCanceled) {
      return $task.Result
    }
    if ($task.IsFaulted -and $task.Exception) {
      Write-NativeLog "WinRT task faulted ($($resultType.Name)): $($task.Exception.GetBaseException().Message)"
    }
  } catch {
    Write-NativeLog "Await-WinRt error ($($resultType.Name)): $($_.Exception.Message)"
  }
  return $null
}

$script:mediaManager = $null
$script:lastMediaInitTry = [DateTime]::MinValue

function Ensure-MediaManager {
  if ($null -ne $script:mediaManager) { return }
  $now = [DateTime]::UtcNow
  if (($now - $script:lastMediaInitTry).TotalSeconds -lt 3) { return }
  $script:lastMediaInitTry = $now
  try {
    $null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType=WindowsRuntime]
    $mgr = Await-WinRt ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
    if ($null -ne $mgr) {
      $script:mediaManager = $mgr
    }
  } catch {
    Write-NativeLog "Ensure-MediaManager failed: $($_.Exception.Message)"
  }
}

Ensure-MediaManager

$script:radios = $null
try {
  $null = [Windows.Devices.Radios.Radio, Windows.Devices.Radios, ContentType=WindowsRuntime]
  $null = [Windows.Devices.Radios.RadioAccessStatus, Windows.Devices.Radios, ContentType=WindowsRuntime]
  $null = [Windows.Devices.Radios.RadioState, Windows.Devices.Radios, ContentType=WindowsRuntime]
  $null = [Windows.Devices.Radios.RadioKind, Windows.Devices.Radios, ContentType=WindowsRuntime]
  $script:radios = Await-WinRt ([Windows.Devices.Radios.Radio]::GetRadiosAsync()) ([System.Collections.Generic.IReadOnlyList[Windows.Devices.Radios.Radio]])
} catch {
  Write-NativeLog "Radios init failed: $($_.Exception.Message)"
}

# Cache WMI brightness object once for instant <15ms updates
$script:wmiBright = $null
$script:wmiBrightVal = 80
try {
  $script:wmiBright = Get-WmiObject -Namespace root/WMI -Class WmiMonitorBrightnessMethods -ErrorAction SilentlyContinue | Select-Object -First 1
  $curB = Get-WmiObject -Namespace root/WMI -Class WmiMonitorBrightness -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($curB) { $script:wmiBrightVal = [int]$curB.CurrentBrightness }
} catch {}

$script:thumbCache = @{}
$script:selfPid = $PID
$script:lastWifiName = 'Wi-Fi'
$script:lastCpu = 18
$script:lastBatPct = 100
$script:lastBatCharging = $true
$script:hasBat = $false
$script:lastHeavyPoll = [DateTime]::MinValue

function Map-AppName([string]$appId) {
  if (-not $appId) { return 'Medya' }
  $l = $appId.ToLowerInvariant()
  if ($l -like '*youtube*') { return 'YouTube' }
  if ($l -like '*crx*') { return 'YouTube Music' }
  if ($l -like '*chrome*') { return 'Chrome' }
  if ($l -like '*msedge*' -or $l -like '*edge*') { return 'Edge' }
  if ($l -like '*zen*') { return 'Zen' }
  if ($l -like '*firefox*') { return 'Firefox' }
  if ($l -like '*opera*gx*') { return 'Opera GX' }
  if ($l -like '*opera*') { return 'Opera' }
  if ($l -like '*brave*') { return 'Brave' }
  if ($l -like '*vivaldi*') { return 'Vivaldi' }
  if ($l -like '*yandex*') { return 'Yandex' }
  if ($l -like '*arc*') { return 'Arc' }
  if ($l -like '*spotify*') { return 'Spotify' }
  if ($l -like '*apple*music*' -or $l -like '*itunes*' -or $l -like '*apple*') { return 'Apple Music' }
  if ($l -like '*tidal*') { return 'Tidal' }
  if ($l -like '*deezer*') { return 'Deezer' }
  if ($l -like '*vlc*') { return 'VLC' }
  if ($l -like '*potplayer*') { return 'PotPlayer' }
  if ($l -like '*mpv*') { return 'MPV' }
  if ($l -like '*mpc*') { return 'MPC' }
  if ($l -like '*netflix*') { return 'Netflix' }
  if ($l -like '*plex*') { return 'Plex' }
  if ($l -like '*stremio*') { return 'Stremio' }
  if ($l -like '*discord*') { return 'Discord' }
  if ($l -like '*music*' -or $l -like '*zune*' -or $l -like '*mediaplayer*') { return 'Media Player' }
  $base = ($appId -split '[!\\]')[-1] -replace '\.exe$',''
  if ($base.Length -gt 16) { return $base.Substring(0, 16) }
  return $base
}

function Get-SmtcSessions {
  $list = @()
  Ensure-MediaManager
  if ($null -eq $script:mediaManager) { return @() }
  try {
    $seen = @{}
    $orderedSessions = New-Object System.Collections.ArrayList
    $currentSession = $null
    try { $currentSession = $script:mediaManager.GetCurrentSession() } catch {}
    $currentId = if ($currentSession) { [string]$currentSession.SourceAppUserModelId } else { '' }

    $allSessions = $null
    try { $allSessions = $script:mediaManager.GetSessions() } catch {
      Write-NativeLog "GetSessions failed: $($_.Exception.Message)"
    }
    if ($allSessions) {
      foreach ($s in $allSessions) {
        if ($null -eq $s) { continue }
        $sid = [string]$s.SourceAppUserModelId
        if ($sid -and -not $seen.ContainsKey($sid)) {
          $seen[$sid] = $true
          $null = $orderedSessions.Add($s)
        }
      }
    }
    if ($currentSession -and $currentId -and -not $seen.ContainsKey($currentId)) {
      $seen[$currentId] = $true
      $null = $orderedSessions.Add($currentSession)
    }

    foreach ($s in $orderedSessions) {
      $id = ''
      try {
        $id = [string]$s.SourceAppUserModelId
        $appName = Map-AppName $id
        $pb = $s.GetPlaybackInfo()
        $status = if ($pb) { [string]$pb.PlaybackStatus } else { '' }
        $isPlaying = ($status -eq 'Playing')
        $props = Await-WinRt ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
        $title = if ($props -and $props.Title) { [string]$props.Title } else { '' }
        if (-not $title -and $props -and $props.Subtitle) { $title = [string]$props.Subtitle }
        if (-not $title -and $props -and $props.AlbumTitle) { $title = [string]$props.AlbumTitle }
        if (-not $title -and $isPlaying) { $title = $appName }

        $artist = if ($props -and $props.Artist) { [string]$props.Artist } else { '' }
        if (-not $artist -and $props -and $props.AlbumArtist) { $artist = [string]$props.AlbumArtist }
        if (-not $artist -and $props -and $props.AlbumTitle -and $props.AlbumTitle -ne $title) { $artist = [string]$props.AlbumTitle }
        if (-not $title -and -not $artist -and -not $isPlaying) { continue }

        $tl = $s.GetTimelineProperties()
        $startSec = if ($tl) { $tl.StartTime.TotalSeconds } else { 0 }
        $endSec = if ($tl) { $tl.EndTime.TotalSeconds } else { 0 }
        $rawPosSec = if ($tl) { $tl.Position.TotalSeconds } else { 0 }
        $durSec = [Math]::Max(0, [Math]::Round($endSec - $startSec))
        $posCalc = [Math]::Max(0, $rawPosSec - $startSec)
        $lastUpdatedMs = 0L
        if ($tl -and $tl.LastUpdatedTime) {
          try {
            $lastUpdatedMs = [long]$tl.LastUpdatedTime.ToUnixTimeMilliseconds()
            if ($isPlaying -and $lastUpdatedMs -gt 0) {
              $elapsed = ([DateTimeOffset]::UtcNow - $tl.LastUpdatedTime).TotalSeconds
              if ($elapsed -gt 0 -and $elapsed -lt 86400) {
                $posCalc += $elapsed
              }
            }
          } catch {}
        }
        if ($durSec -gt 0 -and $posCalc -gt $durSec) { $posCalc = $durSec }
        $posSec = [Math]::Max(0, [Math]::Round($posCalc))
        $seekEnabled = [bool]($pb -and $pb.Controls -and $pb.Controls.IsPlaybackPositionEnabled)
        $isVideo = ($pb -and [string]$pb.PlaybackType -eq 'Video') -or ($id -match 'chrome|edge|firefox|zen|brave|opera|vivaldi|yandex|arc|vlc|potplayer|mpv|mpc|netflix|plex|stremio')

        $cacheKey = "$id|$title|$artist"
        $thumb = $null
        if ($script:thumbCache.ContainsKey($cacheKey)) {
          $thumb = $script:thumbCache[$cacheKey]
        } elseif ($props -and $props.Thumbnail) {
          $stream = $null
          $reader = $null
          try {
            $stream = Await-WinRt ($props.Thumbnail.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
            if ($stream -and $stream.Size -gt 0 -and $stream.Size -le 2097152) {
              $bytes = $null
              try {
                $inputStream = $stream.GetInputStreamAt(0)
                $reader = New-Object Windows.Storage.Streams.DataReader($inputStream)
                $loaded = Await-WinRt ($reader.LoadAsync([uint32]$stream.Size)) ([uint32])
                if ($loaded -and $loaded -gt 0) {
                  $tmpBytes = New-Object byte[] ([int]$loaded)
                  $reader.ReadBytes($tmpBytes)
                  $bytes = $tmpBytes
                }
              } catch {}
              if (-not $bytes -or $bytes.Length -eq 0) {
                try {
                  $netStream = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($stream)
                  $ms = New-Object System.IO.MemoryStream
                  $netStream.CopyTo($ms)
                  $bytes = $ms.ToArray()
                  $ms.Dispose()
                  $netStream.Dispose()
                } catch {}
              }
              if ($bytes -and $bytes.Length -gt 0) {
                $b64 = [Convert]::ToBase64String($bytes)
                $rawCt = if ($stream.ContentType) { [string]$stream.ContentType } else { '' }
                $ct = ($rawCt -split '[,;]')[0].Trim()
                if (-not $ct -or $ct -notlike 'image/*') { $ct = 'image/jpeg' }
                $thumb = "data:$ct;base64,$b64"
                if ($script:thumbCache.Count -gt 24) { $script:thumbCache.Clear() }
                $script:thumbCache[$cacheKey] = $thumb
              }
            }
          } catch {
            Write-NativeLog "SMTC thumb error ($id): $($_.Exception.Message)"
          } finally {
            if ($reader) { try { $reader.Dispose() } catch {} }
            if ($stream) { try { $stream.Dispose() } catch {} }
          }
        }

        $list += [pscustomobject]@{
          id = $id
          appName = $appName
          title = $title
          artist = $artist
          isPlaying = $isPlaying
          isVideo = $isVideo
          positionSec = $posSec
          durationSec = $durSec
          lastUpdatedMs = $lastUpdatedMs
          seekEnabled = $seekEnabled
          thumbnail = $thumb
        }
      } catch {
        Write-NativeLog "SMTC session error ($id): $($_.Exception.Message)"
      }
    }

    if ($list.Count -gt 1) {
      $list = @($list | Sort-Object @{Expression={ if ($_.isPlaying) { 0 } else { 1 } }}, @{Expression={ if ($_.id -eq $currentId) { 0 } else { 1 } }})
    }
  } catch {
    Write-NativeLog "Get-SmtcSessions error: $($_.Exception.Message)"
  }
  return @($list)
}

function Find-SmtcSession([string]$sessionId) {
  Ensure-MediaManager
  if ($null -eq $script:mediaManager) { return $null }
  try {
    $sessions = $script:mediaManager.GetSessions()
    if ($sessionId -and $sessions) {
      foreach ($s in $sessions) {
        if ([string]$s.SourceAppUserModelId -eq $sessionId) { return $s }
      }
    }
    return $script:mediaManager.GetCurrentSession()
  } catch {
    Write-NativeLog "Find-SmtcSession error: $($_.Exception.Message)"
    return $null
  }
}

# Adaptive low-power caches & notification listener
$script:uiActive = $false
$script:lastWifiPoll = [DateTime]::MinValue
$script:lastAudioPoll = [DateTime]::MinValue
$script:lastNotifPoll = [DateTime]::MinValue
$script:cachedAudioSessions = @()
$script:cachedOutputDevices = @()
$script:cachedNotifications = @()
$script:lastEmittedJson = ''
$script:lastHeartbeat = [DateTime]::MinValue
$script:lastAnyPlaying = $false
$script:mainHwnd = 0L
$script:notchBounds = @{ left = 0; top = 0; right = 0; bottom = 0 }
$script:notifListener = $null

try {
  $null = [Windows.UI.Notifications.NotificationKinds, Windows.UI.Notifications, ContentType=WindowsRuntime]
  $null = [Windows.UI.Notifications.UserNotification, Windows.UI.Notifications, ContentType=WindowsRuntime]
  $null = [Windows.UI.Notifications.Management.UserNotificationListener, Windows.UI.Notifications.Management, ContentType=WindowsRuntime]
  $null = [Windows.UI.Notifications.Management.UserNotificationListenerAccessStatus, Windows.UI.Notifications.Management, ContentType=WindowsRuntime]
  $script:notifListener = [Windows.UI.Notifications.Management.UserNotificationListener]::Current
} catch {}

function Get-WindowsNotifications {
  if ($null -eq $script:notifListener) { return @() }
  $items = @()
  try {
    $status = $script:notifListener.GetAccessStatus()
    if ([string]$status -ne 'Allowed') { return @() }
    $raw = Await-WinRt ($script:notifListener.GetNotificationsAsync([Windows.UI.Notifications.NotificationKinds]::Toast)) ([System.Collections.Generic.IReadOnlyList[Windows.UI.Notifications.UserNotification]])
    if (-not $raw) { return @() }
    $take = [Math]::Min(8, $raw.Count)
    for ($i = $raw.Count - 1; $i -ge ($raw.Count - $take); $i--) {
      $n = $raw[$i]
      if ($null -eq $n) { continue }
      try {
        $appName = try { [string]$n.AppInfo.DisplayInfo.DisplayName } catch { 'Windows' }
        $texts = @()
        $binding = $n.Notification.Visual.GetBinding('ToastGeneric')
        if ($binding) {
          foreach ($el in $binding.GetTextElements()) {
            if ($el -and $el.Text) { $texts += [string]$el.Text }
          }
        }
        $title = if ($texts.Count -ge 1) { $texts[0] } else { $appName }
        $body = if ($texts.Count -ge 2) { ($texts[1..($texts.Count - 1)] -join ' ') } else { '' }
        $ts = try { [long]$n.CreationTime.ToUnixTimeMilliseconds() } catch { 0L }
        $items += [pscustomobject]@{
          id = "win-$($n.Id)"
          app = if ($appName) { $appName } else { 'Windows' }
          title = $title
          body = $body
          timestamp = $ts
        }
      } catch {}
    }
  } catch {
    Write-NativeLog "Get-WindowsNotifications error: $($_.Exception.Message)"
  }
  return @($items)
}

function Emit-State([bool]$force = $false) {
  $now = [DateTime]::UtcNow
  $heavyInterval = if ($script:uiActive) { 8 } else { 15 }
  if (($now - $script:lastHeavyPoll).TotalSeconds -ge $heavyInterval) {
    $script:lastHeavyPoll = $now
    try {
      $c = Get-CimInstance Win32_Processor -ErrorAction SilentlyContinue | Measure-Object -Property LoadPercentage -Average
      if ($c.Average -ne $null) { $script:lastCpu = [int][Math]::Round($c.Average) }
    } catch {}
    try {
      $b = Get-CimInstance Win32_Battery -ErrorAction SilentlyContinue | Select-Object -First 1
      if ($b) {
        $script:hasBat = $true
        $script:lastBatPct = [int]$b.EstimatedChargeRemaining
        $script:lastBatCharging = ($b.BatteryStatus -eq 2 -or $b.BatteryStatus -eq 6)
      }
    } catch {}
  }

  if (($now - $script:lastWifiPoll).TotalSeconds -ge 20) {
    $script:lastWifiPoll = $now
    try {
      $iface = (netsh wlan show interfaces 2>$null) -join "`n"
      if ($iface -match 'SSID\s*:\s*(.+)') {
        $val = $Matches[1].Trim()
        if ($val -and $val -ne 'BSSID') { $script:lastWifiName = $val }
      }
    } catch {}
  }

  $audioInterval = if ($script:uiActive) { 0.6 } else { 10 }
  if ($force -or ($now - $script:lastAudioPoll).TotalSeconds -ge $audioInterval) {
    $script:lastAudioPoll = $now
    $script:cachedAudioSessions = [NovaNative]::GetAudioSessions()
    $script:cachedOutputDevices = [NovaNative]::GetOutputDevices()
  }

  if ($force -or ($now - $script:lastNotifPoll).TotalSeconds -ge 6) {
    $script:lastNotifPoll = $now
    $script:cachedNotifications = @(Get-WindowsNotifications)
  }

  $wifiOn = $true
  $btOn = $true
  if ($script:radios) {
    foreach ($r in $script:radios) {
      if ($r.Kind -eq 'WiFi') { $wifiOn = ($r.State -eq 'On') }
      if ($r.Kind -eq 'Bluetooth') { $btOn = ($r.State -eq 'On') }
    }
  }

  $nb = $script:notchBounds
  $fg = [NovaNative]::CheckForeground($ElectronPid, $script:selfPid, [int]$nb.left, [int]$nb.top, [int]$nb.right, [int]$nb.bottom)
  $vol = [NovaNative]::GetMasterVolume()
  $muted = [NovaNative]::GetMasterMute()
  $micMuted = [NovaNative]::GetMicMute()
  $mediaSessions = @(Get-SmtcSessions)
  $script:lastAnyPlaying = [bool]($mediaSessions | Where-Object { $_.isPlaying })

  $payload = @{
    type = 'state'
    volume = if ($vol -ge 0) { $vol } else { 50 }
    muted = $muted
    micMuted = $micMuted
    brightness = $script:wmiBrightVal
    wifiOn = $wifiOn
    wifiName = $script:lastWifiName
    bluetoothOn = $btOn
    cpu = $script:lastCpu
    batteryPercent = $script:lastBatPct
    batteryCharging = $script:lastBatCharging
    hasBattery = $script:hasBat
    overlapTop = $fg.overlapTop
    fullscreen = $fg.fullscreen
    activeWindowTitle = $fg.title
    audioSessions = $script:cachedAudioSessions
    outputDevices = $script:cachedOutputDevices
    mediaSessions = $mediaSessions
    notifications = $script:cachedNotifications
  }
  $json = ($payload | ConvertTo-Json -Compress -Depth 6)
  if ($force -or $json -ne $script:lastEmittedJson -or ($now - $script:lastHeartbeat).TotalSeconds -ge 10) {
    $script:lastEmittedJson = $json
    $script:lastHeartbeat = $now
    Write-Output $json
    [Console]::Out.Flush()
  }
}

function Handle-Command([string]$line) {
  if (-not $line -or -not $line.Trim().StartsWith('{')) { return }
  try {
    $msg = $line | ConvertFrom-Json
    switch ($msg.cmd) {
      'strip_chrome' {
        try {
          $h = [long]$msg.hwnd
          if ($h -ne 0) {
            $script:mainHwnd = $h
            [NovaNative]::StripWindowChrome($h)
          }
        } catch {}
      }
      'notch_bounds' {
        try {
          $script:notchBounds = @{
            left = [int]$msg.left
            top = [int]$msg.top
            right = [int]$msg.right
            bottom = [int]$msg.bottom
          }
        } catch {}
      }
      'ui_active' {
        $script:uiActive = [bool]$msg.active
        if ($script:uiActive) { Emit-State $true }
      }
      'volume' {
        $v = [double]$msg.value
        [NovaNative]::SetMasterVolume([float]($v / 100.0))
      }
      'mute' {
        [NovaNative]::SetMasterMute([bool]$msg.value)
      }
      'app_volume' {
        [NovaNative]::SetAppVolume([int]$msg.pid, [float]([double]$msg.value / 100.0))
      }
      'app_mute' {
        [NovaNative]::SetAppMute([int]$msg.pid, [bool]$msg.value)
      }
      'audio_device' {
        [NovaNative]::SetDefaultOutputDevice([string]$msg.id)
        Emit-State $true
      }
      'mic_mute' {
        [NovaNative]::SetMicMute([bool]$msg.value)
        Emit-State $true
      }
      'brightness' {
        $b = [int][Math]::Max(5, [Math]::Min(100, [double]$msg.value))
        $script:wmiBrightVal = $b
        $px = if ($msg.x -ne $null) { [int]$msg.x } else { 100 }
        $py = if ($msg.y -ne $null) { [int]$msg.y } else { 100 }
        $hasCoords = ($msg.x -ne $null -and $msg.y -ne $null)
        $isInternal = ($msg.internal -ne $null -and [bool]$msg.internal)
        if ($hasCoords -and -not $isInternal) {
          $ok = [NovaNative]::SetDdcBrightnessAt([uint32]$b, $px, $py)
          if (-not $ok -and $script:wmiBright) {
            $null = $script:wmiBright.WmiSetBrightness(1, $b)
          }
        } else {
          if ($script:wmiBright) {
            $null = $script:wmiBright.WmiSetBrightness(1, $b)
          } else {
            $null = [NovaNative]::SetDdcBrightnessAt([uint32]$b, $px, $py)
          }
        }
      }
      'media' {
        $s = Find-SmtcSession ([string]$msg.sessionId)
        $act = [string]$msg.action
        if ($s) {
          if ($act -eq 'playpause') { $null = Await-WinRt ($s.TryTogglePlayPauseAsync()) ([bool]) }
          elseif ($act -eq 'next') { $null = Await-WinRt ($s.TrySkipNextAsync()) ([bool]) }
          elseif ($act -eq 'prev') { $null = Await-WinRt ($s.TrySkipPreviousAsync()) ([bool]) }
          elseif ($act -eq 'seek') {
            $tl = $s.GetTimelineProperties()
            $startTicks = if ($tl) { [long]$tl.StartTime.Ticks } else { 0L }
            $ticks = $startTicks + [long]([double]$msg.positionSec * 10000000)
            $null = Await-WinRt ($s.TryChangePlaybackPositionAsync($ticks)) ([bool])
          }
        } else {
          if ($act -eq 'playpause') { [NovaNative]::SendMediaKey(179) }
          elseif ($act -eq 'next') { [NovaNative]::SendMediaKey(176) }
          elseif ($act -eq 'prev') { [NovaNative]::SendMediaKey(177) }
        }
        Start-Sleep -Milliseconds 90
        Emit-State $true
      }
      'focus_media' {
        $hint = [string]$msg.sessionId
        if ($hint) { [NovaNative]::FocusProcessByName((Map-AppName $hint)) }
      }
      'wifi' {
        if ($script:radios) {
          foreach ($r in $script:radios) {
            if ($r.Kind -eq 'WiFi') {
              $st = if ($msg.enabled) { [Windows.Devices.Radios.RadioState]::On } else { [Windows.Devices.Radios.RadioState]::Off }
              $null = Await-WinRt ($r.SetStateAsync($st)) ([Windows.Devices.Radios.RadioAccessStatus])
            }
          }
        }
        Emit-State $true
      }
      'bluetooth' {
        if ($script:radios) {
          foreach ($r in $script:radios) {
            if ($r.Kind -eq 'Bluetooth') {
              $st = if ($msg.enabled) { [Windows.Devices.Radios.RadioState]::On } else { [Windows.Devices.Radios.RadioState]::Off }
              $null = Await-WinRt ($r.SetStateAsync($st)) ([Windows.Devices.Radios.RadioAccessStatus])
            }
          }
        }
        Emit-State $true
      }
      'refresh' {
        Emit-State $true
      }
    }
  } catch {}
}

# Adaptive low-power stdin read loop (700ms active / 1600ms idle)
$readTask = [Console]::In.ReadLineAsync()
$lastEmit = [DateTime]::MinValue

while ($true) {
  while ($readTask.IsCompleted) {
    $line = $readTask.Result
    if ($line -eq $null) { exit 0 }
    Handle-Command $line
    $readTask = [Console]::In.ReadLineAsync()
  }

  $active = ($script:uiActive -or $script:lastAnyPlaying)
  $pollMs = if ($active) { 700 } else { 1600 }
  $sleepMs = if ($active) { 30 } else { 75 }

  $now = [DateTime]::UtcNow
  if (($now - $lastEmit).TotalMilliseconds -ge $pollMs) {
    $lastEmit = $now
    Emit-State $false
  }

  Start-Sleep -Milliseconds $sleepMs
}
