"""Build the three vessels in local space. Run with Blender --background --factory-startup --python character/fleet.py."""
import bpy, random
from mathutils.bvhtree import BVHTree
from mathutils import Vector as V
from math import pi, sin, cos, sqrt
from pathlib import Path
from functools import lru_cache
D=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(913)
rand=random.uniform
wood=['703B2C','87482D','9E5532','9B6442','61342C','B87544']
rope='E3B572'
dark='3A2422'
red='B73821'
bone='FFE4A2'
@lru_cache(None)
def rgb(c):
    return tuple(((int(c[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))
def grid(n,m,fn,c,kind='Timber',loop=False,scale=(1,1)):
    vs,fs,cols,uv=bins.setdefault(kind,([],[],[],[]))
    base=len(vs)
    w=n if loop else n+1
    for j in range(m+1):
        for i in range(w):
            u,v=i/n,j/m
            x,y,z=fn(u,v)
            vs.append((x,-z,y))
            tint=c(u,v) if callable(c) else c
            cols.append(rgb(tint))
            if j<m and i<n:
                a=base+j*w+i;b=base+j*w+(i+1)%w
                fs.append((a,b,b+w,a+w))
                uv.extend([(ix/n*scale[0],1-iy/m*scale[1]) for ix,iy in ((i,j),(i+1,j),(i+1,j+1),(i,j+1))])
def spar(a,b,r,c,end=None,n=7,kind='Timber'):
    p,q=V(a),V(b)
    axis=(q-p).normalized()
    i=axis.orthogonal().normalized()
    k=axis.cross(i)
    if c==rope:kind='Cordage'
    length=(q-p).length
    rows=max(1,min(12,int(length/.74)))
    grid(n,rows,lambda u,v:p.lerp(q,v)+(i*cos(2*pi*u)+k*sin(2*pi*u))*(r if end is None else r+(end-r)*v),c,kind,True,(2*pi*r,length))
    if r>.08 and length>.36 and kind=='Timber':
        for center,radius,sign in [(p,r,-1),(q,end if end is not None else r,1)]:
            grid(n,1,lambda u,v:center+(i*cos(2*pi*u)+k*sin(2*pi*u))*radius*(v if sign<0 else 1-v),c,kind,True,(2*pi*r,r))
def line(a,b,sag=.24,r=.035,c=rope,count=7):
    p=V(a)
    for i in range(count):
        u=(i+1)/count
        q=V(a).lerp(V(b),u)-V((0,sag*4*u*(1-u),0))
        spar(p,q,r,c,n=5);p=q
def ball(p,r,c,kind='Timber'):
    grid(10,7,lambda a,b:(p[0]+r[0]*cos(a*2*pi)*sin(b*pi),p[1]-r[1]*cos(b*pi),p[2]+r[2]*sin(a*2*pi)*sin(b*pi)),c,kind,True)
def binding(x,y,z,r):
    for j in range(3):
        a=y+.078*j
        spar((x,a,z),(x,a+.075,z),r+.03,rope,n=9)
def lamp(x,y,z):
    spar((x,y,z),(x,y-.42,z),.027,dark)
    ball((x,y-.53,z),(.15,.235,.15),'FFB735','Firelight')
    for dy in [-.72,-.35]:spar((x,y+dy,z),(x,y+dy+.06,z),.12,dark)
def deck(x,y,z,w,d,rail=True):
    for j in range(round(d*3)):
        v=z-d/2+(j+.5)*d/round(d*3)
        spar((x-w/2-rand(0,.16),y,v),(x+w/2+rand(0,.16),y,v),.19,random.choice(wood),n=6)
    for s in [-1,1]:
        a=x+s*w*.45
        spar((a,y-.25,z-d*.55),(a,y-.25,z+d*.55),.2,dark)
    if not rail:return
    for s in [-1,1]:
        f=z+s*d*.5
        steps=max(3,round(w/1.6))
        for j in range(steps+1):
            a=x-w*.5+j*w/steps
            spar((a,y-.38,f),(a,y+1.04,f),.089,wood[1])
            binding(a,y+.71,f,.095)
            if j:line((a-w/steps,y+.76,f),(a,y+.76,f),.2)
            if s==1 and j%2==0:lamp(a,y-.08,f+.12)
        spar((x-w*.5,y-.14,f),(x+w*.5,y-.14,f),.15,wood[2])
def hull(x,l,w,height):
    def point(u,v):
        k=max(.0001,sin(pi*u))**.57
        return (x+w*k*sin((v-.5)*pi),-.98+height*(1-cos((v-.5)*pi))*k+height*1.42*(1-k),l*(u-.5))
    for j in range(14):
        grid(38,2,lambda u,v:point(u,(j+.02+.96*v)/14),red if j in (1,12) else random.choice(wood),'Planking',False,(l,.48))
    for v in [0,1,.11,.89]:
        for j in range(28):
            spar(point(j/28,v),point((j+1)/28,v),.11 if v in (0,1) else .045,bone if v in (.11,.89) else wood[1])
    for s in [-1,1]:
        z=s*l*.5;y=height*1.42-.98
        spar((x,y-.45,z),(x,y+.48,z+s*.56),.32,red,.07)
        ball((x,y,z),(.34,.32,.3),rope)
def lodge(x,y,z,w,h):
    # Vertical split bamboo, shadowed entrance and overlapping thatch skirts.
    for i in range(46):
        a=i*2*pi/46
        if min(i,46-i)<4:continue
        p=x+w*.47*sin(a);q=z+w*.36*cos(a)
        spar((p,y,q),(p,y+h,q),w*.036,random.choice(wood),n=5)
    for j in range(3):
        for i in range(52):
            a=i*2*pi/52
            f=.69-j*.16
            spar((x+w*f*sin(a),y+h-.24+j*.51+rand(-.15,.15),z+w*f*.81*cos(a)),(x+w*(f-.27)*sin(a),y+h+.66+j*.51,z+w*(f-.27)*.81*cos(a)),w*.054,random.choice(['B87736','DB9950','93532A','DCA456']),w*.031,n=5,kind='Thatch')
    # A loose skirt of split palm leaves covers the cut ends of the roof.
    for j in range(84):
        a=j*2*pi/84
        length=.59+.24*sin(7*j)+.16*cos(11*j)
        def strip(u,v):
            theta=a+(.065*u-.032)*(1-.5*v)
            radius=.52+.209*v
            return (x+w*radius*sin(theta),y+h+.34-v*length-.12*v*v,z+w*radius*.81*cos(theta))
        grid(2,3,strip,['855126','B37B39','C28C47','DFA85C'][j%4],'Thatch',False,(.13,length))
    for s in [-1,1]:
        spar((x+s*w*.23,y,z+w*.34),(x+s*w*.23,y+h,z+w*.34),.105,red)
        lamp(x+s*w*.27,y+h,z+w*.39)
def lookout(x,z,y,w,d,h,shift):
    top=x+shift
    for s in [-1,1]:
        for k in [-1,1]:
            p=(x+s*w*.47,y,z+k*d*.46)
            q=(top+s*w*.33,y+h+.48,z+k*d*.29)
            spar(p,q,.19,wood[0],.133)
            spar(p,(top-s*w*.33,y+h,z+k*d*.29),.092,wood[3])
            line(p,(top+s*w*.33,y+h,z-k*d*.29),.11,.06)
    for j in range(11):
        t=j/10
        a=x+shift*t+w*(.47-.14*t)
        b=z+d*(.46-.17*t)
        spar((a-.82,y+t*h,b+.03),(a+.16,y+t*h,b+.03),.058,rope)
    deck(top,y+h,z,w*.88,d*.85)
    lodge(top,y+h,z,w*.56,2.25)
def palm(x,y,z,h,lean):
    def stem(u):return V((x+lean*u*u,y+h*u,z+.41*sin(pi*u)))
    for j in range(15):spar(stem(j/15),stem((j+1)/15),.19-.006*j,wood[j%4],.178-.006*j)
    for i in range(13):
        a=i*2.4;rise=rand(.6,1.52)
        axis=V((sin(a),0,cos(a)));side=V((cos(a),0,-sin(a)))
        def mid(t):return stem(1)+axis*t*h*.54+V((0,h*(rise*t-1.38*t*t)*.56,0))
        shade=random.choice(['387334','688A25','ADBD38','246043'])
        for j in range(11):
            for s in [-1,1]:
                t=j/12
                tip=mid(t+.17)+side*s*h*.094*sin(pi*(t+.07))-V((0,.28,0))
                grid(1,1,lambda u,v:mid(t+.093*u).lerp(tip,v*.97),shade,'Fronds')
def sail(x,y,z,side,w,h,color):
    # Concave leading edge and curved battens over a wind-filled linen surface.
    def cloth(u,v):
        breadth=w*(.11+.89*sin(v*pi*.64)**.72)
        a=x+side*(u*breadth+v*.19*h)
        b=y+h*v+(u**2)*h*(.49*v-.24)-.08*h*sin(u*pi)
        return V((a,b,z+w*(.31*sin(pi*u)*sin(v*pi*.9)+.19*u+.016*sin(21*v)*sin(pi*u))))
    grid(32,28,cloth,color,'Canvas')
    spar((x,y,z),(x*.79,2.31,z+.35),.164,wood[0])
    for u in [0,1]:
        for j in range(14):spar(cloth(u,j/14),cloth(u,(j+1)/14),.086,wood[1])
    for j in range(1,7):
        v=j/6
        for k in range(12):spar(cloth(k/12,v),cloth((k+1)/12,v),.036 if j<6 else .071,rope)
    line(cloth(1,1),(x,y-1,z),.67,.051)
    line(cloth(0,1),(x-side*2,y-1,z+2),.31)
def mast(x,y,z,h):
    spar((x,y,z),(x-.54,y+h,z),.24,wood[2],.1)
    for i in range(5):binding(x-.54*i/5,y+h*i/5,z,.24-.14*i/5)
    for s in [-1,1]:
        line((x-.54,y+h-.32,z),(x+3*s,y,z+3),.34,.052)
    grid(16,2,lambda u,v:(x-.54+3.4*u,y+h-.79*v*(1-u*.85)-u*.56,z+.33*sin(u*9)),red,'Fronds')
def cargo(x,y,z):
    # Lidded storage baskets in coiled cane.
    for j in range(7):
        r=.44+.055*sin(j*.5)
        spar((x,y+.12*j,z),(x,y+.12*j+.115,z),r,'CD8B49' if j%2 else 'AE6032',n=11)
    ball((x,y+.84,z),(.47,.086,.47),rope)
    for j in range(6):
        a=j*pi/3
        p=x+.48*sin(a);q=z+.48*cos(a)
        spar((p,y,q),(p,y+.9,q),.044,dark)
def banner(a,b,depth):
    line(a,b,.67,.05)
    for j in range(9):
        def pennant(u,v):
            f=(j+.25+.5*u+(1-2*u)*v*.24)/9
            return V(a).lerp(V(b),f)+V((0,-2.68*f*(1-f)-depth*v,.19*v))
        grid(2,3,pennant,[red,bone,'D47821'][j%3],'Fronds')
def build(name,index):
    global bins
    bins={}
    big=index==1
    w=14 if big else 7
    for s in ([-1,0,1] if big else [-1,1]):
        hull(s*w*.31,21 if big else 14,2.2 if big else 1.34,3.21 if big else 2.77)
    deck(0,2.45,0,w,13 if big else 8)
    if big:
        deck(0,3.12,0,15,10,False)
        lookout(-1.6,-1,3.16,9,8,5,-.65)
        lookout(-2.25,-1,8.16,5.4,5.7,4.52,.94)
        lodge(4,3.2,1.3,4.25,2.91)
        lodge(-3,3.2,1,4,2.35)
        # Projecting market gallery, lashings, rain canopy and rope stays.
        deck(.35,6.42,3.12,10.3,2.4)
        for i in range(6):
            a=-4.28+i*1.84
            spar((a,3.2,3.41),(a+.16,6.52,4.07),.141,wood[1])
            spar((a,3.62,3.41),(a+.98,6.24,4.07),.085,wood[4])
            binding(a+.16,6.12,4.07,.16)
            cargo(a+.41,6.61,3.37)
        lookout(4.11,-1.74,3.22,4.05,4.14,6.82,.61)
        banner((-1.25,16.8,1),(5.1,11.1,1.16),1.23)
        banner((-5.47,9.1,2.1),(4.85,7.4,4.12),.79)
        for k in range(3):
            line((-5.47,9.1+k*.39,2.1),(-7,3.3,5.3-k*.43),.23)
            line((4.97,11.3+k*.39,1.27),(7,3.3,5.3-k*.43),.26)
        mast(-1.16,12.8,-1.8,8.2)
        sail(-4,7,-2.6,-1,7.8,10.6,'D75826')
        sail(2.8,5,-2.8,1,7.2,8.42,'F29238')
        sail(.26,12,-3,1,4.56,6.22,'D9702F')
        for x,y,z,h,dx in [(-3,12.8,-.1,6,-1.4),(5,3.36,0,9,2.1),(-5,3.3,1,9,-2.45),(2,8,-3,7,.67)]:palm(x,y,z,h,dx)
        for s in [-1,1]:
            for j in range(4):
                a=(s*(2.65+j*1.14),3.21,4.91-j*.58)
                spar(a,(a[0]+s*1.16,6+j*.89,a[2]+2.03),.28,bone,.032)
            line((-1.7,20,-1),(s*7,3.2,5),1.5)
    else:
        s=index-1
        mast(s,2.4,-2,10 if s<0 else 8)
        lodge(-s*.94,2.6,-.9,3.4,2.12)
        sail(.45*s,3,-1.7,s,5.5,8.35 if s<0 else 6.41,'EC8B43' if s<0 else 'D94C28')
        if s>0:
            lookout(.3,-1,2.6,4,4,3.1,-.3)
            palm(.5,5.7,-1,5.4,1.45)
        else:
            sail(.5,5,-3,1,3.1,4.2,'F4B450')
            palm(-1.74,2.6,-1,5.6,-1.3)
        for j in range(3):cargo((2.65-.84*j)*s,2.67,1.82)
        banner((s,10 if s<0 else 8,-1.4),(s*3.3,3.56,3.87),.68)
        for j in range(3):line((s,9.6+j*.43,-1.5),(-s*3.32,3.4,3.23-.57*j),.44)
    # Sample the entire vessel together so a roof shades the gallery beneath it.
    points,faces=[],[]
    for vs,fs,_,_ in bins.values():
        base=len(points)
        points.extend(vs)
        faces.extend(tuple(base+i for i in face) for face in fs)
    tree=BVHTree.FromPolygons(points,faces)
    rays=[V((cos(i*2.4)*sqrt(1-z*z),sin(i*2.4)*sqrt(1-z*z),z))
          for i in range(22) for z in [(i+.5)/11-1]]
    for tag,(vs,fs,cols,uv) in bins.items():
        mesh=bpy.data.meshes.new(name+tag)
        mesh.from_pydata(vs,[],fs);mesh.update()
        mat=bpy.data.materials.new(name+tag);mat.use_nodes=True;mat.use_backface_culling=False
        attr=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
        uvmap=mesh.uv_layers.new(name='Grain')
        for loop,pair in zip(uvmap.data,uv):loop.uv=pair
        for vert,pt,c in zip(mesh.vertices,attr.data,cols):
            if tag=='Firelight':
                pt.color=(*c,1)
                continue
            normal=vert.normal
            origin=vert.co+normal*.026
            shade=weight=0
            for ray in rays:
                facing=normal.dot(ray)
                if facing<=0:continue
                weight+=facing
                hit=tree.ray_cast(origin,ray,3.8)[3]
                if hit is not None:shade+=facing*(1-hit/3.8)
            light=max(.22,1-1.08*shade/max(.001,weight))
            pt.color=(*(channel*light for channel in c),1)
        nodes=mat.node_tree.nodes
        color=nodes.new('ShaderNodeVertexColor');color.layer_name='Color'
        bs=nodes.get('Principled BSDF')
        mat.node_tree.links.new(color.outputs['Color'],bs.inputs['Base Color'])
        mesh.materials.append(mat)
        for poly in mesh.polygons:poly.use_smooth=True
        obj=bpy.data.objects.new(name+tag,mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj.location=((index-1)*15,17 if big else 0,0)
for index,name in enumerate(['Kite','Orchard','Heron']):build(name,index)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(D/'RaiderFleet.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(D/'RaiderFleet.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE')

