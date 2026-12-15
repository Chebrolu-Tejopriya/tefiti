"""Run with Blender 5.3 --background --factory-startup --python character/build.py.
Coordinates in the design functions are right, up, forward in millimetres.
"""
import bpy, random
import numpy as np
from pathlib import Path
from math import pi, sin, cos, exp, sqrt
from mathutils import Vector
D=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
random.seed(71)
def xyz(p):
    x,y,z=p
    return x*.001,-z*.001,y*.001
def material(name,hexcolor,rough=.6):
    mat=bpy.data.materials.new(name)
    if not mat.use_nodes:mat.use_nodes=True
    color=tuple(((int(hexcolor[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))+(1,)
    mat.diffuse_color=color
    bs=mat.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=color
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Specular IOR Level'].default_value=.2
    return mat
skin=material('Sunlit umber','B86948')
dark=material('Lashes','24121B')
brow=material('Brow','331C1D')
lip=material('Rosewood','92413D')
lower=material('Coral','BB5C53',.4)
line=material('Crease','5C2320')
white=material('Porcelain','FFF3DC')
def mesh(name,vs,fs,mat,colors=None):
    m=bpy.data.meshes.new(name)
    m.from_pydata([xyz(p) for p in vs],[],fs)
    m.update()
    m.materials.append(mat)
    for f in m.polygons:f.use_smooth=True
    if colors:
        col=m.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
        for pt,c in zip(col.data,colors):pt.color=tuple(c[k]*mat.diffuse_color[k] for k in range(3))+(1,)
        bs=mat.node_tree.nodes.get('Principled BSDF')
        attr=mat.node_tree.nodes.new('ShaderNodeVertexColor')
        attr.layer_name='Color'
        mat.node_tree.links.new(attr.outputs['Color'],bs.inputs['Base Color'])
    ob=bpy.data.objects.new(name,m)
    scene.collection.objects.link(ob)
    return ob
def grid(name,n,h,fn,mat,loop=False,paint=None,flip=False):
    w=n if loop else n+1
    vs=[fn(i/n,j/h) for j in range(h+1) for i in range(w)]
    fs=[]
    for j in range(h):
        for i in range(n):
            a=j*w+i;b=j*w+(i+1)%w
            f=(a,b,b+w,a+w)
            fs.append(f[::-1] if flip else f)
    return mesh(name,vs,fs,mat,[paint(*p) for p in vs] if paint else None)
def oval(name,center,r,mat):
    x,y,z=center
    def at(u,v):
        a=u*2*pi;b=(v-.5)*pi
        return x+r[0]*sin(a)*cos(b),y+r[1]*sin(b),z+r[2]*cos(a)*cos(b)
    return grid(name,24,14,at,mat,True)
def bell(x,y):return exp(-x*x-y*y)
def smooth(a,b,u):
    t=min(1,max(0,(u-a)/(b-a)))
    return t*t*(3-2*t)
def interp(rows,t):
    i=min(len(rows)-2,max(0,int(t)))
    u=t-i
    A,B,C,E=[rows[max(0,min(len(rows)-1,i+k))] for k in (-1,0,1,2)]
    return tuple(b+u*.5*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a))) for a,b,c,d in zip(A,B,C,E))
import sys
sys.path.insert(0,str(D))
from sculpt import sculpt,master
design=sculpt(interp,smooth)
head,front=master(D/'PortraitMaster.blend',grid,design,skin)
meshSkin=material('Cheek glaze','B9684C')
# Bake a front-projected complexion map in bind space. UVs move with
# the cheek morphs. No sampling the animated vertex position at runtime.
face=grid('Face',192,144,head,meshSkin,True)
uv=face.data.uv_layers.new()
for loop in face.data.loops:
    x,z,y=face.data.vertices[loop.vertex_index].co
    uv.data[loop.index].uv=(.5+x/.34,.5+(y-.015)/.41)
Y,X=np.mgrid[-190:220:1024j,-170:170:1024j]
rng=np.random.default_rng(85)
def patch(x,y,w,h):return np.exp(-((abs(X)-x)/w)**2-((Y-y)/h)**2)
flush=patch(96,-49,47,29)+.38*patch(0,-50,34,21)
ao=1-.41*patch(72,13,54,25)-.27*patch(0,-67,34,8)-.22*patch(0,-122,46,8)-.22*np.clip((Y-116)/44,0,1)
# A few scattered sun spots, and finer pigment variation at close range.
for i in range(82):
    cx=rng.normal(79,21)*rng.choice([-1,1])
    cy=rng.normal(-43,8)
    a,b=round((cx+170)*1023/340),round((cy+190)*1023/410)
    region=np.s_[b-7:b+8,a-7:a+8]
    ao[region]-=rng.uniform(.06,.19)*np.exp(-((X[region]-cx)**2+(Y[region]-cy)**2)/rng.uniform(.45,3.3))
