# Les fenêtres de brique de « l’immeuble qui s’allume » (docs/univers/album.md § 31), rendues avec Blender (pip install bpy), 0 €.
# python3 fenetres.py 0 1 2 3 c e : éteinte, trois pièces allumées, la corniche, le château d’eau ; dans /tmp/im/r, puis collées en une bande.
import bpy,math,random,sys
random.seed(4)
W,H=1.0,1.3
def neuf():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n,c,r=.8,e=None,f=0,bruit=0,metal=0):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];N=m.node_tree
    b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=metal
    if e: b.inputs['Emission Color'].default_value=(*e,1);b.inputs['Emission Strength'].default_value=f
    if bruit:
        t=N.nodes.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=60;t.inputs['Detail'].default_value=8
        o=N.nodes.new('ShaderNodeTexCoord');N.links.new(o.outputs['Object'],t.inputs['Vector'])
        bu=N.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=bruit;bu.inputs['Distance'].default_value=.004
        N.links.new(t.outputs['Fac'],bu.inputs['Height']);N.links.new(bu.outputs['Normal'],b.inputs['Normal'])
        mx=N.nodes.new('ShaderNodeMix');mx.data_type='RGBA';mx.inputs[6].default_value=(*[x*.62 for x in c],1);mx.inputs[7].default_value=(*[min(1,x*1.25) for x in c],1)
        N.links.new(t.outputs['Fac'],mx.inputs[0]);N.links.new(mx.outputs[2],b.inputs['Base Color'])
    return m
def boite(x,y,z,l,p,h,m,bis=.003):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=bpy.context.object;o.scale=(l,p,h);bpy.ops.object.transform_apply(location=False,scale=True)
    o.data.materials.append(m)
    if bis: b=o.modifiers.new('b','BEVEL');b.width=bis;b.segments=2
    return o
def scene(l,h,px,alpha=False):
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=90;s.cycles.use_denoising=True;s.cycles.device='CPU'
    s.render.resolution_x=px;s.render.resolution_y=round(px*h/l);s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
    s.render.film_transparent=alpha;s.render.image_settings.color_mode='RGBA' if alpha else 'RGB'
    c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=max(l,h);o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);o.location=(0,-5,0);o.rotation_euler=(math.pi/2,0,0);s.camera=o
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.10,.16,.36,1);w.node_tree.nodes['Background'].inputs[1].default_value=.55
    def soleil(rot,c,e,a):
        L=bpy.data.lights.new('s','SUN');L.color=c;L.energy=e;L.angle=a;q=bpy.data.objects.new('s',L);q.rotation_euler=rot;bpy.context.collection.objects.link(q)
    soleil((math.radians(48),math.radians(-28),0),(.55,.7,1),1.5,.05)      # la lune
    soleil((math.radians(125),math.radians(15),0),(1,.55,.25),.35,.5)       # la rue, en bas
def briques(h0,h1,trou=None):
    ms=[mat(f'b{i}',c,.9,bruit=.5) for i,c in enumerate([(.30,.105,.065),(.26,.085,.055),(.34,.13,.08),(.22,.075,.055),(.29,.12,.085)])]
    nx=6;bl=W/nx;bh=.0325;J=mat('joint',(.17,.14,.13),1,bruit=.6)
    if trou:
        for x in(-1,1): boite(x*(trou[1]+.6),.045,0,1.2,.03,3,J,0)
        boite(0,.045,trou[3]+.5,1,.03,1,J,0);boite(0,.045,trou[2]-.5,1,.03,1,J,0)
    else: boite(0,.045,(h0+h1)/2,3,.03,h1-h0+.2,J,0)
    n=round((h1-h0)/bh)
    for j in range(n):
        dec=.5 if j%2 else 0
        for i in range(-1,nx+1):
            random.seed(j*97+(i%nx)*13+5);x=-W/2+(i+.5+dec)*bl;z=h0+(j+.5)*bh;k=random.randrange(5);pr=random.uniform(-.004,.004)
            g,d=x-bl/2,x+bl/2
            if trou and trou[2]<z<trou[3]:
                if g>=trou[0]-.001 and d<=trou[1]+.001: continue
                if g<trou[0]<d: d=trou[0]
                elif g<trou[1]<d: g=trou[1]
                if d-g<.02: continue
            boite((g+d)/2,.02+pr,z,d-g-.011,.05,bh-.010,ms[k],.003)
