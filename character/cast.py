"""Build the four voyage performers. Coordinates in this file are right, up, forward."""
import bpy, random, sys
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

def expression_keys(obj,g,c,verts):
    # Te Fiti's face itself forms the closed lid. Narrow the visible aperture
    # onto the lash line instead of piling two extra skin bands on the cheek.
    if g==lids or (green and g==eyes):
        keys=['Close']
    elif g==mouth:
        keys=['Jaw','Purse','Seal','Grin']
    elif g==head and c==skin:
        keys=['Jaw','Grin']
    elif g==brows:
        keys=['LiftLeft','LiftRight']
    else:
        return
    obj.shape_key_add(name='Basis')
    for key in keys:
        dst=obj.shape_key_add(name=key,from_mix=False)
        coords=[]
        for vertex,(x,negz,y) in enumerate(verts):
            z=-negz
            if green and g in (eyes,lids):
                u=(abs(x)-X)/.084
                rim=max(0,1-u*u)
                seam=.084*u*tilt-.012*rim
                # Preserve the thickness of the lash strokes along the new arc.
                if g==lids:
                    offset=y-(.084*u*tilt+(H+.001)*sqrt(rim))
                    y=seam+offset*(.48 if c==ink else .85)
                    z=portrait_depth(x,y+.04)+.004+.004*rim+.18*max(0,offset)
                else:
                    y=seam
                    z=portrait_depth(x,y+.04)-.001
            elif g==lids:
                u=(abs(x)-X)/.117
                h=sqrt(max(0,1-u*u))
                center=.117*u*tilt
                factor=max(0,min(1,1-(abs(y-center)-H*h)/.056))
                # The lower lid rises slightly, the upper lid does most of the work.
                sign=1 if y>=center else -1
                end=center-.31*H*h
                dy=(end-center-sign*H*h)*factor
                if c==skin:
                    # Each band has a fixed outer edge.
                    dy*=min(1,max(0,(.047+H*h-abs(y-center))/.047))
                y+=dy
                z+=factor*(.078*h+(.006 if sign<0 else .0))
            elif g==brows:
                if (x<0)==(key=='LiftLeft'):
                    y+=.036-.056*abs(x)
                    z-=.006
            elif g==head:
                mask=max(0,min(1,z*6))
                if key=='Jaw':
                    y-=mask*.043*max(0,min(1,(-y-.18)/.17))
                else:
                    y+=.022*mask*exp(-((abs(x)-.228)/.13)**2-((y+.128)/.1)**2)
            else:
                weight=weights[c][vertex]
                u=x/span
                w=max(0,1-u*u)
                if key=='Purse':
                    x*=.81
                    z+=.043*w+.042*u*u
                    y-=.022*u*u
                elif key=='Grin':
                    y+=(.018 if green else .036)*u*u
                    x*=1.043
                elif key=='Jaw':
                    y-=.056*w*weight
                    z-=.012*w*weight
                elif key=='Seal':
                    y+=(.011 if green else .021)*w*(weight*2-1)
                    if c=='ffeed4': z-=.025*w
            coords.extend(xyz((x,y,z)))
        dst.data.foreach_set('co',coords)

