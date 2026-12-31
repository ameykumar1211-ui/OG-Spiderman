"""Bake the Classic suit in its relaxed bind pose, in metres.
Run from the project root with numpy, scipy, scikit-image and fast-simplification.
The shipped mesh needs no Python at runtime. The mask, gloves and boots are
fitted separately so the lens frame and fingers can articulate independently.
"""
import struct
import numpy as np
from scipy.interpolate import PchipInterpolator
from skimage.measure import marching_cubes
import fast_simplification

# Longitudinal sections: height, half width, half depth, fore/aft offset.
body = [
 (-.112,.03,.035,.013),(-.087,.102,.075,.01),(-.046,.138,.099,.009),
 (.006,.155,.109,.009),(.06,.154,.105,.004),(.133,.141,.101,0),
 (.203,.147,.105,0),(.269,.161,.116,0),(.332,.18,.124,0),
 (.396,.192,.13,0),(.447,.20,.131,0),(.5,.21,.117,0),(.53,.194,.106,.001),
 (.55,.168,.096,.005),(.568,.119,.079,.008),(.59,.085,.073,.01),
 (.62,.068,.068,.009),(.68,.063,.062,.009),(.71,.052,.055,0)]
sleeve = [
 (-.62,.024,.033,0),(-.56,.029,.037,0),(-.507,.037,.042,0),
 (-.45,.047,.054,-.002),(-.39,.055,.06,0),(-.355,.054,.057,0),
 (-.316,.046,.049,.008),(-.29,.045,.049,.007),(-.258,.048,.053,.005),
 (-.212,.058,.07,-.003),(-.159,.064,.081,-.003),(-.119,.063,.08,.001),
 (-.083,.066,.079,.005),(-.05,.077,.088,.006),(-.018,.08,.093,.004),
 (.018,.075,.085,.003),(.058,.058,.065,.002),(.081,.031,.04,0),(.09,.005,.006,0)]
leg = [
 (-.906,.039,.046,0),(-.834,.034,.044,.006),(-.783,.035,.045,.01),
 (-.731,.04,.054,.012),(-.632,.053,.068,.015),(-.581,.059,.069,.013),
 (-.517,.052,.055,.003),(-.475,.053,.053,-.002),(-.444,.057,.06,-.003),
 (-.407,.054,.06,.001),(-.36,.061,.075,0),(-.298,.073,.087,.002),
 (-.202,.083,.098,.004),(-.126,.088,.108,.01),(-.062,.087,.112,.015),
 (-.009,.079,.11,.012),(.037,.058,.082,.009),(.064,.013,.037,0)]
def section(rows):
    a=np.array(rows)
    f=PchipInterpolator(a[:,0],a[:,1:])
    def value(y):
        return np.moveaxis(f(np.clip(y, rows[0][0],rows[-1][0])).astype('f'),-1,0)
    return value
trunk,arm,thigh=map(section,(body,sleeve,leg))

def bell(x):
    return np.exp(-x*x)
def step(x,a,b):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)
def union(a,b,r):
    return np.minimum(a,b)-.25*r*np.maximum(0,1-np.abs(a-b)/r)**2
def section_field(x,y,z,w,d,dz,low,high):
    return np.maximum(np.maximum(low-y,y-high),
        (np.sqrt((x/w)**2+((z-dz)/d)**2)-1)*np.minimum(w,d))
def local(x,y,angle,offset,height):
    c,s=np.cos(angle),np.sin(angle)
    return ((x-offset)*c+(y-height)*s, (y-height)*c-(x-offset)*s)
