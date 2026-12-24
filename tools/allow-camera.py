"""Persistently allow the camera for http://127.0.0.1:8420 in the vision.ai Edge profile.
Run with the output Edge closed. CDP grantPermissions is cleared when the debugger detaches,
which left a hidden permission prompt on the projector and timed out every camera request."""
import json, sys
from pathlib import Path
prefs = Path(sys.argv[1]) / 'Default' / 'Preferences'
data = json.loads(prefs.read_text(encoding='utf-8'))
ex = data.setdefault('profile', {}).setdefault('content_settings', {}).setdefault('exceptions', {})
ex.setdefault('media_stream_camera', {})['http://127.0.0.1:8420,*'] = {'setting': 1}
prefs.write_text(json.dumps(data), encoding='utf-8')
print('camera allowed in', prefs)