def island_hand(wrist,s):
    # Overlapping volumes are fused before animation, including the thumb web.
    oval(wrist,skin,(0,-.013,0),(.066,.091,.056),24,16)
    oval(wrist,skin,(s*.006,-.092,-.004),(.096,.097,.045),36,24)
    oval(wrist,skin,(-s*.039,-.084,.015),(.05,.072,.039),26,18,-s*.39)
    oval(wrist,skin,(s*.056,-.097,.007),(.039,.074,.032),24,16,s*.18)
    def digit(nodes):
        # Sweep rounded pads through each knuckle, thinning toward the tip.
        for i,(a,b) in enumerate(zip(nodes,nodes[1:])):
            for j in range(6):
                t=j/5
                x,y,z,r=[u+(v-u)*t for u,v in zip(a,b)]
                oval(wrist,skin,(s*x,-y,z),(r,r*1.05,r*.91),12,9)
    digit([(-.05,.074,.017,.039),(-.088,.098,.035,.03),
           (-.114,.127,.06,.024),(-.12,.159,.08,.018)])
    for i,(base,length,r,lift) in enumerate([(.145,.135,.023,.026),(.151,.149,.023,.033),
                                            (.145,.136,.021,.048),(.13,.107,.018,.061)]):
        x=(i-1.5)*.044+.008
        z=.008*(i-1.35)**2
        digit([(x*.93,base-.026,z,.029),(x,base,z,r*1.12),
               (x*1.18,base+length*.44,z+.005,r),
               (x*1.29,base+length*.78,z+lift*.51,r*.86),
               (x*1.32,base+length,z+lift,r*.78)])

def fuse_hand(obj,s):
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    obj.data.remesh_voxel_size=.0038
    bpy.ops.object.voxel_remesh()
    smooth=obj.modifiers.new('Blend finger pads','SMOOTH')
    smooth.factor=.83
    smooth.iterations=8
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    obj.data.polygons.foreach_set('use_smooth',[True]*len(obj.data.polygons))
    obj.shape_key_add(name='Basis')
    curl=obj.shape_key_add(name='CupLeft' if s<0 else 'CupRight',from_mix=False)
    for v in curl.data:
        x,back,y=v.co
        u=x*s
        # Outer fingers fold first. Let the thumb turn inward independently.
        # Restrict the thumb bend to its web, away from the index fingertip.
        if u<-.085 and y>-.182:
            t=min(1,max(0,(-y-.075)/.09))
            v.co.x+=s*.033*t*t
            v.co.y-=.022*t*t
        else:
            reach=max(0,-y-.143+.17*u)
            angle=reach*(4.7+20*u)
            v.co.z+=reach*(1-cos(angle))+(-back)*sin(angle)
            v.co.y=-reach*sin(angle)+back*cos(angle)
            v.co.x-=x*.17*angle
    obj.select_set(False)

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
        if green and g.name.startswith('Wrist'):
            fuse_hand(obj,next(s for s,w in wrists if w==g))
        else:
            expression_keys(obj,g,c,verts)

