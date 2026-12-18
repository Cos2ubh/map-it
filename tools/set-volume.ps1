# Set the Windows master volume (0-100) of the default playback device and unmute it. No admin needed.
param([int]$Percent = 100)
Add-Type -TypeDefinition @"
using System; using System.Runtime.InteropServices;
[Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface VIAudioEndpointVolume { int a(); int b(); int c(); int d(); int SetMasterVolumeLevelScalar(float level, Guid ctx);
  int e(); int GetMasterVolumeLevelScalar(out float level); int f(); int g(); int h(); int i(); int SetMute(bool mute, Guid ctx); }
[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface VIMMDevice { int Activate(ref Guid iid, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface VIMMDeviceEnumerator { int a(); int GetDefaultAudioEndpoint(int flow, int role, out VIMMDevice d); }
[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class VMMDeviceEnumerator {}
public static class Vol {
  public static float Set(float v) {
    var en = (VIMMDeviceEnumerator)new VMMDeviceEnumerator(); VIMMDevice d; en.GetDefaultAudioEndpoint(0, 1, out d);
    var iid = typeof(VIAudioEndpointVolume).GUID; object o; d.Activate(ref iid, 23, IntPtr.Zero, out o);
    var ev = (VIAudioEndpointVolume)o; ev.SetMute(false, Guid.Empty); ev.SetMasterVolumeLevelScalar(v, Guid.Empty);
    float now; ev.GetMasterVolumeLevelScalar(out now); return now; } }
"@
"master volume now: {0:P0}" -f [Vol]::Set($Percent / 100)
