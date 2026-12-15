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
    # Keep cheek width above a narrower jaw and a softly rounded chin.
    width=1+.045*exp(-((y+163)/22)**2)-.035*exp(-((y+119)/32)**2)+.026*exp(-((y+51)/46)**2)
    height=y+6.2*exp(-((y+178)/21)**2)
    mask=max(0,min(1,z/94))
    cheek=6.4*dab(87,-45,43,33)+3.2*dab(54,-74,38,27)
    jaw=4*dab(19,-142,52,25)-2.6*dab(62,-92,12,12)
    nose=3.8*dab(0,-49,24,16)+5.1*dab(27,-54,14,11)-2.4*dab(24,-65,9,6)-3.2*dab(0,-19,16,32)
    socket=1.7*dab(71,-21,42,10)-2.8*dab(85,19,45,14)
    vertex.co=(x*width*.001,-(z+mask*(cheek+jaw+nose+socket))*.001,height*.001)
mesh.update()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'PortraitMaster.blend'),compress=True)