def face():
    global X,H,tilt,span,portrait_depth
    # Continuous cheeks, nasal bridge, sockets, jaw and chin.
    def width(y):
        if fire:
            # Flared temples, planar cheekbones and a narrow basalt jaw.
            return W*(.94+.13*exp(-((y-.115)/.185)**2)-.21*exp(-((y+.29)/.16)**2))
        return W*(1+(.01 if maui else .106)*y-(.022 if maui else .29)*max(0,-y*2)**2)
    
    def relief(x,y):
        def bump(u,v,w,h):
            return exp(-((abs(x)-u)/w)**2-((y-v)/h)**2)
        if fire:
            return (.078*bump(.18,.17+.16*abs(x),.20,.083)
                    -.054*bump(.174,.044,.128,.082)
                    +.081*bump(.259,-.069,.111,.078)
                    -.036*bump(.215,-.183,.075,.115)
                    +.075*bump(0,.014,.057,.20)
                    +.071*bump(0,-.096,.075,.052)
                    +.043*bump(.064,-.11,.041,.034)
                    +.057*bump(0,-.248,.185,.092)
                    +.098*bump(0,-.362,.152,.087)
                    +.006*sin(x*89+y*42)*cos(y*75-x*37))
        return ((.072 if maui else .059)*bump(.226,-.082,.128,.111)
                +(.056 if maui else .008)*bump(.266,-.235,.127,.148)
                -(.021 if tala else .005)*bump(.172,-.048,.106,.016)
                +(.02 if tala else .006)*bump(.134,-.14,.039,.088)
                -(.008 if tala else 0)*bump(.17,.227,.13,.009)-.034*bump(.17,.05,.115,.07)
                +.083*bump(0,.015,.073,.20)+(.14 if maui else .089)*bump(0,-.084,.125 if maui else .09,.065)
                +(.073 if maui else .049)*bump(.087,-.095,.049,.044)
                -.018*bump(.063,-.121,.031,.014)
                -.013*bump(0,-.161,.02,.038)
                +.011*bump(.034,-.162,.019,.035)+.065*bump(0,-.237,.27,.106)
                +(.092 if maui else .052)*bump(0,-.355,.201,.099)+.03*bump(.17,.139,.18,.055))
    def front(x,y):
        return .435*sqrt(max(0,1-(x/width(y))**2-(y/.52)**2))+relief(x,y)
    def shape(a,t):
        b=pi*(t-.5)
        y=.52*sin(b)
        x=width(y)*cos(b)*sin(a)
        return x,y,.435*cos(b)*cos(a)+relief(x,y)*max(0,cos(a))**.35
    if green:
        sys.path.insert(0,str(out))
        sys.dont_write_bytecode=True
        from fiti_portrait import portrait
        rows,portrait_depth=portrait()
        n,m=len(rows[0]),len(rows)-1
        surface(head,skin,n,m,lambda a,t:rows[round(t*m)][round(a*n/tau)%n])
        def front(x,y):
            return portrait_depth(s*x,y)
    else:
        surface(head,skin,160,108,shape)
    for s in (-1,1):
        if not fire: oval(head,skin,(s*W,-.045,0),(.073,.116,.063))
        if tala: oval(head,'*97ecff',(s*W,-.17,.04),(.026,.065,.03))
        def line(color,xs,ys,r,off=.006):
            stroke(head,color,[(s*x,y,front(x,y)+off) for x,y in zip(xs,ys)],r)
        line(brow if green else ink,[.033,.063,.084,.095],[-.121,-.113,-.111,-.118],[.001,.003,.002,.001] if green else [.002,.01,.007,.001])
        for j in range(2 if tala else 0):
            line(lip,[.274,.31,.33],[.022,.02-j*.016,.025-j*.029],[.002,.004,.001])
        X=.185 if maui else .176 if fire else .144 if green else .164
        H=.082 if child else [.05,.048,.078,.038][idx]
        tilt=[.044,.02,.14,.098][idx]
        white='*fff3ca' if fire else ('84b858' if green else 'fff4dd')
        iris='6d3417' if child else ['4775aa','67321c','*fff4ac','33764a'][idx]
        def eye(a,t):
            x=(.084 if green else .117)*sin(a)*cos(pi*(t-.5))
            y=H*sin(pi*(t-.5))+x*tilt
            return s*X+x*s,y,front(X+x,y+.04)+.008+(.019 if green else .055)*cos(a)*cos(pi*(t-.5))
        # Mirror with reversed winding.
        surface(eyes,white,36,20,lambda a,t:eye(a*s,t))
        Z=front(X,.04)+.063
        if not fire:
            # Conform the limbal ring and pupil to the cornea.
            def disc(a,t,r,d):
                u=r*cos(a*s)*t-(.001 if green else .008)
                v=r*sin(a*s)*t+(-.002 if green else .003)
                z=front(X+u,v+.04)+.008+(.019 if green else .055)*sqrt(max(0,1-(u/(.084 if green else .117))**2-((v-u*tilt)/H)**2))
                return s*(X+u),v,z+d
            for pigment,r,d in [(ink,H*.99,.002),(iris,H*.909,.003),('150f17',H*.58,.005)]:
                surface(eyes,pigment,36,9,lambda a,t:disc(a,1-t,r,d))
            for a,r in ([(2.25 if s>0 else .89,.0058)] if green else [(2.3,.011),(-.65,.004)]):
                p=disc(a,1,H*.55,.008)
                oval(eyes,'*fff8ec',p,(r,r,r))

        for side in (1,-1):
            arc=[]
            for i in range(17):
                u=-cos(i*pi/16)
                x=X+(.084 if green else .117)*u
                y=(H+.001)*side*sin(i*pi/16)+(.084 if green else .117)*u*tilt
                arc.append((s*x,y,front(x,y+.04)+.012))
            def lid(a,t):
                u=sin(a*s*side)
                x=X+(.084 if green else .117)*u
                y=(.084 if green else .117)*u*tilt+side*((H+.001)*sqrt(max(0,1-u*u))+(.045*t if not green else .052*t*(1-u*u)**.42))
                if green:
                    return s*x,y,front(x,y+.04)+.012*(1-t)*(1-u*u)**.45-.006*t-.014*max(0,-cos(a))
                return s*x,y,front(x,y+.04)+.012-.017*t-.014*max(0,-cos(a))
            if green:
                if side==1:
                    stroke(lids,brow,arc,[.0006+.006*sin(pi*i/16) for i in range(17)])
            else:
                surface(lids,skin,64,8,lid)
                stroke(lids,ink if side==1 else lip,arc,[.003+(.011 if side==1 else .003)*sin(pi*i/16) for i in range(17)])
            if side==1 and not fire:
                for n in range(5,15):
                    x,y,z=arc[n]
                    stroke(lids,ink,[(x,y,z),(x+s*.005,y+.009,z+.012),(x+s*(.014+.001*n),y+.017,z+.019)],[.003,.002,.0002],5)
                if green: continue
                fold=[(x,y+.028,front(x,y+.068)+.003) for x,y,z in arc[2:-1]]
                stroke(head,lip,[(x,y+.04,z) for x,y,z in fold],[.003*sin(pi*i/(len(fold)-1)) for i in range(len(fold))])
        xs=[.055,.10,.16,.221,.275,.319]
        ys=[.145,.157,.17,.177,.163,.13]
        if green:
            xs=[.06,.097,.14,.19,.238,.281]
            ys=[.145,.15,.153,.148,.13,.107]
        if fire: ys=[.08,.095,.13,.17,.19,.20]
        if maui and s==1: ys=[v+.032 for v in ys]
        if not fire: stroke(brows,brow,[(s*x,y,front(x,y)+.014) for x,y in zip(xs,ys)],[v*(1.55 if maui else .51 if green else 1) for v in [.009,.024,.022,.017,.012,.001]])
    span=[.169,.261,.123,.142][idx]
    # Four curved ribbons share the same oral seam. Store per-vertex jaw weights.
    def ribbon(color,layer):
        def sample(a,t):
            u=sin(a)
            x=span*u
            w=1-u*u
            seam=(.044 if maui else -.009 if fire else .021 if green else .026)*u*u
            bow=.009*exp(-((abs(u)-.235)/.175)**2)
            opening=.011 if green else .022 if fire else .021 if maui else .012
            lo,hi,weight=[
                (-opening,opening,1-t),
                (opening,opening+(.029 if green else .023)+bow,0),
                (-opening-(.035 if green else .032),-opening,1),
                (-.005,opening,0)][layer]
            y=seam+w*(lo+(hi-lo)*t)
            depth=[.019,.029,.033,.033][layer]
            if green:
                # Roll the lip borders into the skin and keep the oral seam recessed.
                roll=t if layer==1 else 1-t
                z=portrait_depth(x,y-.229)+.004+w*(.005 if layer==0 else .019*(1-roll)+.014*sin(pi*roll))
            else:
                z=front(x,y-.229)+.006+w*(depth+.013*sin(pi*t) if layer in [1,2] else depth)
            weights.setdefault(color,[]).append(weight)
            return x,y,z-.023*max(0,-cos(a))
        surface(mouth,color,80,8,sample)
    ribbon('*ffce84' if fire else '304e1a' if green else '441723',0)
    ribbon(lip,1)
    ribbon(['a65d91','a6523f','ba4315','69ac39'][idx],2)
    if maui: ribbon('ffeed4',3)
    if fire:
        for s in [-1,1]:
            for x,y in [(.31,.32),(.27,-.13),(.14,-.30)]:
                xs=[x+s*.012,x-.047,x-.023,x-.084,x-.097]
                ys=[y,y-.035,y-.051,y-.09,y-.116]
                stroke(head,'*ff5810',[(s*u,v,front(u,v)+.004) for u,v in zip(xs,ys)],[.001,.009,.005,.007,.001])

