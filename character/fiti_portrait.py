"""Sample the editable Te Fiti master after evaluating its sculpt layers.
Preserve the 384 by 289 grid in Blender. Rebuild with cast.py -- --fiti.
"""
import bpy
from bisect import bisect_right
from pathlib import Path

N,M=384,288
path=Path(__file__).with_name('TeFitiPortrait.blend')

def portrait():
    with bpy.data.libraries.load(str(path)) as (_,dst):
        dst.objects=['TeFitiPortrait']
    obj=dst.objects[0]
    if not obj or len(obj.data.vertices)!=N*(M+1):
        raise ValueError('Preserve TeFitiPortrait topology when sculpting')
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.update()
    mesh=obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    if len(mesh.vertices)!=N*(M+1):
        raise ValueError("Disable topology modifiers on TeFitiPortrait before export")
    rows=[[(v.co.x,v.co.z,-v.co.y) for v in (mesh.vertices[j*N+i] for i in range(0,N,2))]
          for j in range(0,M+1,2)]
    bpy.data.objects.remove(obj,do_unlink=True)
    # Fit facial features to the evaluated sculpt, including hand edits.
    lines=[row[-N//8:]+row[:N//8+1] for row in rows]
    ys=[line[N//8][1] for line in lines]
    def front(x,y):
        j=max(0,min(len(ys)-2,bisect_right(ys,y)-1))
        def depth(row):
            i=max(0,min(len(row)-2,bisect_right(row,(x,float('inf')))-1))
            a,b=row[i:i+2]
            t=max(0,min(1,(x-a[0])/max(1e-7,b[0]-a[0])))
            return a[2]+(b[2]-a[2])*t
        return depth(lines[j])+(depth(lines[j+1])-depth(lines[j]))*(y-ys[j])/(ys[j+1]-ys[j])
    return rows,front
