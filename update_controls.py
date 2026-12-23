import json, math, time
from pathlib import Path

def onFrameStart(frame):
    b = parent()
    now = time.monotonic()
    if now - b.fetch('last_update', 0) < 1/30: return
    dt = min(.1, now - b.fetch('last_update', now - 1/30))
    b.store('last_update', now)
    data = b.fetch('latest', {})
    path = Path(b.par.Statefile.eval())
    try:
        stamp = path.stat().st_mtime_ns
        if stamp != b.fetch('stamp', 0):
            data = json.loads(path.read_text())
            b.store('latest', data); b.store('stamp', stamp)
    except (OSError, ValueError): pass
    live = bool(data.get('tracked')) and time.time() - data.get('time', 0) < .8
    elapsed = now - b.fetch('start_time', now)
    if not b.fetch('start_time', 0): b.store('start_time', now)
    targets = [data.get('x', .5), data.get('y', .5), data.get('pinch', 0), data.get('open', .5)] if live else [.5+.12*math.sin(elapsed*.27), .5+.10*math.cos(elapsed*.33), .18+.12*math.sin(elapsed*.5), .5]
    alpha = 1-math.exp(-dt*11)
    for name, value in zip(('Handx','Handy','Pinch','Openness'), targets):
        p=b.par[name]; p.val=float(p.eval())+(float(value)-float(p.eval()))*alpha
    previous = b.fetch('was_pinching', False)
    pinching = live and float(data.get('pinch', 0)) > .7
    pulse = float(b.par.Burst.eval())*math.exp(-dt*2.6)
    if previous and live and float(data.get('pinch', 0)) < .3: pulse=1.
    if pinching or not live or float(data.get('pinch', 0)) < .3: b.store('was_pinching', pinching)
    b.par.Burst = pulse
    b.par.Tracking = int(live)
    b.par.Clock = elapsed
    if live: b.store('tracked_frames', b.fetch('tracked_frames', 0)+1)
    if now-b.fetch('last_status',0)>1:
        b.store('last_status',now)
        (path.parent/'td_status.json').write_text(json.dumps({'time':time.time(),'clock':elapsed,'tracking':live,'tracked_frames':b.fetch('tracked_frames',0),'x':b.par.Handx.eval(),'y':b.par.Handy.eval(),'pinch':b.par.Pinch.eval(),'shader_errors':b.op('energy_field').errors()}))
    return
