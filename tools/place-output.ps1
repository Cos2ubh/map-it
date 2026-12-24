# Close any stale vision.ai output window, open a fresh one, move it onto the projector.
# Usage: pwsh -File place-output.ps1 [-X 1920] [-W 1280] [-H 720]
param([int]$X = 1920, [int]$Y = 0, [int]$W = 1280, [int]$H = 720, [switch]$CloseOnly, [switch]$MoveOnly)

Add-Type @"
using System; using System.Runtime.InteropServices; using System.Text;
public class MapWin {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc p, IntPtr l);
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int ht, bool r);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
}
"@

function Find-Output {
  $script:hits = @()
  [MapWin]::EnumWindows({ param($h, $l)
    if ([MapWin]::IsWindowVisible($h)) {
      $sb = New-Object System.Text.StringBuilder 256
      [void][MapWin]::GetWindowText($h, $sb, 256)
      if ($sb.ToString() -like 'vision.ai*Output*') { $script:hits += $h }
    }
    $true }, [IntPtr]::Zero) | Out-Null
  $script:hits
}

if (-not $MoveOnly) {
  foreach ($h in Find-Output) { [MapWin]::PostMessage($h, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero) | Out-Null }  # WM_CLOSE
  Start-Sleep -Seconds 1
  if ($CloseOnly) { return }
  Start-Process "C:\Program Files\Google\Chrome\Application\chrome.exe" -ArgumentList '--new-window', '--app=http://127.0.0.1:8420/'
}

$h = $null
for ($i = 0; $i -lt 20 -and -not $h; $i++) { Start-Sleep -Milliseconds 500; $h = Find-Output | Select-Object -First 1 }
if (-not $h) { Write-Error 'Output window did not appear'; exit 1 }
[MapWin]::ShowWindow($h, 9) | Out-Null
[MapWin]::MoveWindow($h, $X, $Y, $W, $H, $true) | Out-Null
"placed output window $h at $X,$Y"
