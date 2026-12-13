"""Build the four voyage performers. Coordinates in this file are right, up, forward."""
import bpy, random
from math import sin, cos, pi, exp, sqrt, tau
from mathutils import Vector
from pathlib import Path

out = Path(__file__).parent
def xyz(p):
    x,y,z=p
    return x,-z,y

def pivot(name,parent,p):
    obj=bpy.data.objects.new(name,None)
    bpy.context.collection.objects.link(obj)
    obj.parent=parent
    obj.location=xyz(p)
    return obj

def surface(group,color,n,m,point):
    verts,faces=parts.setdefault((group,color),([],[]))
    k=len(verts)
    for j in range(m+1):
        for i in range(n):
            verts.append(xyz(point(tau*i/n,j/m)))
            if j<m:
                a=k+j*n+i
                b=k+j*n+(i+1)%n
                faces.append((a,b,b+n,a+n))

def oval(g,c,p,r,n=16,m=10,angle=0):
    x,y,z=p
    def pos(a,t):
        b=pi*(t-.5)
        u,v=r[0]*sin(a)*cos(b),r[1]*sin(b)
        return x+u*cos(angle)-v*sin(angle),y+v*cos(angle)+u*sin(angle),z+r[2]*cos(a)*cos(b)
    surface(g,c,n,m,pos)

def stroke(g,c,path,r,n=7):
    pts=list(map(Vector,path))
    frames=[]
    ref=Vector((0,0,1))
    for i,p in enumerate(pts):
        d=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        if abs(d.dot(ref))>.98: ref=Vector((1,0,0))
        v=d.cross(ref).normalized()
        ref=v.cross(d)
        frames.append((ref,v,r[i] if isinstance(r,list) else r))
    def pos(a,t):
        i=round(t*(len(pts)-1))
        u,v,s=frames[i]
        return pts[i]+s*(u*cos(a)+v*sin(a))
    surface(g,c,n,len(pts)-1,pos)

def flower(g,x,y,z,r):
    for i in range(6):
        a=i*tau/6
        oval(g,'ff527b' if i%2 else 'ff8590',(x+r*.51*sin(a),y+r*.51*cos(a),z),(.4*r,.58*r,.22*r),10,6,-a)
    oval(g,'ffda59',(x,y,z+r*.23),(r*.27,)*3,10,6)

def bake():
    for (g,c),(verts,faces) in parts.items():
        mat=bpy.data.materials.get(c)
        if not mat:
            mat=bpy.data.materials.new(c)
            mat.use_nodes=True
            rgba=[(v/255)**2.2 for v in bytes.fromhex(c[-6:])]+[1]
            mat.diffuse_color=rgba
            bs=mat.node_tree.nodes.get('Principled BSDF').inputs
            bs['Base Color'].default_value=rgba
            bs['Roughness'].default_value=.64
            if c.startswith('*'):
                bs['Emission Color'].default_value=rgba
                bs['Emission Strength'].default_value=2
        mesh=bpy.data.meshes.new(g.name+' '+c)
        mesh.from_pydata(verts,[],faces)
        mesh.polygons.foreach_set('use_smooth',[True]*len(faces))
        mesh.materials.append(mat)
        mesh.update()
        obj=bpy.data.objects.new(mesh.name,mesh)
        bpy.context.collection.objects.link(obj)
        obj.parent=g

