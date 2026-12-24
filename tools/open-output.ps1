# Open the vision.ai output in its own Microsoft EDGE instance (separate profile, DevTools
# port 9333) on the projector, closing any old output window first. Then run fullscreen.mjs.
# Why Edge: on this laptop Chrome can't open the Brio webcam (NotReadable / "Permission
# denied by system"), Edge opens it at 1920x1080@30. -Chrome switches back for testing.
param([int]$X = 1920, [int]$Y = 0, [switch]$Chrome)
$root = Split-Path $PSScriptRoot -Parent

# Close a stale output window (old normal-profile one or a previous instance).
. (Join-Path $PSScriptRoot 'place-output.ps1') -CloseOnly

if ($Chrome) {
  $exe = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
  $browserProfile = Join-Path $root '.run\chrome-output-profile'
} else {
  $exe = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
  $browserProfile = Join-Path $root '.run\edge-output-profile'
}
$browserArgs = @("--user-data-dir=`"$browserProfile`"", '--remote-debugging-port=9333', '--no-first-run',
  '--no-default-browser-check', '--window-size=1280,720', '--app=http://127.0.0.1:8420/')
# Start-Process so this script doesn't block waiting for the browser to exit.
Start-Process $exe -ArgumentList $browserArgs
Start-Sleep -Seconds 4
# The browser ignores --window-position here (opens on the laptop), so move it ourselves.
. (Join-Path $PSScriptRoot 'place-output.ps1') -MoveOnly -X $X -Y $Y
"output opened at $X,$Y with $(Split-Path $exe -Leaf)"