def crown():
    if green:
        # A moving forelock over a fixed, spreading mantle of vegetation.
        oval(mane,hair,(0,.19,-.103),(.541,.45,.514),48,24)
        for i in range(28):
            a=tau*i/28
            front=max(0,cos(a))
            h=.234+(1.03+.075*sin(7*i))*(1-front**1.12)
            path=[]
            for j in range(29):
                t=j/28
                r=.095+.458*sin(min(1,t*1.66)*1.57)+.022*sin(14*t+i)
                y=.548-h*t
                x=r*sin(a)
                if y<.3 and front>.25:
                    x=(1 if x>0 else -1)*max(abs(x),.462*min(1,(.30-y)*6))
                path.append((x,y,-.052+.86*r*cos(a)+.026*sin(12*t+i)))
            stroke(mane,hair,path,[.119*(1-.88*(j/28)**5) for j in range(29)],10)
        # Curled vines bridge the temple and shoulder without crossing the eyes.
        for s in (-1,1):
            for i in range(6):
                path=[]
                for j in range(33):
                    t=j/32
                    x=.352+.017*i+.057*sin(t*3.85)+.016*sin(14*t+i)
                    z=.334-i*.024+.034*sin(10*t+i*.62)-.038*t
                    path.append((s*x,.321-(.902+.11*cos(i*4))*t,z))
                stroke(mane,hair,path,[.006+(.058+.012*cos(i))*(1-(j/32)**3) for j in range(33)],9)
        for i in range(31):
            a=1.18+i*(tau-2.36)/30
            path=[]
            for j in range(32):
                t=j/31
                r=.242+.83*t**.82+.043*sin(16*t+4*a)+.034*cos(12*a)
                path.append((r*sin(a),2.655-1.99*t,-.103+.81*r*cos(a)+.045*sin(22*t+i)))
            stroke(root,hair,path,[.123+.052*sin(pi*j/31) for j in range(32)],12)
        return
    if not fire: oval(head,hair,(0,.13,-.113),(W+.056,.485,.484),40,24)
    if child:
        for j in range(90):
            a=j*2.4
            b=(j/89)*1.56
            r=.46*cos(b)
            u=.086+.047*sin(a*5)**2
            oval(mane,'301a17' if j%3 else '3a2119',(r*sin(a),.215+.39*sin(b)-.14*(1-cos(a)),r*.87*cos(a)-.053),(u,u*1.3,u),12,10)
        flower(head,-.399,.272,.279,.126)
    elif tala:
        for k in range(164):
            a=(k/163-.5)*2.9
            tints=['b0c3eb','efecff','d5e8ff']
            path=[]
            for j in range(21):
                t=j/20
                b=a+.12*sin(t*pi)
                path.append((.44*sin(b)*(1-.75*t),.246+.39*t-.124*a*a*(1-t)+.018*sin(4*a),.374*cos(b)-.58*t*t+.024*sin(pi*t)))
            stroke(head,tints[k%3],path,[.001+.006*sin(pi*j/20) for j in range(21)],5)
        oval(head,hair,(.134,.568,-.155),(.24,.21,.215),32,20)
        for i in range(-20,21):
            a=i*.067
            stroke(head,'b5d5ff' if i%2 else hair,[(.432*sin(a)*(1-.78*t),.265+.32*t-.144*a*a*(1-t),.343*cos(a)-.56*t*t) for t in [j/16 for j in range(17)]],[.004+.027*sin(pi*j/16)**.44 for j in range(17)])
        for s in (-1,1):
            for j in range(15):
                stroke(head,'dee9ff',[(s*(.364+.027*sin(t*5+j*.12)),.182+.003*j-.298*t,.196-.156*t+.023*sin(j)) for t in [k/20 for k in range(21)]],[.006*(1-k/21) for k in range(21)],5)
        flower(head,.327,.407,.29,.132)
        oval(head,hair,(0,-.23,-.32),(.455,.576,.189))
        for i in range(48):
            a=i*tau/48
            stroke(mane,'c9ddff',[(.429*sin(a)+.042*sin(t*7+a),.196-t*.976,-.31+.19*cos(a)-.105*t) for t in [k/23 for k in range(24)]],[.022*(1-j/24)**.53 for j in range(24)],5)
    elif fire:
        for i in range(60):
            a=i*2.4
            h=random.uniform(.26,.54)
            r=random.uniform(.215,.418)
            path=[(r*sin(a)+.12*sin(t*6+a)*t,.17+h*t+.092*sin(7*a),-.06+r*cos(a)-t*.18) for t in [j/10 for j in range(11)]]
            stroke(mane,random.choice(['*f04202','731d11','*ff8c09','42151b']),path,[.074*(1-j/10)**.83*min(1,.11+j*.46) for j in range(11)],9)
    else:
        for i in range(22):
            a=(i+.5)*tau/22
            h=.125+(.92+.092*sin(i*7))*(1-max(0,cos(a))**1.46)
            path=[]
            for j in range(26):
                t=j/25
                w=.23+(.36 if green else .466)*sin(2.03*t)+.118*sin(2*t)*max(0,cos(a))
                path.append(((w+.038*cos(18*t+i))*sin(a),.561-h*t,.013+w*.85*cos(a)+.046*sin(18*t+i)))
            stroke(mane,hair,path,[.145-.076*(j/25)**2 for j in range(26)],10)
            if maui:
                for k in range(19):
                    strand=[]
                    phase=k*2.4
                    for j in range(53):
                        t=j/52
                        u=min(24,int(t*25))
                        x,y,z=[p+(q-p)*(t*25-u) for p,q in zip(path[u],path[u+1])]
                        b=phase+(15+3*sin(i))*t
                        r=(.115+.026*sin(phase)+(.036 if k>=12 else 0))*(1-.22*t)
                        strand.append((x+r*cos(b),y+.045*sin(b),z+.061+r*sin(b)))
                    stroke(mane,['29191b','3e2420','1f1115','4c3129'][k%4],strand,[.001+(.004 if k>=12 else .019 if k%4==3 else .036)*(1-(j/52)**5) for j in range(53)],6)
        if maui:
            for i in range(-6,7):
                x=i*.036
                for k in range(5):
                    u=x+.007*k
                    stroke(head,['38201e','27191a'][k%2],[(u,-.392+.66*u*u,.378-.86*u*u),(u*.94,-.439+.58*u*u,.352-.84*u*u),(u*.89,-.473+.55*u*u+.015*sin(i+k),.309-.79*u*u)],[.005,.012,.001],5)

