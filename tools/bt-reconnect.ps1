# Ask Windows to reconnect a paired Bluetooth speaker without admin rights, using the
# Bluetooth audio driver's one-shot reconnect property (KSPROPSETID_BtAudio / ONESHOT_RECONNECT),
# the same thing the "Connect" button in Settings does.
# Usage: powershell -File bt-reconnect.ps1 -Name 'JBL CINEMA'
param([string]$Name = 'JBL CINEMA')
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Collections.Generic;
public static class BtRe {
  [StructLayout(LayoutKind.Sequential)] struct SP_DEVICE_INTERFACE_DATA { public int cbSize; public Guid g; public int flags; public IntPtr r; }
  [StructLayout(LayoutKind.Sequential)] struct SP_DEVINFO_DATA { public int cbSize; public Guid g; public int inst; public IntPtr r; }
  [DllImport("setupapi.dll", SetLastError=true)] static extern IntPtr SetupDiGetClassDevs(ref Guid g, IntPtr e, IntPtr h, int f);
  [DllImport("setupapi.dll", SetLastError=true)] static extern bool SetupDiEnumDeviceInterfaces(IntPtr s, IntPtr d, ref Guid g, int i, ref SP_DEVICE_INTERFACE_DATA o);
  [DllImport("setupapi.dll", SetLastError=true, CharSet=CharSet.Unicode)] static extern bool SetupDiGetDeviceInterfaceDetail(IntPtr s, ref SP_DEVICE_INTERFACE_DATA d, IntPtr buf, int size, out int req, ref SP_DEVINFO_DATA info);
  [DllImport("setupapi.dll", SetLastError=true, CharSet=CharSet.Unicode)] static extern bool SetupDiGetDeviceRegistryProperty(IntPtr s, ref SP_DEVINFO_DATA d, int p, out int t, byte[] b, int size, out int req);
  [DllImport("setupapi.dll")] static extern bool SetupDiDestroyDeviceInfoList(IntPtr s);
  [DllImport("kernel32.dll", SetLastError=true, CharSet=CharSet.Unicode)] static extern IntPtr CreateFile(string n, uint a, uint sh, IntPtr sa, uint c, uint f, IntPtr t);
  [DllImport("kernel32.dll", SetLastError=true)] static extern bool DeviceIoControl(IntPtr h, uint code, byte[] inb, int inl, IntPtr outb, int outl, out int ret, IntPtr ov);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
  public static List<string> Run(string match) {
    var log = new List<string>();
    Guid cat = new Guid("6994AD04-93EF-11D0-A3CC-00A0C9223196"); // KSCATEGORY_AUDIO
    Guid bt = new Guid("7FA06C40-B8F6-4C7E-8556-E8C33A12E54D");  // KSPROPSETID_BtAudio
    IntPtr set = SetupDiGetClassDevs(ref cat, IntPtr.Zero, IntPtr.Zero, 0x12); // PRESENT | DEVICEINTERFACE
    for (int i = 0; ; i++) {
      var d = new SP_DEVICE_INTERFACE_DATA(); d.cbSize = Marshal.SizeOf(d);
      if (!SetupDiEnumDeviceInterfaces(set, IntPtr.Zero, ref cat, i, ref d)) break;
      var info = new SP_DEVINFO_DATA(); info.cbSize = Marshal.SizeOf(info);
      int req; SetupDiGetDeviceInterfaceDetail(set, ref d, IntPtr.Zero, 0, out req, ref info);
      IntPtr buf = Marshal.AllocHGlobal(req);
      Marshal.WriteInt32(buf, IntPtr.Size == 8 ? 8 : 6);
      string path = null;
      if (SetupDiGetDeviceInterfaceDetail(set, ref d, buf, req, out req, ref info)) path = Marshal.PtrToStringUni(buf + 4);
      Marshal.FreeHGlobal(buf);
      byte[] nb = new byte[1024]; int t, nr; string name = "";
      if (SetupDiGetDeviceRegistryProperty(set, ref info, 0xC, out t, nb, nb.Length, out nr)) name = System.Text.Encoding.Unicode.GetString(nb, 0, Math.Max(0, nr - 2)); // FRIENDLYNAME
      if (path == null || name.IndexOf(match, StringComparison.OrdinalIgnoreCase) < 0) continue;
      IntPtr h = CreateFile(path, 0xC0000000, 3, IntPtr.Zero, 3, 0, IntPtr.Zero);
      if (h == new IntPtr(-1)) { log.Add("open failed " + Marshal.GetLastWin32Error() + " " + name); continue; }
      byte[] prop = new byte[24]; Array.Copy(bt.ToByteArray(), prop, 16);
      BitConverter.GetBytes(0).CopyTo(prop, 16);  // KSPROPERTY_ONESHOT_RECONNECT
      BitConverter.GetBytes(1).CopyTo(prop, 20);  // KSPROPERTY_TYPE_GET
      int ret; bool ok = DeviceIoControl(h, 0x2F0003, prop, 24, IntPtr.Zero, 0, out ret, IntPtr.Zero);
      log.Add((ok ? "reconnect sent: " : "reconnect failed " + Marshal.GetLastWin32Error() + ": ") + name);
      CloseHandle(h);
    }
    SetupDiDestroyDeviceInfoList(set);
    if (log.Count == 0) log.Add("no audio device matching " + match);
    return log;
  }
}
'@
[BtRe]::Run($Name)