def face():
    # Continuous cheeks, nasal bridge, sockets, jaw and chin.
    def width(y):
        return W*(1+.09*y-.19*max(0,-y*2)**2)
    def relief(x,y):
        def bump(u,v,w,h):
            return exp(-((abs(x)-u)/w)**2-((y-v)/h)**2)
        return (.048*bump(.22,-.09,.115,.105)-.034*bump(.17,.05,.115,.07)
                +.069*bump(0,.015,.073,.20)+(.14 if maui else .089)*bump(0,-.084,.125 if maui else .09,.065)
                +.05*bump(.088,-.10,.047,.04)+.065*bump(0,-.237,.27,.106)
                +.071*bump(0,-.35,.149,.075)+.03*bump(.17,.139,.18,.055))
    def front(x,y):
        return .435*sqrt(max(0,1-(x/width(y))**2-(y/.52)**2))+relief(x,y)
    def shape(a,t):
        b=pi*(t-.5)
        y=.52*sin(b)
        x=width(y)*cos(b)*sin(a)
        return x,y,.435*cos(b)*cos(a)+relief(x,y)*max(0,cos(a))**.35
    surface(head,skin,108,76,shape)
    for s in (-1,1):
        oval(head,skin,(s*W,-.045,0),(.073,.116,.063))
        if tala: oval(head,'*97ecff',(s*W,-.17,.04),(.026,.065,.03))
        def line(color,xs,ys,r,off=.006):
            stroke(head,color,[(s*x,y,front(x,y)+off) for x,y in zip(xs,ys)],r)
        line(ink,[.033,.063,.084,.095],[-.121,-.113,-.111,-.118],[.002,.01,.007,.001])
        for j in range(2 if tala else 0):
            line(lip,[.274,.31,.33],[.022,.02-j*.016,.025-j*.029],[.002,.004,.001])
        X=.18 if maui else .165
        white='*ffc340' if fire else ('c7efaf' if green else 'fff4dd')
        iris=['4775aa','67321c','*fff4ac','296340'][idx]
        def eye(a,t):
            x=.117*sin(a)*cos(pi*(t-.5))
            y=.058*sin(pi*(t-.5))+x*(.29 if fire else .105)
            return s*X+x*s,y,front(X+x,y+.04)+.008+.055*cos(a)*cos(pi*(t-.5))
        # Mirror with reversed winding.
        surface(eyes,white,36,20,lambda a,t:eye(a*s,t))
        Z=front(X,.04)+.063
        if not fire:
            oval(eyes,ink,(s*X,0,Z-.008),(.056,.056,.016),24)
            oval(eyes,iris,(s*X,.002,Z),(.049,.049,.014),24)
            oval(eyes,'160e18',(s*X,.005,Z+.012),(.031,.035,.009))
            oval(eyes,'*fff8ec',(s*X-.016,.022,Z+.022),(.011,)*3)
        else: oval(eyes,iris,(s*X,0,Z),(.025,.043,.012))
        for side in (1,-1):
            arc=[]
            for i in range(17):
                u=-cos(i*pi/16)
                x=X+.117*u
                y=.059*side*sin(i*pi/16)+.117*u*(.29 if fire else .105)
                arc.append((s*x,y,front(x,y+.04)+.012))
            stroke(eyes,ink if side==1 else lip,arc,[.003+(.011 if side==1 else .003)*sin(pi*i/16) for i in range(17)])
        xs=[.055,.10,.16,.221,.275,.319]
        ys=[.145,.157,.17,.177,.163,.13]
        if fire: ys=[.08,.095,.13,.17,.19,.20]
        if maui and s==1: ys=[v+.048 for v in ys]
        line(brow,xs,ys,[v*(1.55 if maui else 1) for v in [.009,.024,.022,.017,.012,.001]],.012)
    span=.254 if maui else .191
    for layer in (0,1,2):
        path=[]; radii=[]
        for i in range(33):
            u=i/16-1
            x=span*u
            k=1-u*u
            dy=(.075 if maui else -.021 if fire else .042)*u*u
            y=dy+[0,.028,-.029][layer]*k
            path.append((x,y,front(x,y-.229)+[.022,.013,.02][layer]))
            radii.append(.002+k*([.024,.015,.018][layer]))
        stroke(mouth,[('*ff9a18' if fire else '491627'),lip,lip][layer],path,radii,10)
    if maui:
        stroke(mouth,'ffeed4',[(x,.075*(x/span)**2+.005,front(x,-.229+.075*(x/span)**2)+.043) for x in [span*i/12 for i in range(-11,12)]],[.016*(1-(i/12)**2) for i in range(-11,12)],10)
    if fire:
        for s in [-1,1]:
            for x,y in [(.31,.32),(.27,-.13),(.12,-.32)]:
                xs=[x+s*.012,x-.047,x-.023,x-.084,x-.097]
                ys=[y,y-.035,y-.051,y-.09,y-.116]
                stroke(head,'*ff5810',[(s*u,v,front(u,v)+.004) for u,v in zip(xs,ys)],[.001,.009,.005,.007,.001])

