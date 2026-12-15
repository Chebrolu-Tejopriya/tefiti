"""Bake local occlusion into editable point colors before exporting Te Fiti."""
from math import cos, sin, sqrt
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def bake_island():
    bpy.context.view_layer.update()
    groups = {}
    for ob in bpy.context.scene.objects:
        if ob.type != 'MESH':
            continue
        joint = ob.parent.name
        if joint in ('Head','Crown','TeFiti') or joint.startswith('Wrist'):
            if ob.active_material.name in ('519643','205b31','287239'):
                # The crown is rigid against the forehead. Keep the moving hands
                # independent so an open palm never carries a torso shadow.
                key = 'portrait' if joint in ('Head','Crown') else joint
                groups.setdefault(key, []).append(ob)

    for key,objects in groups.items():
        points, faces = [], []
        for ob in objects:
            start = len(points)
            points.extend(ob.matrix_world @ v.co for v in ob.data.vertices)
            faces.extend(tuple(start+i for i in p.vertices) for p in ob.data.polygons)
        tree = BVHTree.FromPolygons(points, faces)
        samples = 28 if key == 'portrait' else 14
        directions = []
        for j in range(samples):
            r = sqrt((j+.5)/samples)
            directions.append(Vector((r*cos(j*2.39996),r*sin(j*2.39996),sqrt(1-r*r))))
        distance = .079 if key.startswith('Wrist') else .19
        for ob in objects:
            mesh = ob.data
            world = ob.matrix_world
            normals = world.to_3x3().inverted().transposed()
            color = mesh.color_attributes.new(name='Canopy shade',type='BYTE_COLOR',domain='POINT')
            mesh.color_attributes.active_color = color
            values = []
            for v in mesh.vertices:
                n = (normals @ v.normal).normalized()
                origin = world @ v.co + n*.0012
                frame = n.to_track_quat('Z','Y')
                shadow = 0
                for ray in directions:
                    hit = tree.ray_cast(origin,frame @ ray,distance)[3]
                    if hit is not None:
                        shadow += 1-hit/distance
                values.append(shadow/samples)
            # Filter over actual mesh edges to preserve the gaps between fingers.
            edges = [tuple(e.vertices) for e in mesh.edges]
            for _ in range(3):
                total = [2*v for v in values]
                weights = [2]*len(values)
                for a,b in edges:
                    total[a]+=values[b]
                    total[b]+=values[a]
                    weights[a]+=1
                    weights[b]+=1
                values=[v/w for v,w in zip(total,weights)]
            for pixel,v in zip(color.data,values):
                pixel.color=(1-.84*v,1-.71*v,1-.42*v,1)
