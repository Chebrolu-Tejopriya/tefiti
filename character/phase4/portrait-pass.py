"""Apply the lagoon portrait study once, always starting from the archived neutral."""
from pathlib import Path
from math import exp
import bpy

folder=Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(folder/'phase1'/'PortraitMaster.blend'))
mesh=bpy.data.meshes['PortraitMaster']
assert len(mesh.vertices)==384*289
for vertex in mesh.vertices:
    x,z,y=vertex.co
    x,y,z=x*1000,y*1000,-z*1000
    def dab(a,b,w,h):
        return exp(-((abs(x)-a)/w)**2-((y-b)/h)**2)
    # Broaden the chin in section without pulling on the temples.
    width=1+.087*exp(-((y+157)/29)**2)+.024*exp(-((y+85)/49)**2)
    height=y+4.6*exp(-((y+178)/21)**2)
    mask=max(0,min(1,z/94))
    cheek=5.4*dab(92,-48,41,32)+2.1*dab(54,-76,31,22)
    jaw=4*dab(19,-142,52,25)-2.6*dab(62,-92,12,12)
    nose=4.1*dab(28,-54,13,10)-2.4*dab(24,-65,9,6)-3.2*dab(0,-19,16,32)
    socket=2.3*dab(71,-21,42,8)-2*dab(85,19,45,13)
    vertex.co=(x*width*.001,-(z+mask*(cheek+jaw+nose+socket))*.001,height*.001)
mesh.update()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'PortraitMaster.blend'),compress=True)