def body():
    w=.68 if maui else .575 if fire else .43
    cloth='186f74' if child else ['634dac','ad4225',skin,'356936'][idx]
    oval(root,skin,(0,1.99,0),(.234,.333,.221))
    oval(root,skin,(0,1.61,0),(w,.47,.34),36,20)
    oval(root,skin if maui else cloth,(0,1.189,0),(w*(.66 if fire else .81),.551,.35),32,18)
    if green:
        def mantle(a,t):
            w=(.78-.32*t+.023*sin(19*a+t*6)+.021*sin(11*a))*(1-.55*t**12)
            return w*sin(a),.64+1.385*t,(.49-.146*t+.021*sin(4*t)+.01*cos(36*a))*(1-.55*t**11)*cos(a)
        surface(root,'287239',128,42,mantle)
    if child:
        oval(root,cloth,(0,1.61,0),(.455,.453,.354),40,22)
        for k in range(3):
            y=1.37+k*.078
            stroke(root,['ed9530','fff1ae','ef7629'][k],[(.427*sin(a),y+.03*cos(12*a),.364*cos(a)) for a in [tau*j/72 for j in range(73)]],.032)
        for k in range(16):
            a=k*tau/16
            oval(root,'fff4d1',(.35*sin(a),1.90-.136*cos(a),.334*cos(a)),(.038,)*3)
    if tala: oval(root,cloth,(0,1.47,0),(.453,.276,.362),32)
    for s in [-1,1]:
        arm=pivot('Shoulder',root,(s*w*.88,1.812,0))
        elbow=pivot('Elbow',arm,(s*.19,-.475,.047))
        arms.append((s,arm,elbow))
        r=.224 if maui else .178 if fire else .123
        if fire:
            arm.scale=(1.05,1.05,1.17)
            oval(arm,skin,(s*.025,-.055,0),(.201,.234,.188))
            oval(elbow,skin,(0,0,0),(.139,.175,.141))
        oval(arm,skin,(s*.101,-.192,0),(r,.384,r),24,16,s*.36)
        if green:
            # The forearm tapers to the wrist instead of protruding into the palm.
            def forearm(a,t):
                y=.105-.566*t
                rad=(.116-.052*t)*min(1,sqrt(t*4.8),sqrt((1-t)*12))
                return s*(.015-.174*y)+rad*sin(a),y,rad*.88*cos(a)
            surface(elbow,skin,32,48,lambda a,t:forearm(a,1-t))
        else:
            oval(elbow,skin,(s*.044,-.199,0),(r*.8,.334,r*.78),24,14,s*.21)
        wrist=pivot('Wrist',elbow,(s*.084,-.421,0))
        wrists.append((s,wrist))
        if green:
            island_hand(wrist,s)
            continue
        if fire: wrist.scale=(1.37,1.33,1.6)
        oval(wrist,skin,(s*.014,-.071,0),(.112,.133,.073))
        # Opposed thumb and four curved fingers with staggered knuckles.
        stroke(wrist,skin,[(-s*.047,-.048,.019),(-s*.116,-.112,.062),(-s*.13,-.157,.103)],[.047,.035,.022])
        for j,length in enumerate([.124,.149,.138,.106]):
            u=(j-1.5)*.049
            stroke(wrist,skin,[(s*(.014+u),-.135,.004),(s*(.014+u*1.12),-.175-length*.32,.026),(s*(.014+u*1.16),-.135-length,.068),(s*(.014+u*1.16),-.139-length,.082)],[.029,.026,.021,.008])
        if not fire and not green:
            for band in range(3):
                radius=(.152 if maui else .096)-band*.006
                stroke(elbow,(['a7eeff','e5c38c','ffb419','95cd59'][idx] if band!=1 else '503829'),[(s*.074+radius*sin(a),-.323-.026*band,radius*cos(a)) for a in [tau*k/36 for k in range(37)]],.014)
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
    if tala: oval(root,'*42d9b4',(0,1.707,.348),(.064,.089,.035))
    if fire:
        # Conform the incandescent spiral to the chest.
        path=[]
        for j in range(112):
            t=j/111
            a=t*tau*1.72
            r=.012+.158*t+.004*sin(a*6)
            x,y=r*cos(a),r*sin(a)
            path.append((x,1.61+y,.341*sqrt(1-(x/w)**2-(y/.47)**2)+.004))
        stroke(root,'*ffb419',path,[.012+.003*sin(i*.32) for i in range(len(path))])

