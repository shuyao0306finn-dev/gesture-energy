"""Execute inside TouchDesigner Textport with exec(open(...).read())."""
from pathlib import Path
import json, traceback
ROOT = Path('/Users/finn/Documents/ChatGPT/touchdesigner/gesture-energy')
try:
    b = op('/project1').create('baseCOMP', 'gesture_energy')
    b.nodeX=900; b.nodeY=-350
    page=b.appendCustomPage('Gesture')
    for name, default in [('Handx',.5),('Handy',.5),('Pinch',.1),('Openness',.5),('Tracking',0),('Burst',0),('Clock',0)]:
        par=page.appendFloat(name)[0]; par.val=default
    page.appendStr('Statefile')[0].val=str(ROOT/'gesture_state.json')
    shader=b.create('textDAT','energy_shader'); shader.text=(ROOT/'energy.frag').read_text(encoding='utf-8')
    glsl=b.create('glslTOP','energy_field'); glsl.par.pixeldat=shader
    glsl.par.outputresolution='custom'; glsl.par.resolutionw=960; glsl.par.resolutionh=600
    glsl.par.vec0name='uControl'
    glsl.par.vec1name='uMotion'
    for suffix,name in zip('xyzw',('Handx','Handy','Pinch','Openness')):
        glsl.par['vec0value'+suffix].expr='parent().par.'+name
    for suffix,name in zip('xyz',('Clock','Tracking','Burst')):
        glsl.par['vec1value'+suffix].expr='parent().par.'+name
    out=b.create('nullTOP','OUT_ENERGY'); out.inputConnectors[0].connect(glsl); out.display=True
    run=b.create('executeDAT','gesture_update'); run.text=(ROOT/'update_controls.py').read_text(encoding='utf-8'); run.par.framestart=True
    notes=b.create('textDAT','README'); notes.text='GESTURE ENERGY / 手势能量场\n运行 start.command，打开 http://localhost:8765\n点击开启摄像头，允许摄像头权限。\n移动手掌：移动能量场；拇指食指捏合：聚拢；松开：冲击波。\n无手时为自动演示，页面也提供鼠标测试。\n双击 OUT_ENERGY 的查看器或右键 View 看大图。\n识别在本机完成，不上传摄像头画面。'
    for node,x,y in [(shader,-400,0),(glsl,-100,0),(out,180,0),(run,-400,-220),(notes,-100,-220)]: node.nodeX=x;node.nodeY=y
    glsl.cook(force=True)
    b.save(str(ROOT/'GestureEnergy.tox'))
    ui.panes.current.owner=b
    root.time.play = True
    project.save(str(ROOT/'GestureEnergy.toe'))
    result={'component':b.path,'errors':list(glsl.errors()),'resolution':[glsl.width,glsl.height]}
    (ROOT/'td_build_result.json').write_text(json.dumps(result))
    print('GESTURE_ENERGY_BUILD',result)
except Exception:
    (ROOT/'td_build_error.txt').write_text(traceback.format_exc())
    raise
