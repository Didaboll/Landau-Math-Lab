"""CI wrapper: start the real Astro preview, then run the validated P07 suite."""
import os
import signal
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = os.environ.get('LANDAU_BASE', '/').rstrip('/') + '/'
URL = 'http://127.0.0.1:4321' + BASE
args = [sys.executable, str(ROOT/'scripts/check_p07_browser.py'), '--base-url', URL]
if os.environ.get('P07_CHROMIUM'):
    args += ['--chromium', os.environ['P07_CHROMIUM']]
if os.environ.get('P07_BROWSER_EVIDENCE'):
    args += ['--out', os.environ['P07_BROWSER_EVIDENCE']]
# Direct workspace invocation passes --ignore-lock to Astro, keeping preview in foreground.
cmd = ['npm', 'run', 'preview', '--workspace', '@landau/web', '--', '--ignore-lock']
with subprocess.Popen(cmd, cwd=ROOT, start_new_session=True) as proc:
    try:
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        for _ in range(60):
            if proc.poll() is not None:
                raise RuntimeError('Preview terminated')
            try:
                with opener.open(URL, timeout=1) as resp:
                    if resp.status == 200:
                        break
            except OSError:
                pass
            time.sleep(.5)
        else:
            raise RuntimeError('Preview unavailable')
        subprocess.run(args,cwd=ROOT,check=True)
    finally:
        try: os.killpg(proc.pid, signal.SIGTERM)
        except ProcessLookupError: pass
        try: proc.wait(timeout=10)
        except subprocess.TimeoutExpired:
            os.killpg(proc.pid, signal.SIGKILL)
            proc.wait()