# A warmer cheek plane and a cool, soft shadow under the outer lids.
flush+=.24*patch(106,-30,34,23)+.16*patch(0,-97,56,24)
ao*=1-.17*patch(86,36,45,9)-.12*patch(64,-91,9,7)+.09*patch(0,-144,37,14)
ao*=1+rng.normal(0,.011,X.shape)
rgba=np.ones((*X.shape,4),dtype=np.float32)
for i,scale in enumerate([.065,-.135,-.12]):
    rgba[:,:,i]=np.maximum(.001,meshSkin.diffuse_color[i]*ao*(1+scale*flush))**(1/2.2)
complexion=bpy.data.images.new('Complexion',1024,1024)
complexion.pixels.foreach_set(rgba.ravel())
complexion.pack()
tex=meshSkin.node_tree.nodes.new('ShaderNodeTexImage')
tex.image=complexion
meshSkin.node_tree.links.new(tex.outputs[0],meshSkin.node_tree.nodes.get('Principled BSDF').inputs[0])
# Lift the cheek pads with the smile. Fade out before the eyelids and lip seam.
face.shape_key_add(name='Basis')
cheeks=face.shape_key_add(name='Grin')
for pt in cheeks.data:
    x,z,y=pt.co
    w=bell((abs(x)-.094)/.037,(y+.05)/.027)*smooth(.015,.074,-z)
    w*=smooth(-.091,-.068,y)*smooth(-.018,-.036,y)*smooth(.05,.078,abs(x))
    pt.co=Vector((x* (1+.025*w),z-.005*w,y+.008*w))