def animate():
    def rotate(obj,pitch,roll,yaw):
        obj.rotation_euler=(pitch,-roll,yaw)
        obj.keyframe_insert(data_path='rotation_euler',frame=f)
    for f in range(1,122,2):
        t=(f-1)/120
        a=t*tau
        beat=sin(a/2)**4
        rotate(head,[.025,.03,.30,.125][idx]+[.131,-.132,-.14,.23][idx]*beat+.038*sin(a*2),[.11,-.105,.057,.08][idx]*sin(a),.155*sin(a+.4))
        rotate(mane,.044*sin(a*2),(.105 if fire else .042)*sin(a*2-.6),-.041*cos(a))
        root.scale.z=1+.009*sin(a*2)
        root.keyframe_insert(data_path='scale',frame=f)

        for obj in performers:
            for key in obj.data.shape_keys.key_blocks[1:]:
                key.value={'Close':exp(-((t-.75)/.022)**2) if not fire else .25*beat,
                           'Jaw':.29*beat,'Grin':.34*beat,'LiftLeft':.62*beat,
                           'LiftRight':.41*beat}.get(key.name,0)
                key.keyframe_insert(data_path='value',frame=f)
        for s,wrist in wrists:
            lag=a-.58+s*.32
            rotate(wrist,-.13+.16*sin(2*lag),s*(.08+.12*sin(lag)),s*.19*cos(lag))
        for s,arm,elbow in arms:
            lift=beat
            if tala: lift=beat if s==1 else .22+.08*sin(a)
            if maui: lift=(.5-.5*cos(a*2))**2 if s==1 else .25+.24*sin(a)
            if fire:
                lift=(.5+.5*sin(2*a+s*1.36))**2
                rotate(arm,-.20-.59*lift,s*(.05+.16*lift),.09*sin(a))
                rotate(elbow,-.21-.36*lift,-s*(.32+.25*lift),s*.18*sin(a))
                continue
            if green: lift=.35+.6*sin(a/2)**4
            rotate(arm,-.12-[.65,.84,1.1,.51][idx]*lift,s*(.13+[.34,.69,.85,.5][idx]*lift),0)
            rotate(elbow,-.25-[1.58,1.11,.57,.87][idx]*lift,-s*.37*lift,s*.18*sin(a))