def fenetre(eclairee):
    neuf();scene(W,H,640)
    fx,z0,z1=.31,-.40,.42
    briques(-H/2,H/2,(-fx,fx,z0,z1))
    pierre=mat('pierre',(.50,.46,.40),.85,bruit=.7)
    boite(0,-.02,z0-.045,.80,.22,.075,pierre,.008);boite(0,.0,z1+.06,.76,.11,.12,pierre,.006);boite(0,-.03,z1+.13,.80,.15,.03,pierre,.006)
    boite(0,-.012,z1+.06,.10,.13,.135,pierre,.006)
    for s in(-1,1): boite(s*(fx+.004),.10,(z0+z1)/2,.02,.14,z1-z0,pierre,.002)
    bois=mat('bois',(.055,.075,.07),.42)
    e=.03;y=.12
    for s in(-1,1): boite(s*(fx-.018),y,(z0+z1)/2,.036,.05,z1-z0,bois)
    boite(0,y,z1-.018,2*fx,.05,.036,bois);boite(0,y-.01,z0+.018,2*fx,.07,.04,bois);boite(0,y-.008,.02,2*fx-.04,.045,.034,bois)
    for z in(.22,-.18): boite(0,y+.006,z,.013,.03,.38,bois)
    # la vitre
    v=bpy.data.materials.new('v');v.use_nodes=True;N=v.node_tree;N.nodes.clear();o=N.nodes.new('ShaderNodeOutputMaterial');a=N.nodes.new('ShaderNodeMixShader');tr=N.nodes.new('ShaderNodeBsdfTransparent');gl=N.nodes.new('ShaderNodeBsdfGlossy');gl.inputs['Roughness'].default_value=.03;gl.inputs['Color'].default_value=(.6,.75,1,1)
    a.inputs[0].default_value=.10 if eclairee else .38;N.links.new(tr.outputs[0],a.inputs[1]);N.links.new(gl.outputs[0],a.inputs[2]);N.links.new(a.outputs[0],o.inputs[0]);boite(0,y+.01,(z0+z1)/2,2*fx-.05,.002,z1-z0-.05,v,0)
    T={1:((.80,.52,.27),(.55,.10,.10),(1,.66,.32)),2:((.38,.50,.46),(.85,.76,.60),(1,.72,.42)),3:((.62,.36,.30),(.16,.26,.42),(1,.62,.30))}.get(eclairee,((.2,.2,.22),(.3,.28,.3),(1,.7,.4)))
    mur=mat('mur',T[0],.9);P=.9
    boite(0,y+P,0,1.3,.02,1.3,mur,0);boite(-.6,y+P/2,0,.02,P,1.3,mur,0);boite(.6,y+P/2,0,.02,P,1.3,mur,0);boite(0,y+P/2,.55,1.3,P,.02,mat('plaf',(.8,.75,.68)),0);boite(0,y+P/2,-.52,1.3,P,.02,mat('sol',(.25,.13,.06)),0)
    # rideaux
    rid=mat('rideau',T[1],.9)
    N=rid.node_tree;b=N.nodes['Principled BSDF'];b.inputs['Transmission Weight'].default_value=0
    for s in(-1,1):
        vs,fs=[],[];n=60
        for k in range(n+1):
            u=k/n
            for zz,l in((z1+.04,.20),(-.05,.17),(z0-.06,.19)):
                vs.append((s*(fx+.03-u*l),y+.09+math.sin(u*28)*.017,zz))
        for k in range(n):
            for q in(0,1): i=k*3+q;fs.append((i,i+3,i+4,i+1))
        me=bpy.data.meshes.new('r');me.from_pydata(vs,[],fs);o=bpy.data.objects.new('r',me);bpy.context.collection.objects.link(o);me.materials.append(rid)
        for p in me.polygons:p.use_smooth=True
    # un tableau, une lampe, une plante
    cadre=mat('cadre',(.10,.05,.025),.4)
    if eclairee!=2: boite(.02,y+P-.03,.16,.26,.03,.2,cadre);boite(.02,y+P-.05,.16,.21,.01,.15,mat('toile',(.75,.62,.42) if eclairee!=3 else (.2,.35,.5)),0)
    if eclairee==2:
        for j in range(3):
            boite(0,y+P-.1,-.12+j*.17,.6,.16,.014,cadre)
            x=-.27
            while x<.26:
                l=random.uniform(.018,.04);h=random.uniform(.09,.13);boite(x,y+P-.12,-.113+j*.17+h/2,l-.002,.1,h,mat('l',(random.random()*.6,random.random()*.35,random.random()*.35)),.001);x+=l
    if eclairee:
        x=.12 if eclairee!=3 else -.12
        bpy.ops.mesh.primitive_cone_add(radius1=.085,radius2=.05,depth=.11,location=(x,y+.55,-.13));o=bpy.context.object;o.data.materials.append(mat('abat',(1,.8,.5),.8,(1,.62,.26),7))
        bpy.ops.mesh.primitive_cylinder_add(radius=.012,depth=.3,location=(x,y+.55,-.33));bpy.context.object.data.materials.append(cadre)
        for (lx,ly,lz),en,ta in (((x,y+.45,.0),3.2,.12),((0,y+.4,.5),6.5,.5)):
            L=bpy.data.lights.new('i','AREA');L.energy=en;L.size=ta;L.color=T[2];q=bpy.data.objects.new('i',L);q.location=(lx,ly,lz);bpy.context.collection.objects.link(q)
        L=bpy.data.lights.new('i','AREA');L.energy=2.2;L.size=.5;L.color=T[2];q=bpy.data.objects.new('i',L);q.location=(0,y+.06,.1);q.rotation_euler=(math.pi/2*-1,0,0);bpy.context.collection.objects.link(q)
    bpy.context.scene.render.filepath=f'/tmp/im/r/f{eclairee}.png';bpy.ops.render.render(write_still=True)
