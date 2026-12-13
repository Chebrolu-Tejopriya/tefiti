"""Navigator portrait master. Section rows describe the front half of the
head in mm. Each column gives an offset from the skull at 15 mm intervals.
The lower resolution game surface uses every other master edge loop.
"""
from math import exp, sin, cos, pi
import numpy as np
import bpy

# Height, half width, front, back and cheek-to-bridge depth corrections.
SECTIONS = [
 (-178,1,99,98,   0,0,0,0,0,0,0,0,0,0),
 (-173,35,121,56, 1,1,0,0,0,0,0,0,0,0),
 (-159,66,137,5,  5,5,3,2,0,0,0,0,0,0),
 (-144,87,142,-42,8,7,5,3,2,1,0,0,0,0),
 (-129,102,145,-71,2,3,5,5,4,3,2,0,0,0),
 (-114,115,149,-95,8,8,9,7,4,4,4,2,0,0),
 (-101,124,152,-113,12,12,11,8,3,4,6,4,2,0),
 (-89,131,154,-125,10,12,10,6,3,7,10,9,4,1),
 (-76,138,155,-135,10,11,8,5,7,12,15,13,7,3),
 (-67,142,156,-142,16,13,14,8,10,15,18,16,10,4),
 (-59,145,156,-147,29,26,24,12,12,16,20,18,11,5),
 (-49,148,156,-152,39,34,25,13,12,17,21,20,13,7),
 (-37,151,156,-158,36,29,16,8,10,14,19,20,15,8),
 (-23,153,155,-162,26,19,7,0,-2,1,7,12,12,6),
 (-10,154,155,-166,18,12,1,-7,-12,-12,-7,3,7,5),
 (5,154,154,-169,13,8,-2,-10,-16,-17,-11,-4,3,3),
 (22,154,153,-172,9,7,0,-4,-8,-9,-6,-1,3,2),
 (39,153,152,-174,6,6,5,6,7,6,5,4,3,1),
 (55,151,150,-174,3,4,5,6,7,6,4,2,0,0),
 (78,149,149,-171,1,1,2,2,2,1,0,0,0,0),
 (112,143,141,-160,0,0,0,0,0,0,0,0,0,0),
 (158,127,119,-134,0,0,0,0,0,0,0,0,0,0),
 (190,82,78,-104,0,0,0,0,0,0,0,0,0,0),
 (207,42,37,-63,0,0,0,0,0,0,0,0,0,0),
 (212,1,-12,-13,0,0,0,0,0,0,0,0,0,0)]

def sculpt(interp, smooth):
    def surface(x,y,z,row):
        a=abs(x)
        correction=interp([(v,) for v in row[4:]]+[(0,)],min(10,a/15))[0]
        # Nasal wings, philtrum ridges, lip corners and the lower lid shelf.
        def dab(cx,cy,w,h):
            return exp(-((a-cx)/w)**2-((y-cy)/h)**2)
        return (z+correction-4*dab(23,-65,10,5)+2.4*dab(10,-78,6,10)
                -2.6*dab(61,-94,9,9)+2.8*dab(72,-22,37,7)
                +1.6*sin(x*.023)*dab(85,-46,38,31))
    def head(u,v):
        a=2*pi*u
        row=interp(SECTIONS,v*(len(SECTIONS)-1))
        y,w,z,b=row[:4]
        x=w*sin(a)
        if cos(a)<0:return x,y,b*(-cos(a))
        z*=cos(a)**.84
        return x,y,z+(surface(x,y,z,row)-z)*smooth(0,.42,cos(a))
    return head

def master(path,grid,head,skin):
    # Keep the artist's source separate from all generated outputs.
    if not path.exists():
        obj=grid('PortraitMaster',384,288,head,skin,True)
        obj.select_set(True)
        bpy.context.view_layer.objects.active=obj
        for area in bpy.context.screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.region_3d.view_distance=.82
                space.region_3d.view_rotation=(.707107,.707107,0,0)
                space.region_3d.view_perspective='ORTHO'
                space.shading.color_type='MATERIAL'
                space.overlay.show_overlays=False
        bpy.ops.wm.save_as_mainfile(filepath=str(path),copy=True,compress=True)
        data=obj.data
        bpy.data.objects.remove(obj,do_unlink=True)
    else:
        with bpy.data.libraries.load(str(path),link=False) as (source,dest):
            if 'PortraitMaster' not in source.meshes:raise ValueError('Missing PortraitMaster mesh')
            dest.meshes=['PortraitMaster']
        data=dest.meshes[0]
    if len(data.vertices)!=384*289:raise ValueError('Preserve the master vertex layout')
    # Light smoothing before downsampling removes small ridges between
    # the hand-authored sections. Keep the editable source untouched.
    raw=np.empty(384*289*3,dtype=np.float32)
    data.vertices.foreach_get('co',raw)
    coords=raw.reshape(289,384,3)[:,:,[0,2,1]]*[1000,1000,-1000]
    for _ in range(12):
        coords[1:-1,:,2]=(coords[:-2,:,2]+2*coords[1:-1,:,2]+coords[2:,:,2])*.25
        coords[:,:,2]=(np.roll(coords[:,:,2],1,1)+2*coords[:,:,2]+np.roll(coords[:,:,2],-1,1))*.25
    game=coords[::2,::2]
    def sample(u,v):return tuple(game[round(v*144),round(u*192)%192])
    # Project facial attachments onto the actual edited game surface.
    # Split each quad along its diagonal and interpolate barycentrically.
    slices=game[:,np.arange(-48,49)]
    a=slices[:-1,:-1]; b=slices[:-1,1:]; c=slices[1:,1:]; d=slices[1:,:-1]
    triangles=np.stack([np.stack([a,b,c],2),np.stack([a,c,d],2)]).reshape(-1,3,3)
    bins={}
    for i,tri in enumerate(triangles):
        lower=np.floor(tri[:,:2].min(0)/8).astype(int)
        upper=np.floor(tri[:,:2].max(0)/8).astype(int)
        for j in range(lower[0],upper[0]+1):
            for k in range(lower[1],upper[1]+1):
                bins.setdefault((j,k),[]).append(i)
    from functools import lru_cache
    @lru_cache(maxsize=32768)
    def front(x,y):
        ids=bins.get((int(x//8),int(y//8)),[])
        tri=triangles[ids]
        base=tri[:,0]
        u=tri[:,1]-base; v=tri[:,2]-base
        den=u[:,0]*v[:,1]-u[:,1]*v[:,0]
        dx=x-base[:,0]; dy=y-base[:,1]
        den[abs(den)<1e-10]=np.nan
        q=(dx*v[:,1]-dy*v[:,0])/den
        r=(dy*u[:,0]-dx*u[:,1])/den
        inside=(q>=-1e-6)&(r>=-1e-6)&(q+r<=1.000001)
        if not inside.any():raise ValueError(f'Attachment outside face at {x}, {y}')
        return float((base[:,2]+q*u[:,2]+r*v[:,2])[inside].max())
    return sample,front