for idx,name in enumerate(['Tala','Maui','TeKa','TeFiti','Drummer']):
    if '--fiti' in sys.argv and name!='TeFiti': continue
    if '--volcano' in sys.argv and name!='TeKa': continue
    child=name=='Drummer'
    if '--drummer' in sys.argv and not child: continue
    if child: idx=0
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    random.seed(104+idx)
    tala,maui,fire,green=[not child and i==idx for i in range(4)]
    W=[.401,.55,.421,.447][idx]
    skin,hair,ink,lip,brow=[
        ('9784cc','e1efff','302554','814b88','655483'),
        ('a95b37','25161b','24151a','87412d','311a15'),
        ('38212a','37161c','170c12','b53314','1c1017'),
        ('519643','205b31','103126','56892b','48742b')][idx]
    if child:
        W=.437
        skin,hair,ink,lip,brow='be7048','2f1917','321b16','88362e','40251c'
    parts={}
    weights={}
    arms=[]
    wrists=[]
    root=pivot(name,None,(0,0,0))
    head=pivot('Head',root,(0,2.426,0))
    eyes=pivot('Blink',head,(0,.04,0))
    lids=pivot('Lids',head,(0,.04,0))
    brows=pivot('Brows',head,(0,0,0))
    mouth=pivot('Smile',head,(0,-.229,0))
    mane=pivot('Crown',head,(0,0,0))
    if fire:
        head.location=xyz((0,2.282,.29))
        head.scale=(.78,.84,.92)
    if green:
        head.scale=(.686,.688,.725)
        head.location=xyz((0,2.395,.143))
    if child: head.scale=(1.22,1.22,1.22)
    face()
    crown()
    body()
    bake()
    if green:
        from island_shade import bake_island
        bake_island()
    performers=[o for o in bpy.context.scene.objects if o.type=="MESH" and o.data.shape_keys]
    animate()
    scene=bpy.context.scene
    scene.frame_start=1
    scene.frame_end=121
    scene.render.fps=24
    scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',export_vertex_color='ACTIVE' if green else 'MATERIAL',export_animation_mode='SCENE',export_animations=True,export_yup=True)