def crown():
    oval(head,hair,(0,.13,-.113),(W+.056,.485,.484),40,24)
    if tala:
        oval(head,hair,(.134,.568,-.155),(.24,.21,.215),32,20)
        for i in range(-12,13):
            a=i*.109
            stroke(head,'b5d5ff' if i%2 else hair,[(.49*sin(a)*(1-.78*t),.265+.32*t-.182*a*a*(1-t),.36*cos(a)-.56*t*t) for t in [j/16 for j in range(17)]],[.008+.046*sin(pi*j/16)**.44 for j in range(17)])
        flower(head,.327,.407,.29,.132)
        oval(head,hair,(0,-.23,-.32),(.455,.576,.189))
    elif fire:
        for i in range(30):
            a=i*2.4
            h=random.uniform(.35,.91)
            r=random.uniform(.215,.418)
            path=[(r*sin(a)+.12*sin(t*6+a)*t,.17+h*t+.092*sin(7*a),-.06+r*cos(a)-t*.18) for t in [j/10 for j in range(11)]]
            stroke(mane,random.choice(['*f04202','731d11','*ff8c09','42151b']),path,[.121*(1-j/10)**.83*min(1,.11+j*.46) for j in range(11)],9)
    else:
        for i in range(16):
            a=(i+.5)*tau/16
            h=.154+.86*(1-max(0,cos(a))**1.5)
            path=[]
            for j in range(26):
                t=j/25
                w=.23+.36*sin(2.03*t)+.118*sin(2*t)*max(0,cos(a))
                path.append(((w+.038*cos(18*t+i))*sin(a),.561-h*t,.013+w*.85*cos(a)+.046*sin(18*t+i)))
            stroke(mane,hair,path,[.145-.076*(j/25)**2 for j in range(26)],10)
            for j,(x,y,z) in enumerate(path[::3]):
                if green:
                    for s in (-1,1):
                        oval(mane,random.choice(['297443','478424','799f25','9dc63b']),(x+s*.049,y,z+.107),(.044,.099,.029),9,5,s*.79)
                    if random.random()<.16: flower(mane,x,y,z+.155,.058)
                else:
                    oval(mane,random.choice(['29191c','362122','1f1419']),(x,y,z+.053),(.116,.116,.106),12,8)
                    stroke(mane,'492d28',[(x+.073*cos(k*.58),y+.07*sin(k*.58),z+.135) for k in range(10)],.011,5)
        if green:
            for i in range(-5,6):
                flower(mane,i*.091,.511-.005*i*i,.403-.006*i*i,.056+.033*cos(i*3)**2)
        else:
            for i in range(-6,7):
                x=i*.036
                oval(head,hair,(x,-.429+.6*x*x,.307-.92*x*x),(.042,.05,.037))

def body():
    w=.68 if maui else .43
    cloth=['634dac','ad4225',skin,'356936'][idx]
    oval(root,skin,(0,1.99,0),(.234,.333,.221))
    oval(root,skin,(0,1.61,0),(w,.47,.34),36,20)
    oval(root,skin if maui else cloth,(0,1.189,0),(w*.81,.551,.35),32,18)
    if green:
        for i in range(-8,9):
            x=i*.044
            y=1.75+.17*(i/8)**2
            z=.34-.15*(i/8)**2
            oval(root,'48852a',(x,y,z),(.052,.125,.027),14,8,-i*.15)
            if i%3==0: flower(root,x,y+.006,z+.04,.055)
    if tala: oval(root,cloth,(0,1.47,0),(.453,.276,.362),32)
    for s in [-1,1]:
        arm=pivot('Shoulder',root,(s*w*.88,1.812,0))
        elbow=pivot('Elbow',arm,(s*.19,-.475,.047))
        arms.append((s,arm,elbow))
        r=.224 if maui else .123
        oval(arm,skin,(s*.101,-.192,0),(r,.384,r),24,16,s*.36)
        oval(elbow,skin,(s*.044,-.199,0),(r*.8,.334,r*.78),24,14,s*.21)
        oval(elbow,skin,(s*.098,-.5,0),(.112,.149,.072))
        for j in range(5):
            u=j*.044-.084
            stroke(elbow,skin,[(s*(.1+u),-.51,.008),(s*(.11+1.1*u),-.63+.05*(j==0),.031),(s*(.1+1.18*u),-.719+.023*abs(j-2),.069)],[.027,.023,.016])
        if maui:
            for j in range(3):
                stroke(arm,ink,[(s*(.09+.22*cos(a)),-.146-.04*j+.06*cos(a),.224*sin(a)) for a in [tau*k/32 for k in range(33)]],.015)
            for j in range(3):
                pts=[]
                for k in range(46):
                    a=k*.26
                    x=.185+.011*a*cos(a)+j*.084
                    y=1.668+.011*a*sin(a)-j*.103
                    pts.append((s*x,y,.34*sqrt(max(.01,1-(x/w)**2-((y-1.61)/.47)**2))+.007))
                stroke(root,ink,pts,.011)
        if maui or tala:
            oval(root,skin,(s*.216,.47,0),(.169,.461,.16))
            oval(root,skin,(s*.216,.085,.074),(.154,.09,.252))
    surface(root,cloth,64,12,lambda a,t:((.546-.165*t+.018*sin(a*19))*sin(a),(.41 if maui else .085)+(.62 if maui else .946)*t,(.43-.101*t)*cos(a)))
    if maui or green:
        for i in range(29):
            a=i*tau/29
            stroke(root,random.choice(['56772a','7f9b39','335932']),[(r*sin(a),y,r*.84*cos(a)) for r,y in [(.38,1.06),(.46,.91),(.54,.7),(.59,.45+.08*sin(i*5))]],[.038,.087,.079,.001])
    if maui or tala:
        for i in range(-10,11):
            x=i*w*.074
            y=1.79+.17*(i/10)**2
            z=.351-.223*(i/10)**2
            oval(root,'4a2724' if maui else 'b7edff',(x,y,z),(.033,)*3)
            if maui and i%2==0:
                stroke(root,'ffe4b9',[(x,y,z),(x,y-.066,z+.04),(x*.85,y-.156+.06*abs(i/10),z+.064)],[.032,.041,.002],12)
    if green or tala: oval(root,'*42d9b4',(0,1.707,.348),(.064,.089,.035))
    if fire:
        for i in range(11):
            a=i*2.4
            stroke(root,'*ff4b02',[(.42*sin(a)*j/9+.018*sin(j*4+i),1.6+.34*cos(a)*j/9,.35*sqrt(1-(.42*sin(a)*j/9/w)**2-(.34*cos(a)*j/9/.47)**2)) for j in range(10)],.012)
        oval(root,'*ffb419',(0,1.6,.354),(.094,.127,.037))