def corniche():
    neuf();scene(W,.5,640,True);p=mat('p',(.46,.42,.36),.85,bruit=.7)
    boite(0,.1,-.05,3,.1,.5,p,0);boite(0,0,-.2,3,.14,.1,p,.004);boite(0,-.03,-.02,3,.2,.22,p,.004);boite(0,-.10,.12,3,.36,.05,p,.01);boite(0,-.14,.17,3,.46,.04,p,.012)
    for i in range(-1,9): boite(-W/2+(i+.5)/8,-.16,.04,.06,.12,.1,p,.006)
    bpy.context.scene.render.filepath='/tmp/im/r/corniche.png';bpy.ops.render.render(write_still=True)
def chateau():
    neuf();scene(1,1.5,420,True);b=mat('b',(.20,.12,.07),.9,bruit=.8);f=mat('f',(.05,.05,.055),.5,metal=.6)
    for i in range(40):
        a=i/40*2*math.pi;o=boite(math.cos(a)*.34,math.sin(a)*.34,.12,.052,.03,.62,b,.004);o.rotation_euler=(0,0,a+math.pi/2)
    for z in(-.12,.05,.22,.38): bpy.ops.mesh.primitive_torus_add(major_radius=.36,minor_radius=.008,location=(0,0,z));bpy.context.object.data.materials.append(f)
    bpy.ops.mesh.primitive_cone_add(radius1=.40,radius2=0,depth=.26,location=(0,0,.56),vertices=40);bpy.context.object.data.materials.append(f)
    boite(0,0,-.21,.72,.72,.035,f)
    for x in(-.28,.28):
        for y in(-.28,.28): boite(x,y,-.48,.04,.04,.54,f)
    for s in(-1,1): o=boite(0,-.28,-.48,.022,.02,.72,f);o.rotation_euler=(0,s*.85,0)
    bpy.context.scene.render.filepath='/tmp/im/r/chateau.png';bpy.ops.render.render(write_still=True)
for q in sys.argv[1:]:
    if q=='c':corniche()
    elif q=='e':chateau()
    else:fenetre(int(q))