def field(x,y,z):
    x=np.abs(x)
    front=step(-z,-.022,.049)
    w,d,dz=trunk(y)
    # Cross-chest and lower abdominals run in different directions.
    chest=.455-.034*(x/.2)**2
    sternum=step(x,.001,.036)
    pec=bell((x-.099)/.095)*bell((y-chest)/.076)
    ribs=bell((x-.125)/.038)*bell((y-.331)/.065)
    abs_y=y-.018*bell(x/.05)
    ab=bell((x-.048)/.045)*bell((abs_y-.236)/.134)
    clavicle=.518+.018*np.sin((x-.05)*18)
    d=d+front*(.035*pec*(.46+.54*sternum)
        -.005*bell((y-chest+.064)/.009)*bell((x-.08)/.078)
        +.007*bell((y-clavicle)/.013)*bell((x-.104)/.074)
        -.005*bell((y-clavicle+.018)/.012)*bell((x-.105)/.074)
        +ab*(.012+.004*np.cos((abs_y-.246)*82))
        +.004*ribs*np.sin(134*y-79*x)-.002*bell(x/.012)*bell((y-.29)/.126))
    # Trapezius, shoulder blades, spine, obliques and the fold over the belt.
    d=d+(1-front)*(.017*bell((x-.109)/.056)*bell((y-.436)/.108)
        +.012*bell((x-.147)/.058)*bell((y-.336)/.10)
        +.013*bell((x-.044)/.037)*bell((y-.504)/.10)
        -.014*bell(x/.018)*bell((y-.353)/.19)
        +.007*bell((x-.086)/.066)*bell((y+.024)/.05))
    w=w+.009*bell((y-.323)/.077)+.004*bell((y-.12)/.016)
    seam=.0019*bell((y-.13)/.036)*np.sin(286*y-56*x+9*z)
    torso=section_field(x,y,z,w,d+seam,dz,-.112,.71)
    a,b=local(x,y,.83,.192,.497)
    w,d,dz=arm(b)
    flex=bell((b+.177)/.071)
    d=d+front*(.012*flex*bell((a-.014)/.047)-
        .006*bell((b+.28)/.016)*bell((a+.006)/.044))
    d=d+(1-front)*(.009*bell((b+.137)/.067)*bell((a-.023)/.045)
        +.005*bell((b+.32)/.018)*bell(a/.033))
    w=w+.004*bell((b+.033)/.059)-.004*bell((b+.104)/.019)
    crease=.0018*np.cos(269*b+47*a)*bell((b+.304)/.033)
    sleeve_field=section_field(a,b,z,w,d+crease,dz,-.62,.09)
    a,b=local(x,y,.155,.101,0)
    w,d,dz=thigh(b)
    # Rectus femoris, vastus medialis, patella, Achilles.
    d=d+front*(.014*bell((a-.012)/.044)*bell((b+.207)/.128)
        +.009*bell((a+.042)/.032)*bell((b+.343)/.065)
        +.008*bell(a/.035)*bell((b+.446)/.028)
        -.003*bell((b+.393)/.012)*bell((a-.022)/.04))
    d=d+(1-front)*(.009*bell((a+.015)/.033)*bell((b+.595)/.073)
        +.011*bell((a+.016)/.059)*bell((b+.057)/.068))
    w=w+.005*bell((b+.26)/.089)+.003*bell((b+.803)/.013)
    fold=.0018*bell((b+.464)/.032)*np.cos(253*b-52*a)
    trouser=section_field(a,b,z,w,d+fold,dz,-.906,.064)
    return union(union(torso,sleeve_field,.045),trouser,.047)

def bake():
    # Restrict the sampling volume to a slim vertical slice at each depth.
    grid=.004
    xn,yn,zn=180,235,51
    x=np.arange(-xn,xn+1,dtype='f')[:,None,None]*grid
    y=np.arange(-yn,185,dtype='f')[None,:,None]*grid
    z=np.arange(-zn,zn+1,dtype='f')[None,None,:]*grid
    volume=np.empty((x.size,y.size,z.size),'f')
    for i in range(0,y.size,18):
        volume[:,i:i+18,:]=field(x,y[:,i:i+18],z)
    v,f,_,_=marching_cubes(volume,0,spacing=(grid,)*3,allow_degenerate=False)
    v-=np.array([xn,yn,zn])*grid
    v,f=fast_simplification.simplify(v,f,target_count=56800,agg=5)
    tri=v[f]
    if np.sum(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])*tri[:,0])<0:
        f=f[:,::-1]
    assert len(v)<65536
    print('Suit geometry:',len(v),'vertices',len(f),'triangles')
    with open('public/classic.bin','wb') as out:
        out.write(struct.pack('<II',len(v),len(f)))
        out.write(np.rint(v*32000).astype('<i2').tobytes())
        out.write(f.astype('<u2').tobytes())
if __name__=='__main__':
    bake()