def animate():
    def rotate(obj,pitch,roll,yaw):
        obj.rotation_euler=(pitch,-roll,yaw)
        obj.keyframe_insert(data_path='rotation_euler',frame=f)
    for f in range(1,122,2):
        t=(f-1)/120
        a=t*tau
        beat=sin(a/2)**4
        rotate(head,[.025,.03,.21,.125][idx]+[.131,-.132,-.26,.23][idx]*beat+.038*sin(a*2),[.11,-.105,.057,.08][idx]*sin(a),.155*sin(a+.4))
        rotate(mane,.044*sin(a*2),(.105 if fire else .042)*sin(a*2-.6),-.041*cos(a))
        root.scale.z=1+.009*sin(a*2)
        root.keyframe_insert(data_path='scale',frame=f)
        eyes.scale.z=1-(.36 if fire else .947)*exp(-((t-.75)/.019)**2)
        eyes.keyframe_insert(data_path='scale',frame=f)
        mouth.scale.z=1+(.3 if green else .67)*beat*(1+.54*sin(a*6))
        mouth.keyframe_insert(data_path='scale',frame=f)
        for s,arm,elbow in arms:
            lift=beat
            if tala: lift=beat if s==1 else .22+.08*sin(a)
            if maui: lift=(.5-.5*cos(a*2))**2 if s==1 else .25+.24*sin(a)
            if fire: lift=.38+.58*sin(a/2)**2
            if green: lift=.35+.6*sin(a/2)**4
            rotate(arm,-.12-[.65,.84,1.1,.51][idx]*lift,s*(.13+[.34,.69,.85,.5][idx]*lift),0)
            rotate(elbow,-.25-[1.58,1.11,.57,.87][idx]*lift,-s*.37*lift,s*.18*sin(a))

for idx,name in enumerate(['Tala','Maui','TeKa','TeFiti']):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    random.seed(104+idx)
    tala,maui,fire,green=[i==idx for i in range(4)]
    W=[.413,.503,.404,.42][idx]
    skin,hair,ink,lip,brow=[
        ('aa92dc','e1efff','302554','814b88','655483'),
        ('b96840','25161b','24151a','87412d','311a15'),
        ('38212a','37161c','170c12','b53314','1c1017'),
        ('64a953','205b31','103126','30612e','1a4b29')][idx]
    parts={}
    arms=[]
    root=pivot(name,None,(0,0,0))
    head=pivot('Head',root,(0,2.426,0))
    eyes=pivot('Blink',head,(0,.04,0))
    mouth=pivot('Smile',head,(0,-.229,0))
    mane=pivot('Crown',head,(0,0,0))
    face()
    crown()
    body()
    bake()
    animate()
    scene=bpy.context.scene
    scene.frame_start=1
    scene.frame_end=121
    scene.render.fps=24
    scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',export_animation_mode='SCENE',export_animations=True,export_yup=True)