for s in (-1,1):
    oval('Ear',(s*152,-42,0),(24,40,19),skin)
    oval('Concha',(s*159,-40,14),(12,25,6),lip)
    def browline(u,v):
        x=19+103*u
        y=50-5*smooth(0,.29,u)+8*sin(pi*u**1.55)-15*u**7
        y+=(v-.5)*(17.2-3.8*u)*(1-smooth(.68,1.02,u))*(.8+.2*smooth(0,.06,u))
        x+=2*(v-.5)**2*5
        return s*x,y,front(x,y)+1+3*sin(pi*v)
    brow_mesh=grid('Brow',36,5,browline,brow,flip=s<0)
    brow_mesh.shape_key_add(name='Basis')
    raised=brow_mesh.shape_key_add(name='Curious')
    for i,pt in enumerate(raised.data):
        u=(i%37)/36
        x,y,z=browline(u,(i//37)/5)
        ny=y+10*(1-u)**2+(3.8 if s==1 else -2.5)
        pt.co=xyz((x,ny,z+front(x,ny)-front(x,y)))
    # Rotate the inner brow toward the bridge without lifting the whole arch.
    for name in ('Resolve','Question'):
        key=brow_mesh.shape_key_add(name=name,from_mix=False)
        for i,pt in enumerate(key.data):
            u=(i%37)/36
            x,y,z=browline(u,(i//37)/5)
            delta=(-12*(1-u)**2+2*sin(pi*u) if name=='Resolve' else
                   (14 if s<0 else -7)*sin(pi*(.16+.84*u)) + 3*(1-u))
            ny=y+delta
            pt.co=xyz((x,ny,z+front(x,ny)-front(x,y)))
    def nostril(u,v):
        x=16+17*u;y=-64+3.6*u+(v-.5)*4.1*sin(pi*u)
        return s*x,y,front(x,y)+.7
    grid('Nostril',16,3,nostril,line,flip=s<0)
# Smile controls keep both lip edges on the cheek surface as the jaw opens.
def mouth(u,v,k,smile,soft=0,resolve=0):
    x=(u-.5)*(114+7*smile+4*soft-5*resolve);m=abs(2*u-1);f=(1-m*m)**1.22
    seam=-95+(6+9*smile+6*soft-7*resolve)*m*m+(1.2+1.8*soft)*sin(2*pi*u)+1.4*exp(-m*m*26)
    lo=-.9-15*smile;hi=1.25+smile*2
    bounds=[lo-21+resolve*4,lo,hi,hi+13-resolve*3+4*exp(-((m-.33)*5)**2)]
    if k==3:
        y=seam+f*(hi-1.4-(1-v)*smile*7.8*max(0,1-(m/.69)**3))
        bump=-1.6+smile*9.4*max(0,1-(m/.77)**6)
    else:
        y=seam+f*(bounds[k]*(1-v)+bounds[k+1]*v)
        bump=2 if k==1 else 3+5.5*sin(pi*v)
    return x,y,front(x,y)+1+f*bump
for i,mat in enumerate((lower,line,lip,white)):
    name=['Lower lip','Smile','Cupid bow','Teeth'][i]
    ob=grid(name,56,8,lambda u,v:mouth(u,v,i,0),mat)
    ob.shape_key_add(name='Basis')
    for name,pose in [('Grin',(1,0,0)),('SoftSmile',(0,1,0)),('Resolve',(0,0,1))]:
        key=ob.shape_key_add(name=name,from_mix=False)
        for j,pt in enumerate(key.data):
            pt.co=xyz(mouth((j%57)/56,(j//57)/8,i,*pose))
# Paint both corneas in local coordinates. The upper edge slides down over
# the iris during a blink, retaining the round pupil.
eyes=material('Amber eyes','FFFFFF',.4)
Y,X=np.mgrid[-33:33:256j,-56:56:512j]
R=np.hypot(X,Y)
angle=np.arctan2(Y,X)
fibres=.09*np.sin(47*angle+.33*R)+.054*np.sin(91*angle-.57*R)
iris=np.clip(.50-Y/40+fibres,0,1)*np.clip((21-R)/2,0,1)
iris+=.22*np.exp(-((R-14)/1.6)**2)
rgb=np.ones((256,512,4),dtype=np.float32)
for i,(a,b,c) in enumerate(zip((.96,.85,.78),(.325,.116,.033),(.003,.001,.002))):
    rgb[:,:,i]=np.where(R<21.1,np.where((R<13.6)|(R>20.5),c,c+iris*b),a*(.95-.46*(X/56)**2-.31*np.clip(Y/21,0,1)))
for x,y,r in [(-7,8,3.7),(8,-6,1.55)]:
    rgb[np.hypot(X-x,Y-y)<r,:3]=1
img=bpy.data.images.new('Iris',512,256)
img.pixels.foreach_set((rgb**(1/2.2)).ravel())
img.pack()
node=eyes.node_tree.nodes.new('ShaderNodeTexImage')
node.image=img
eyes.node_tree.links.new(node.outputs[0],eyes.node_tree.nodes.get('Principled BSDF').inputs[0])
for s in (-1,1):
    def eye(u,v,blink=0,kind=0,lift=0):
        t=u*2-1
        x=70+37*t
        arch=max(0,1-t*t)**.73
        low=-7+2.9*t-7*arch+lift*arch*(3+1.4*t)
        high=low+(1-blink)*(38.2-lift*(4+2*t))*arch
        y=low+(high-low)*v
        if kind==1:
            y=high+(3.1+5.4*u)*v+4*u**7*v
            x+=6*u**8*v
        if kind==2:y=low-2.1*(1-v)
        if kind==3:
            y=high+3+6*u+v*(10+blink*40)*arch
        z=front(x,y)+1+17*bell((x-74)/41,(y-1)/25)
        if kind==1:z+=.7+2*sin(pi*v)
        if kind==3:z+=arch*2.6*sin(pi*v)
        return s*x,y,z
    for kind,(name,mat,h) in enumerate([('Eye',eyes,18),('Lash',dark,4),('Waterline',line,2),('Lid',skin,8)]):
        ob=grid(name,48,h,lambda u,v:eye(u,v,0,kind),mat,flip=s<0)
        if kind==3:
            # Match the eyelid material and its pigment coordinates to the socket.
            ob.data.materials[0]=meshSkin
            uv=ob.data.uv_layers.new()
            for loop in ob.data.loops:
                x,z,y=ob.data.vertices[loop.vertex_index].co
                uv.data[loop.index].uv=(.5+x/.34,.5+(y-.015)/.41)
        if kind==0:
            uv=ob.data.uv_layers.new()
            for l in ob.data.loops:
                x,z,y=ob.data.vertices[l.vertex_index].co
                uv.data[l.index].uv=(.5+(x*1000-s*68+4)/112,.5+y*1000/66)
        ob.shape_key_add(name='Basis')
        smile_key=ob.shape_key_add(name='Grin')
        for i,pt in enumerate(smile_key.data):
            pt.co=xyz(eye((i%49)/48,(i//49)/h,0,kind,1))
        # A concentrated squint raises the lower lid and lowers the upper one.
        focus=ob.shape_key_add(name='Resolve',from_mix=False)
        for i,pt in enumerate(focus.data):
            pt.co=xyz(eye((i%49)/48,(i//49)/h,.17,kind,.65))
        if kind!=2:
            key=ob.shape_key_add(name='Blink')
            for i,pt in enumerate(key.data):
                pt.co=xyz(eye((i%49)/48,(i//49)/h,.999,kind))
# Centre part, swept front sections and loose curls
hair=material('Espresso','21171D',.53)
def scalp(u,v):
    a=2*pi*u
    b=(1-v)*(1.84-.97*cos(a)+.006*cos(a*5)+.004*sin(43*a)+.016*sin(a*3))
    return 181*sin(b)*sin(a),11+232*cos(b)+15*smooth(.73,1,cos(b)),-16+218*sin(b)*cos(a)
grid('Crown',224,36,scalp,hair,True,lambda *p:(.85,.85,.85))
vs=[];fs=[];colors=[];strand_uv=[]
fly_vs=[];fly_fs=[];fly_uv=[]
def lock(path,radius,shade,phase,thin,root=False):
    start=len(vs);n=28 if thin else 40;w=3 if thin else 7
    points=[]
    for j in range(n+1):
        u=j/n
        p=Vector(interp(path,u*(len(path)-1)))
        if root:u*=.17
        u*=.91+.15*sin(phase*5)
        p.y+=u*15*sin(20*u+phase)
        p.x+=u*(18*sin(19*u+phase)+3*cos(35*u+phase))
        p.z+=u*18*cos(19*u+phase)
        if not root:
            # Curl the last section back into the body of the wave. Vary the
            # return length per lock so the contour does not end in a comb.
            end=smooth(.68+.035*cos(phase),1,j/n)
            p.y+=end*(32+30*sin(phase*3))
            # Wide, related S bends along the windward edge. Keep the part pinned.
            drift=smooth(.31,.92,j/n)*smooth(45,275,p.x)
            bend=13*j/n+2.3*sin(path[2][0]*.014)
            p.y+=drift*(22*sin(bend)+32*sin(phase*2))
            p.x+=drift*16*cos(bend)
            # Fan the underlayer behind the shoulder, retaining the roots and
            # separating the outer waves from the lower, heavier curls.
            mass=smooth(.15,.56,j/n)
            p.z-=mass*(29+18*cos(phase))
            p.x+=mass*min(1,max(-1,p.x/150))*(19+10*sin(phase))
            p.y+=mass*(13*sin(phase+6*j/n)-11)
            p.z+=drift*21*sin(bend+.7)
            # Sweep under the near ear along the neck rather than doubling back.
            tucked=smooth(-95,-180,p.x)*smooth(-37,-185,p.y)
            p.x+=tucked*(46+11*sin(phase))
            p.z-=tucked*45
            p.x+=end*(18*cos(phase*2)-15)
            p.z+=end*24*sin(phase*2)
        points.append(p)
    # The last third follows the crosswind. Keep the interior locks long
    # while rolling the exposed tips up and away from the shoulder.
    split=not root and not thin
    if split:
        frames=[]
        for j,p in enumerate(points):
            fall=smooth(.66,.99,j/n)
            exposure=smooth(40,310,p.x)
            p.x+=fall*exposure*(46+17*sin(phase))
            p.y+=fall*exposure*(28+16*cos(phase*2))
    # Filter high-frequency path noise but preserve the broader curl bends.
    if not root:
        for _ in range(3 if thin else 2):
            points=[points[0]]+[(a+2*b+c)*.25 for a,b,c in zip(points,points[1:],points[2:])]+[points[-1]]
    right=Vector((1,0,0))
    for j,p in enumerate(points):
        tangent=(points[min(j+1,n)]-points[max(j-1,0)]).normalized()
        up=tangent.cross(right).normalized()
        right=up.cross(tangent)
        u=j/n
        stop=.795+.037*sin(phase*3) if split else 1
        taper=smooth(stop-(.26 if split else .23),stop,u)
        r=radius*(.04+.96*smooth(0,.18,u))*(1-taper)
        if thin and not root:
            # Feather subpixel hairs on tapered cards, not opaque triangles.
            direction=right*cos(phase)+up*sin(phase)
            breadth=(2.8+radius*1.6)*(.15+.85*smooth(0,.23,u))*(1-.7*smooth(.57,1,u))
            base=len(fly_vs)
            for side in (-1,1):
                fly_vs.append(p+direction*side*breadth)
                fly_uv.append((2*int(phase*10)+1.5+.49*side,u))
            if j:fly_fs.append((base-2,base-1,base+1,base))
            continue
        if split:frames.append((right,up))
        # Thin translucent ribbons beyond the dense core of each curl.
        if not thin and not root:
            base=len(fly_vs)
            for k in range(2):
                angle=phase+k*pi*.5
                direction=right*cos(angle)+up*sin(angle)
                breadth=radius*(.4+.93*smooth(.07,.51,u))*(1-.73*smooth(.7,.99,u))
                offset=direction*(5*sin(phase+u*12)*smooth(.66,1,u))
                for side in (-1,1):
                    fly_vs.append(p+direction*side*breadth+offset)
                    fly_uv.append((2*int(phase*10)+.5+.49*side,u))
                if j:
                    idx=base+k*2
                    fly_fs.append((idx-4,idx-3,idx+1,idx))
        if split and (j-1)/n>=stop:continue
        for k in range(w):
            a=k*2*pi/w
            vs.append(p+r*(right*cos(a)+.72*up*sin(a)))
            value=shade*(1+.22*sin(3*a+phase))
            colors.append((value,value,value))
            strand_uv.append((k/w+2*int(phase*10),u*.2 if root else u))
            if j:
                b=start+j*w+k;c=start+j*w+(k+1)%w
                fs.append((b-w,c-w,c,b))
    if not split:return
    # Three tapered daughter curls share a guide and its UV phase. Their
    # centres separate inside the opaque part, before any gaps can show.
    for branch in range(3):
        first=24
        end=round(34+branch*1.24+1.42*sin(phase*7+branch*2))
        for j in range(first,end+1):
            f=(j-first)/(end-first)
            right,up=frames[j]
            angle=phase+branch*2*pi/3+f*2.6
            d=right*cos(angle)+up*sin(angle)
            centre=points[j]+d*(radius*(.12+.36*smooth(0,.68,f))+f*1.5)
            r=radius*(.24-.045*branch)*(1-smooth(.28,.93,f))
            base=len(vs)
            for k in range(4):
                a=k*pi*.5
                vs.append(centre+r*(right*cos(a)+up*sin(a)))
                colors.append((shade,)*3)
                strand_uv.append((k/4+2*int(phase*10),j/n))
                if j>first:
                    b=base+k;c=base+(k+1)%4
                    fs.append((b-4,c-4,c,b))
rand=random.random
for s in (-1,1):
    for i in range(286):
        thin=i>=142
        q=rand();f=rand();p=rand()*6.28
        L=439+rand()*135
        if i%6==0:
            # Face-framing waves rise over the part and sweep around the temples.
            path=[(s*5,166+q*25,113-q*24),(s*40,187+q*16,92-46*f),
                (s*113,164+24*f,70-42*q),(s*(153+26*q),96,47-48*f),
                (s*(169+22*q),-13,12-46*f),(s*(191+47*f),-107,-90),
                (s*195+116,-212,-203),(s*211+214,-L+48,-355)]
        elif i%5:
            a=f*1.62
            # Distribute roots across the rear arc. Avoid a row of identical bends.
            spread=sin(a)*s
            depth_back=cos(a)
            offset=32*sin(p*3)
            path=[(75*spread,208,-74*depth_back),
                  (145*spread,165+offset*.32,-164*depth_back-17),
                  ((184+q*20)*spread+9,87+offset,-209*depth_back-40),
                  ((192+61*q)*spread+35,-34+offset,-(216+61*q)*depth_back-103),
                  ((211+56*q)*spread+118+offset,-128+60*sin(p),-(212+22*q)*depth_back-197),
                  (246*spread+198+offset,-L*.55+83*sin(p),-218*depth_back-281-49*q),
                  (224*spread+272+offset,-L+62*sin(p)+88*spread,-219*depth_back-346-64*q)]
        else:
            path=[(7+s*q*31,159+q*38,124-q*55),(s*85,166+f*34,97-q*82),
                (s*(150+32*f),125+34*f,61-74*q),(s*(168+43*f),26,16-q*82),
                (s*(181+53*f),-88,-32-95*q),(s*(194+65*f),-227,-123*q-56),
                (s*207+149,-228,-185),(s*224+220,-L+38,-268)]
        if thin:
            path=[(x+s*rand()*26,y+rand()*36,z-rand()*48) if j>1 else (x,y,z) for j,(x,y,z) in enumerate(path)]
        lock(path,.45+rand()*.91 if thin else 9+rand()**1.6*12,.78+rand()*.49,p,thin)
# Fill the narrow strip behind the near jaw with loose shadow curls.
for i in range(27):
    f=i/26
    path=[(-94,125,-56),(-137,42,-66),(-149-14*f,-45,-61),
          (-138-28*f,-110,-96),(-96-42*f,-160,-143),
          (-47-59*f,-224,-185),(42-55*f,-288,-241)]
    lock(path,9+3*sin(i),.92,i*.83,False)
# Root layer follows the skull from a slightly off-centre part to the nape.
for s in (-1,1):
    for i in range(112):
        fine=i>=54
        a=.95-2.39*((i%54)+rand()*.6)/54
        phase=rand()*2*pi
        path=[]
        for j in range(12):
            u=j/11
            # Turn the part down the back of the skull instead of crossing
            # every lock horizontally over the same spot above each ear.
            rear=smooth(.36,-1.48,a)
            t=(1.64-.38*rear)*u
            heading=rear*1.54+.045*sin(phase+5*u)*u
            lift=(12+6*sin(phase)+5*fine+2*s)*sin(pi*u)**.5
            x=sin(t)*cos(heading)
            y=cos(t)*cos(a)+sin(t)*sin(heading)*sin(a)
            z=cos(t)*sin(a)-sin(t)*sin(heading)*cos(a)
            path.append((s*(186+lift)*x-13*cos(t)+3*sin(phase+7*u),
                         11+(239+lift)*y,-16+(221+lift)*z-48*u**4))
        x,y,z=path[-1]
        path.extend([(x+17,y-72,z-53),(x+53,y-149,z-109)])
        lock(path,.88 if fine else 7+rand()*5,.97,phase,fine,True)
    for i in range(32):
        f=rand()
        path=[(s*72,166,112),(s*126,126,93),(s*(154+16*f),62,61),
              (s*(163+21*f),-9,44),(s*(169+29*f),-70,26-41*f),
              (s*(192+21*f),-125,-53),(s*(178+28*f),-143-88*f,-121)]
        lock(path,rand()*2+(.3 if i>6 else 5),.91,rand()*6,True)
# Build the windward crest as bundles. Sister strands share a path but
# separate at the tips, letting light through the outer curl silhouette.
for i in range(9):
    f=i/8
    for j in range(5):
        jitter=(j-2)*4
        wave=sin(i*2.37)
        path=[(12,208,68),(103,199+jitter*.3,24),(165+23*f,157+jitter,-48-57*f),
              (232+57*f,73+41*f+jitter,-124-75*f),
              (287+78*f,9+38*wave+jitter,-179-95*f),
              (363+91*f,-68+39*wave+jitter,-238-118*f),
              (394+100*f,-154+58*wave+jitter,-310-131*f),
              (425+111*f,-282+78*wave+jitter*2,-370-141*f)]
        lock(path,8.6 if j<3 else 2.2,1,i*1.73+.085*j,j>=3)
# Fine lifted waves break up the outer silhouette in the crosswind.
for i in range(56):
    a=rand(); f=rand(); phase=rand()*6.28
    path=[(12,202,75),(101,201,33),(164+34*f,132+43*f,-34),
          (221+65*f,59+56*f,-119),(277+95*a,-32+82*f,-193),
          (364+108*a,-94+118*f,-261),(453+125*a,-146+142*f,-347)]
    # Lift grouped, translucent wisps above the silhouette. Keep solid
    # sections down inside the main wave so they never read as stray cords.
    path=[(x,y-(47+36*f)*(j/6)**1.45,z+13*sin(phase+j)) for j,(x,y,z) in enumerate(path)]
    lock(path,2.5+rand()*3.5,.98,phase,True)
frizz=material('Hair veil','241923')
frizz.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=.16
veil=mesh('Flyaways',fly_vs,fly_fs,frizz)
uv=veil.data.uv_layers.new()
for l in veil.data.loops:uv.data[l.index].uv=fly_uv[l.vertex_index]
waves=mesh('Waves',vs,fs,hair,colors)
uv=waves.data.uv_layers.new()
for l in waves.data.loops:uv.data[l.index].uv=strand_uv[l.vertex_index]
# Woven upper border and repeating hooked diamond motif, in torso space.
cloth=material('Printed tapa','C94A47',.86)
def wrap(u,v):
    a=2*pi*u
    fold=1+.004*sin(48*a+v*3)
    return (215+6*v)*sin(a)*fold,277+73*v+2*sin(a*4),(161-4*v)*cos(a)*fold
def print_color(x,y,z):
    from math import atan2
    a=atan2(x/218,z/159)
    t=(y-277-2*sin(a*4))/73
    d=abs((a*12/pi+.5)%1-.5)
    if min(t,1-t)<.055:return .22,.14,.18
    if abs(t-.14)<.022 or abs(t-.86)<.022:return 1.3,1.65,1.1
    if abs(t-.21)<.034 or abs(t-.79)<.034:return .32,.17,.22
    petal=abs(t-.5)*3.6
    if abs(petal-abs(sin(d*12.56))*.62)<.16 or d<.035:return .31,.16,.21
    if abs(petal-.87)<.08:return .36,.17,.22
    return 1,.8,.71
# Bake the patterned repeat into UV space so fine motifs use mip filtering.
tapa=grid('Tapa',288,32,wrap,cloth,True)
uv=tapa.data.uv_layers.new()
for poly in tapa.data.polygons:
    i=poly.index%288
    for loop in poly.loop_indices:
        j,k=divmod(tapa.data.loops[loop].vertex_index,288)
        uv.data[loop].uv=((i+(k!=i))/24,j/32)
size=384
pixels=np.ones((size,size,4),dtype=np.float32)
for j in range(size):
    for i in range(size):
        p=wrap((i+.5)/(12*size),(j+.5)/size)
        pixels[j,i,:3]=print_color(*p)
v,u=np.mgrid[:size,:size]*pi/6
threads=np.where(np.sin(u)*np.sin(v)>0,np.sin(u)**2,np.sin(v)**2)
pixels[:,:,:3]*=(.80+.30*threads+rng.normal(0,.035,threads.shape))[:,:,None]
pixels[:,:,:3]*=cloth.diffuse_color[:3]
woven=bpy.data.images.new('Tapa weave',size,size)
woven.pixels.foreach_set((pixels**(1/2.2)).ravel())
woven.pack()
node=cloth.node_tree.nodes.new('ShaderNodeTexImage')
node.image=woven
cloth.node_tree.links.new(node.outputs[0],cloth.node_tree.nodes.get('Principled BSDF').inputs[0])
# Continuous upper body in the existing paddle pose. Blend the shoulder
# girdle and tapered limbs before reducing the mesh for the game.
def upper(u,v):
    y,w,d=interp([(-38,1,1),(-27,171,137),(82,146,118),(152,158,125),
                  (240,176,135),(337,197,139),(380,195,129),(417,166,104),
                  (447,104,88),(475,77,76),(572,73,76),(598,1,1)],11*v)
    a=u*2*pi
    return w*sin(a),y,d*cos(a)
body=grid('Body',72,66,upper,skin,True)
parts=[body]
for s in (-1,1):
    shoulder=Vector((s*183,363,0))
    elbow=Vector((270,112,-85) if s>0 else (-193,134,177))
    wrist=Vector((447,63,-4) if s>0 else (94,267,265))
    # Sweep the deltoid and arm together. The cap meets the first ring at
    # zero slope, without an intersecting sphere or a flat end on the shaft.
    for a,b,widths,cap in [(shoulder,elbow,[78,78,74,69,65,62,60,57,56],80),
                           (elbow,wrist,[56,56,54,48,41,36,34],56)]:
        direction=(b-a).normalized()
        right=direction.cross(Vector((0,0,1))).normalized()
        up=direction.cross(right)
        def limb(u,v):
            angle=2*pi*u
            t=(v*56-12)/32
            if t<0:
                phi=t*32*pi/24
                center=a+direction*(cap*sin(phi))
                radius=widths[0]*cos(phi)
            elif t>1:
                phi=(t-1)*32*pi/24
                center=b+direction*(widths[-1]*sin(phi))
                radius=widths[-1]*cos(phi)
            else:
                center=a.lerp(b,t)
                radius=interp([(w,) for w in widths],(len(widths)-1)*t)[0]
            return center+radius*(right*cos(angle)+up*sin(angle))
        parts.append(grid('Limb',48,56,limb,skin,True))
    # Grip in shaft coordinates, shared with paddleRig.ts.
    center=Vector((466,57,17) if s>0 else (113,261,286))
    shaft=Vector((353,-204,-269)).normalized()
    back=wrist-center
    back=(back-shaft*back.dot(shaft)).normalized()
    across=shaft.cross(back)
    def at(a,b,c):return center+a*shaft+b*back+c*across
    def palm(u,v):
        t=(v-.5)*pi
        return at(49*sin(t),39+22*cos(t)*cos(2*pi*u),40*cos(t)*sin(2*pi*u))
    parts.append(grid('Palm',32,20,palm,skin,True))
    parts.append(oval('Carpus',wrist,(35,34,34),skin))
    def digit(rows):
        def point(t):return at(*interp(rows,t)[:3])
        def section(u,v):
            t=v*(len(rows)-1)
            tangent=(point(min(t+.01,len(rows)-1))-point(max(0,t-.01))).normalized()
            right=tangent.cross(shaft).normalized()
            up=tangent.cross(right)
            r=interp(rows,t)[3]
            return point(t)+r*(right*cos(2*pi*u)+up*sin(2*pi*u))
        parts.append(grid('Digit',16,32,section,skin,True))
    for i,a in enumerate((-36,-12,12,35)):
        end=(1,6,3,-7)[i]
        r=(9.6,10,9.6,8.7)[i]
        digit([(a*.87,36,8,0),(a*.93,36,20,13),(a,25,31,r+.35),
               (a,5,36,r),(a,-17,31,r+.3),(a,-31,15,r-.6),
               (a,-34,-end,r-1),(a,-32,-end-8,0)])
    digit([(-5,42,-7,0),(-15,36,-19,21),(-33,23,-31,16),
           (-45,4,-37,14),(-46,-17,-32,13),(-38,-29,-21,12),(-31,-32,-14,0)])
bpy.ops.object.select_all(action='DESELECT')
for obj in parts:obj.select_set(True)
bpy.context.view_layer.objects.active=body
bpy.ops.object.join()
body.data.remesh_voxel_size=.00245
bpy.ops.object.voxel_remesh()
polish=body.modifiers.new('Soften joins','SMOOTH')
polish.factor=.88
polish.iterations=6
bpy.ops.object.modifier_apply(modifier=polish.name)
# Relax only the deltoid-to-chest transition and elbow unions. Preserve
# the wrist and grip, where the small finger separations carry the silhouette.
blend=body.vertex_groups.new(name='Shoulder and elbow transitions')
bands=[[] for _ in range(17)]
elbows=(Vector((.270,.085,.112)),Vector((-.193,-.177,.134)))
for vert in body.data.vertices:
    x,z,y=vert.co
    shoulder_dist=sqrt((abs(x)-.183)**2+(y-.363)**2+z*z)
    elbow_dist=min((vert.co-elbows[0]).length,(vert.co-elbows[1]).length)
    weight=max(smooth(.163,.086,shoulder_dist),smooth(.116,.061,elbow_dist))
    if weight>.03:bands[round(16*weight)].append(vert.index)
for i,indices in enumerate(bands):
    if indices:blend.add(indices,i/16,'REPLACE')
relax=body.modifiers.new('Blend shoulder and elbow contours','SMOOTH')
relax.vertex_group=blend.name
relax.factor=.8
relax.iterations=54
bpy.ops.object.modifier_apply(modifier=relax.name)
body.vertex_groups.remove(body.vertex_groups['Shoulder and elbow transitions'])
reduce=body.modifiers.new('Game density','DECIMATE')
reduce.ratio=.073
bpy.ops.object.modifier_apply(modifier=reduce.name)
# Discard enclosed remeshing specks and relax the reduction edges.
import bmesh
bm=bmesh.new()
bm.from_mesh(body.data)
connected=set()
stack=[max(bm.verts,key=lambda v:v.co.z)]
while stack:
    v=stack.pop()
    if v not in connected:
        connected.add(v)
        stack.extend(e.other_vert(v) for e in v.link_edges)
assert len(connected)>.99*len(bm.verts)
bmesh.ops.delete(bm,geom=[v for v in bm.verts if v not in connected],context='VERTS')
bm.to_mesh(body.data)
bm.free()
polish=body.modifiers.new('Surface polish','SMOOTH')
polish.factor=.55
polish.iterations=3
bpy.ops.object.modifier_apply(modifier=polish.name)
for poly in body.data.polygons:poly.use_smooth=True
body.location.z=-.67
# Pack the original study frames as hidden reference empties, excluded from GLB.
for j,file in enumerate(['face9.5.jpg','face10.1.jpg','face21.4.jpg']):
    ref=bpy.data.objects.new('Reference '+str(j),None)
    ref.empty_display_type='IMAGE'
    ref.data=bpy.data.images.load(str(D.parent/file));ref.data.pack()
    ref.empty_display_size=.68;ref.location=(.8,0,.38-.5*j);ref.rotation_euler.x=pi/2
    scene.collection.objects.link(ref)
for obj in scene.objects: obj.select_set(obj.type=='MESH')
# Place the garment below the chin for the Blender study.
bpy.data.objects['Tapa'].location.z=-.67
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.region_3d.view_distance=1.45
        space.region_3d.view_rotation=(.707107,.707107,0,0)
        space.region_3d.view_perspective='ORTHO'
        space.shading.color_type='MATERIAL'
        space.overlay.show_overlays=False
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(D/'Navigator.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(D/'Navigator.glb'),use_selection=True,export_format='GLB',export_yup=True,export_vertex_color='ACTIVE')

