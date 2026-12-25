# Detailed single ingredients modelled in Blender with painted vertices, then baked onto one light mesh each.
# blender -b --factory-startup -P pieces.py -- <outdir> [name,name]
import os
_src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'clumps.py'),encoding='utf-8').read()
exec(_src.split('\nJ={')[0]); exec('def mesh('+_src.split('\ndef mesh(')[1].split('\nfor name,')[0])
pi=math.pi; TAU=2*pi
def lat(p,seed): # smooth value noise, -1..1
    i=np.floor(p).astype(np.int64); f=p-i; f=f*f*(3-2*f); o=0
    for c in range(8):
        d=np.array([c&1,c>>1&1,c>>2&1]); q=i+d; h=(q[:,0]*374761393+q[:,1]*668265263+q[:,2]*2147483647+seed*1274126177)&0xffffffff; h=((h^(h>>13))*1274126177)&0xffffffff; h=(h^(h>>16))&0xffff
        o=o+h/32767.5*np.prod(np.where(d==1,f,1-f),axis=1)
    return o-1
def fbm(p,s,seed=1,n=4): return sum(lat(p*s*2**k+k*17.3,seed+k)/2**k for k in range(n))/1.6
def cells(p,s,seed=1): # distance to the nearest of scattered points
    p=p*s; i=np.floor(p).astype(np.int64); m=np.full(len(p),9.)
    for x in (-1,0,1):
        for y in (-1,0,1):
            for z in (-1,0,1):
                q=i+[x,y,z]; r=np.stack([((q@np.array(k)+seed*97)*(1103515245)&0x7fffffff)/0x7fffffff for k in ([157,113,71],[271,59,199],[31,233,127])],1)
                m=np.minimum(m,np.linalg.norm(q+r-p,axis=1))
    return m
def mix(a,b,t): t=np.clip(np.asarray(t,float),0,1)[:,None]; return np.asarray(a,float)*(1-t)+np.asarray(b,float)*t
def step(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def nrm(V,F):
    n=np.zeros_like(V); f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    for k in range(3): np.add.at(n,F[:,k],f)
    return unit(n)
def grid(nu,nv,wrap=True): # nu around, nv along; quads as triangles
    F=[]
    j=np.arange(nu if wrap else nu-1)
    for i in range(nv-1):
        a=i*nu+j; b=i*nu+(j+1)%nu; F+=[np.stack([a,b,b+nu],1),np.stack([a,b+nu,a+nu],1)]
    return np.concatenate(F)
def tube(path,rad,nu=24,cap=True): # rad(theta,t)->radius (or a pair for an oval)
    P=np.asarray(path,float); n=len(P); T=unit(np.gradient(P,axis=0)); up=np.array([0,0,1.]) if abs(T[0,2])<.9 else np.array([1.,0,0])
    X=[];x=unit(np.cross(up,T[0]))
    for t in T: x=unit(x-t*(x@t)); X.append(x)
    X=np.array(X); Y=np.cross(T,X); th=np.linspace(0,TAU,nu,endpoint=False); t=np.linspace(0,1,n); A,B=np.meshgrid(th,t); R=rad(A,B); R=R if isinstance(R,tuple) else (R,R)
    V=(P[:,None]+X[:,None]*(np.cos(A)*R[0])[...,None]+Y[:,None]*(np.sin(A)*R[1])[...,None]).reshape(-1,3); F=grid(nu,n)
    if cap:
        k=len(V); V=np.concatenate([V,P[:1],P[-1:]]); j=np.arange(nu); q=(j+1)%nu; F=np.concatenate([F,np.stack([np.full(nu,k),q,j],1),np.stack([np.full(nu,k+1),k-nu+j,k-nu+q],1)])
    return V,F,np.concatenate([A.ravel(),[0,0]] if cap else [A.ravel()]),np.concatenate([B.ravel(),[0,1]] if cap else [B.ravel()])
def lathe(prof,nu=96):
    p=np.asarray(prof,float); th=np.linspace(0,TAU,nu,endpoint=False); V=np.stack([np.outer(p[:,0],np.cos(th)),np.outer(p[:,0],np.sin(th)),np.repeat(p[:,1:2],nu,1)],-1).reshape(-1,3); return V,grid(nu,len(p))
def rbox(d,r,n=60): # box with rounded edges
    B,F=ball(n*2,n); b=B/np.abs(B).max(1,keepdims=True); h=np.array(d)/2; k=np.array(h-r); p=b*h; q=np.clip(p,-k,k); e=p-q; l=np.linalg.norm(e,axis=1,keepdims=True); return np.where(l>1e-9,q+e/np.maximum(l,1e-9)*np.minimum(l,r),p),F
def push(V,F,h): return V+nrm(V,F)*np.asarray(h)[:,None]
def join(*parts):
    Vs=[];Fs=[];Cs=[];k=0
    for V,F,C in parts: Vs.append(V);Fs.append(F+k);Cs.append(np.broadcast_to(np.asarray(C,float),V.shape));k+=len(V)
    return np.concatenate(Vs),np.concatenate(Fs),np.concatenate(Cs)
def curve(pts,n=60): # Catmull-Rom through points
    p=np.asarray(pts,float); p=np.concatenate([2*p[:1]-p[1:2],p,2*p[-1:]-p[-2:-1]]); o=[]
    for u in np.linspace(0,len(p)-3-1e-6,n):
        i=int(u); f=u-i; a,b,c,d=p[i:i+4]; o.append(.5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3))
    return np.array(o)
def tofu(r):
    V,F=rbox((1,1,.82),.05,130); p=V.copy(); pit=np.maximum(0,.32-cells(p,11,3))/.32; h=.012*fbm(p,3)+.006*fbm(p,14)-.03*pit; V=push(V,F,h)
    e=step(.40,.5,np.sort(np.abs(p/[1,1,.82]),1)[:,1]); return V,F,mix(mix((.95,.91,.79),(.99,.97,.90),.5+.6*fbm(p,5)),(.84,.76,.58),pit*.8+e*.12)
def crab(r):
    P=np.stack([np.linspace(-.75,.75,150),.02*np.sin(np.linspace(0,3,150)),0*np.linspace(0,1,150)],1); V,F,a,t=tube(P,lambda A,B:((.2+0*A)*(1-.12*np.abs(2*B-1)**14),(.165+0*A)*(1-.12*np.abs(2*B-1)**14)),160)
    q=np.stack([np.cos(a)*7,np.sin(a)*7,t*2.2],1); g=fbm(q,1.3,5); fib=np.abs(lat(q*np.array([2.6,2.6,1]),9)); V=push(V,F,.016*g-.02*(1-fib)**6)
    top=step(-.25,.45,np.sin(a)+.22*g); C=mix((.97,.92,.86),(.86,.20,.10),top*(.86+.3*g)); C=mix(C,(.99,.80,.70),(1-fib)**8*.7)
    end=(t<=0)|(t>=1)|(t<.004)|(t>.996); C[end]=(.97,.93,.87); return V,F,C
def cob(L,R,rows,along,hue,dark,tip):
    def f(r):
        x=np.linspace(0,1,420); prof=R*(1-.55*x**3.2)*np.minimum(1,(x*22+.55))*np.sqrt(np.clip((1-x)*9,0,1)**.8+.02); P=np.stack([(x-.5)*L,0*x,0*x],1)
        V,F,a,t=tube(P,lambda A,B:np.repeat(prof[:,None],220,1),220)
        c=a/TAU*rows; k=np.floor(c); u=np.abs((c%1)-.5)*2; w=np.abs(((t*along+.5*(k%2)+.12*np.sin(k*3.1))%1)-.5)*2; dome=np.sqrt(np.clip(1-u**3,0,1))*np.sqrt(np.clip(1-w**3,0,1)); live=step(.03,.07,t)*(1-step(.93,.99,t))
        V=push(V,F,R*.17*dome*live); rnd=lat(np.stack([k*7.1,np.floor(t*along+.5*(k%2))*3.3,0*t],1),3); C=mix(dark,hue,dome**.7); C=C*(1+.09*rnd)[:,None]; C=mix(C,tip,(1-live)+.5*step(.75,1,t)); return V,F,np.clip(C,0,1)
    return f
def bean(r):
    x=np.linspace(0,1,260); P=np.stack([(x-.5)*1.5,.05*np.sin(x*4.2),0*x],1); s=.028*np.sqrt(np.clip(np.minimum(x*14,(1-x)*9),0,1)+.03)*(1+.13*np.sin(x*TAU*13)**2)
    V,F,a,t=tube(P,lambda A,B:np.repeat(s[:,None],24,1)*(1+.05*np.cos(2*A)),24); n=fbm(V,9); C=mix((.22,.44,.13),(.42,.63,.24),.5+.55*n+.25*np.sin(a)); return V,F,mix(C,(.62,.68,.40),1-step(0,.03,np.minimum(t,1-t)))
def shallots(r):
    parts=[]
    for i in range(230):
        d=unit(r.normal(size=3)); c=d*np.array([.62,.55,.3])*(.45+.55*r.random()**.4); R=.1+.09*r.random(); a0=r.random()*6; s=1.4+3*r.random(); th=np.linspace(a0,a0+s,34); u=unit(r.normal(size=3)); w=unit(np.cross(u,r.normal(size=3))); q=np.cross(u,w)
        P=c+np.outer(np.cos(th)*R*(1+.2*np.sin(th*3)),w)+np.outer(np.sin(th)*R,q)+np.outer(.03*np.sin(th*2+a0),u); T=.030+.018*r.random(); b=r.random()
        V,F,A,B=tube(P,lambda A,B:(.019*(1+.35*np.sin(B*23+A)),T*(.6+.4*np.sin(B*pi))*(1+.2*np.sin(B*17))),10); C=mix((.45,.20,.07),(.86,.56,.24),.25+.6*b+.35*np.sin(B*9+a0)); C=mix(C,(.30,.11,.04),step(.8,1,np.abs(2*B-1))*.7); parts.append((V,F,C))
    return join(*parts)
def garlics(r):
    parts=[]
    B,F=ball(12,8)
    for i in range(420):
        d=unit(r.normal(size=3)); c=d*np.array([.62,.55,.27])*(.5+.5*r.random()**.4); s=np.array([.085,.06,.028])*(.6+.8*r.random(3)); M=np.linalg.qr(r.normal(size=(3,3)))[0]; q=np.sign(B)*np.abs(B)**.75*s*(1+.35*np.sin(B@r.normal(size=(3,3))*3).sum(1,keepdims=True)/2); b=r.random()
        parts.append((q@M+c,F,mix((.62,.36,.10),(.93,.74,.36),b+.35*np.sin(B[:,0]*4+i))))
    return join(*parts)
def seeds(L,W,n,a,b,E,rough):
    def f(r): V,F,S=grains(r,np.array(E),n,L,W,.86,.6,rough); return V,F,mix(a,b,S)
    return f
def rind(r):
    parts=[]
    x=np.linspace(-1,1,170); X,Y=np.meshgrid(x,x); 
    B,F=ball(200,110); p=B*np.array([.75,.42,.13]); p[:,2]+=.30*(p[:,0]/.75)**2*(1+.4*p[:,1])+.10*np.sin(p[:,0]*5+p[:,1]*4)-.12; p[:,1]*=1+.25*np.sin(p[:,0]*4+1)
    c=cells(p,6.5,4); c2=cells(p,15,8); V=push(p,F,.075*(1-c)+.03*(1-c2)+.03*fbm(p,4)); return V,F,mix(mix((.80,.52,.22),(.97,.83,.56),1.25-1.5*c+.3*fbm(p,3)),(.62,.32,.11),step(.62,.95,c)*.8)
def fishball(r):
    B,F=ball(140,90); V=push(B*.75,F,.02*fbm(B,2.2)+.008*fbm(B,9)-.018*np.maximum(0,.2-cells(B,5,2))/.2); return V,F,mix((.90,.84,.72),(.98,.955,.90),.6+.6*fbm(B,3.5))
def olive(r):
    z=np.linspace(-1,1,90); R=.5*np.sqrt(np.clip(1-np.abs(z)**2.3,0,1)); o=[(max(a,.13),h*.68) for a,h in zip(R,z)]; hole=[(.13-.03*math.sin(t*pi),(.68-1.36*t)) for t in np.linspace(0,1,40)]; V,F=lathe(o+hole[1:],110)
    n=fbm(V,4); V=push(V,F,.008*n+.004*fbm(V,16)); return V,F,mix((.07,.045,.06),(.26,.17,.17),.35+.6*n)
def nori(r):
    x=np.linspace(-.75,.75,190); y=np.linspace(-.55,.55,140); X,Y=np.meshgrid(x,y); p=np.stack([X.ravel(),Y.ravel(),0*X.ravel()],1); n=fbm(p,2.1,4,2); f=fbm(p,17,6,3); z=.055*n+.03*np.sin(p[:,0]*3)+.007*f; V=[];Fs=grid(190,140,False)
    e=.012; top=p+np.stack([0*z,0*z,z+e],1); bot=p+np.stack([0*z,0*z,z-e],1); k=len(p); C=mix((.06,.11,.06),(.20,.29,.14),.42+.7*f+.25*n)
    rim=np.concatenate([np.arange(190),np.arange(1,140)*190+189,(139*190+np.arange(188,-1,-1)),np.arange(138,0,-1)*190]); q=np.roll(rim,-1); S=np.concatenate([np.stack([rim,rim+k,q+k],1),np.stack([rim,q+k,q],1)]); return np.concatenate([top,bot]),np.concatenate([Fs,Fs[:,::-1]+k,S]),np.concatenate([C,C])
def sprout(r):
    P=curve([(-.75,.10,0),(-.45,-.04,.02),(-.05,-.03,.03),(.3,.07,.02),(.5,.17,0)],110); V,F,a,t=tube(P,lambda A,B:.012+.046*step(.05,.42,B)*(1-.25*step(.75,1,B)),18); C=mix((.86,.78,.60),(.97,.965,.92),step(.08,.45,t)+.15*fbm(V,6)); parts=[(V,F,C)]
    for k in (-1,1):
        B,G=ball(28,18); q=B*np.array([.115,.062,.06]); q[:,1]+=k*.032; q[:,0]+=.06; c,s=math.cos(.65+k*.18),math.sin(.65+k*.18); q=q@np.array([[c,s,0],[-s,c,0],[0,0,1]])+P[-1]; parts.append((q,G,mix((.80,.72,.30),(.95,.90,.58),.5+.6*fbm(B,3))))
    return join(*parts)
def butter(r):
    V,F=rbox((1.05,.56,.5),.035,110); p=V.copy(); V=push(V,F,.007*fbm(p,3)+.0025*np.sin(p[:,2]*70+fbm(p,2)*3)*(np.abs(p[:,0])>.5)); a=(V+[-.22,0,.25],F,mix((.95,.79,.38),(.995,.90,.58),.5+.5*fbm(p,4)))
    V,F=rbox((.13,.55,.49),.03,60); p=V.copy(); V=push(V,F,.006*fbm(p,4)); c,s=math.cos(-1.05),math.sin(-1.05); V=V@np.array([[c,0,s],[0,1,0],[-s,0,c]]).T+[.56,.01,.155]; return join(a,(V,F,mix((.95,.79,.38),(.995,.90,.58),.5+.5*fbm(p,4))))
def pasta(bend,L,R,cut,rows):
    def f(r):
        x=np.linspace(0,1,90); 
        if bend: A=(x-.5)*bend; q=L/bend; P=np.stack([np.sin(A)*q,(1-np.cos(A))*q,0*x],1)
        else: P=np.stack([(x-.5)*L,0*x,0*x],1)
        o,F,a,t=tube(P,lambda A,B:R*(1+.055*np.cos(A*rows)),160,False); i,_,_,_=tube(P,lambda A,B:R*.74+0*A,160,False)
        if cut: 
            for v in (o,i): v[:,0]+=cut*v[:,1]*np.where(t<.5,1-2*t,2*t-1)*1.0
        k=len(o); nu=160; j=np.arange(nu); q=(j+1)%nu; e=k-nu; rim=np.concatenate([np.stack([j,j+k,q+k],1),np.stack([j,q+k,q],1),np.stack([e+j,e+q,e+q+k],1),np.stack([e+j,e+q+k,e+j+k],1)])
        V=np.concatenate([o,i]); F=np.concatenate([F,F[:,::-1]+k,rim]); T=np.concatenate([t,t]); return V,F,mix((.88,.67,.32),(.98,.86,.56),.55+.5*fbm(V,6)+.25*np.cos(np.concatenate([a,a])*rows))
    return f
def mozz(r):
    B,F=ball(160,100); p=np.sign(B)*np.abs(B)**.9*np.array([.75,.72,.54]); V=push(p,F,.03*fbm(B,1.7)+.007*fbm(B,7)); return V,F,mix((.93,.90,.80),(.995,.985,.955),.55+.6*fbm(B,3))
def mozzcut(r):
    V,F=lathe([(0,.10)]+[(.75*x,.10) for x in np.linspace(.03,.93,46)]+[(.75-.06+.06*math.cos(t),.1*math.sin(t)) for t in np.linspace(1.4,-1.4,16)]+[(.75*x,-.10) for x in np.linspace(.93,.03,46)]+[(0,-.10)],150); a=np.arctan2(V[:,1],V[:,0]); V[:,:2]*=(1+.05*np.sin(2*a+1)+.03*np.sin(5*a))[:,None]; p=V.copy()
    V[:,2]+=.012*fbm(p,4)-.02*np.maximum(0,.25-cells(p,7,5))/.25*(p[:,2]>0); return V,F,mix((.92,.89,.79),(.995,.985,.95),.55+.6*fbm(p,5))
def chashu(r):
    V,F=lathe([(0,.07)]+[(.75*x,.07) for x in np.linspace(.01,.95,120)]+[(.71+.04*math.cos(t),.07*math.sin(t)) for t in np.linspace(1.4,-1.4,16)]+[(.75*x,-.07) for x in np.linspace(.95,.01,120)]+[(0,-.07)],420)
    p=V.copy(); a=np.arctan2(p[:,1],p[:,0]); R=np.hypot(p[:,0],p[:,1])/.75; n=fbm(p*[1,1,.2],2.4,3); s=(R*2.1-a/TAU+.17*n)%1; fat=np.maximum(step(.60,.68,s)*(1-step(.90,.98,s)),.0)*step(.12,.25,R); fib=fbm(np.stack([a*R*9,R*2.2,0*a],1),2.6,8)
    C=mix(mix((.60,.36,.27),(.80,.57,.45),.5+.8*fib),(.95,.87,.76),fat*(.95+.2*fib)); rim=step(.90,.965,R+.02*n); C=mix(C,(.36,.15,.06),rim*.92); V[:,:2]*=(1+.05*np.sin(2*a+.4)+.025*np.sin(5*a+2))[:,None]; V[:,2]+=np.sign(p[:,2])*(.007*fib-.014*(1-fat)*(R<.93)+.012*n); return V,F,C
def tortilla(r):
    V,F=lathe([(0,.018)]+[(.75*x,.018) for x in np.linspace(.01,.985,130)]+[(.75,0)]+[(.75*x,-.018) for x in np.linspace(.985,.01,130)]+[(0,-.018)],300); p=V*[1,1,0]; a=np.arctan2(p[:,1],p[:,0]); n=fbm(p,1.7,5); m=fbm(p,6,9); bl=np.maximum(0,.42-cells(p,3.4,7))/.42
    V=V+np.stack([0*n,0*n,.035*n+.02*bl+.004*m],1); V[:,:2]*=(1+.012*np.sin(a*3)+.01*np.sin(a*8+1))[:,None]; return V,F,mix(mix((.86,.66,.32),(.96,.83,.52),.5+.6*m),(.52,.29,.10),step(.12,.7,bl+.3*m)*.8)
def thaiegg(r):
    B,F=ball(220,130); p=B*np.array([.62,.62,.56]); V=push(p,F,.012*fbm(B,2)); a=np.arctan2(B[:,1],B[:,0]); q=np.stack([np.cos(a)*5,np.sin(a)*5,B[:,2]*1.1],1); s=fbm(q,1.5,4); g=step(-.18,.22,s+.55*B[:,2]+.1); parts=[(V,F,mix((.90,.93,.78),(.33,.56,.17),g*(.88+.25*fbm(B,6))))]
    B,F=ball(200,90); a=np.arctan2(B[:,1],B[:,0]); lobe=.30+.52*np.abs(np.cos(a*2.5))**1.6; th=np.arccos(np.clip(B[:,2],-1,1))/pi*lobe*2.0; up=th<=lobe; d=np.where(up,th,2*lobe-th); h=np.where(up,.045,.0)*np.clip(1-d/lobe,0,1)**.4; R=1+h+.012; s=np.sin(d*1.25)[:,None]
    q=np.concatenate([s*np.stack([np.cos(a),np.sin(a)],1)*.62*R[:,None],(np.cos(d*1.25)*.56*R)[:,None]],1); parts.append((q,F,mix((.25,.40,.13),(.48,.62,.25),.5+.7*fbm(q,9))))
    P=curve([(0,0,.5),(.01,.0,.66),(.05,.02,.80),(.11,.03,.90)],30); V,F,a,t=tube(P,lambda A,B:.055+.03*(1-B)+.02*step(.8,1,B),40); parts.append((V,F,mix((.36,.50,.18),(.62,.62,.38),t+.3*fbm(V,9)))); return join(*parts)
def skin(p,k=1): # squid skin: milk white with fine red-brown freckles
    c=cells(p,17,3); d=cells(p,34,6); return mix(mix((.93,.86,.80),(.985,.95,.91),.5+.6*fbm(p,4)),(.62,.30,.28),np.clip(step(.42,.18,c)*.75+step(.36,.15,d)*.4,0,1)*k)
def squid(r):
    x=np.linspace(0,1,170); s=.172*np.sin(np.clip(x*1.22+.02,0,1)*pi/2)**.75*(1+.05*np.sin(x*9)); P=np.stack([-.75+x*.92,0*x,0*x],1); V,F,a,t=tube(P,lambda A,B:(np.repeat(s[:,None],110,1),np.repeat(s[:,None],110,1)*.72),110); V=push(V,F,.008*fbm(V,5)); parts=[(V,F,skin(V,.55+.45*step(-.5,.6,np.sin(a))))]
    B,G=ball(70,44)
    for k in (-1,1): q=B*np.array([.27,.17,.018]); q[:,2]+=.02*np.sin(q[:,0]*14)*np.abs(B[:,1]); c,n=math.cos(k*.5),math.sin(k*.5); q=q@np.array([[c,n,0],[-n,c,0],[0,0,1]])+[-.47,k*.17,.02]; parts.append((q,G,skin(q,.8)))
    q=B*np.array([.12,.10,.085])+[.235,0,0]; parts.append((q,G,skin(q,.9)))
    for k in (-1,1): q=B*np.array([.033,.02,.033])+[.24,k*.092,.012]; parts.append((q,G,(.05,.04,.05)))
    for i in range(8):
        w=(i-3.5)/3.5; P=curve([(.31,w*.05,0),(.42,w*.12,-.01+.02*math.sin(i*2)),(.56,w*.2+.02*math.sin(i*5),-.02),(.70,w*.24+.05*math.sin(i*3),-.03+.03*math.cos(i*4))],60); V,F,a,t=tube(P,lambda A,B:.029*(1-.72*B)*(1+.16*np.maximum(0,np.sin(B*70))*(np.sin(A)<-.2)),20); parts.append((V,F,skin(V,.6)))
    return join(*parts)
def ring(r):
    t=np.linspace(0,TAU,240,endpoint=False); a=np.linspace(0,TAU,40,endpoint=False); T,A=np.meshgrid(t,a,indexing='ij'); W=.075*(1+.12*np.sin(3*T)); H=.17*(1+.08*np.sin(2*T+1)); R=.60+.03*np.sin(2*T)+np.sign(np.cos(A))*np.abs(np.cos(A))**.7*W; Z=np.sign(np.sin(A))*np.abs(np.sin(A))**.7*H
    V=np.stack([R*np.cos(T),R*np.sin(T)*.9,Z],-1).reshape(-1,3); F=grid(40,240); F=np.concatenate([F,np.stack([239*40+np.arange(40),239*40+(np.arange(40)+1)%40,(np.arange(40)+1)%40],1),np.stack([239*40+np.arange(40),(np.arange(40)+1)%40,np.arange(40)],1)]); p=V.copy(); V=push(V,F,.012*fbm(p,3.5)+.005*fbm(p,12)); out=(np.cos(A).ravel()>.3); return V,F,mix(mix((.93,.88,.81),(.99,.965,.93),.5+.6*fbm(p,4)),skin(p),out*.75)
def dough(r):
    V,F=lathe([(0,.05)]+[(x,.05+.045*step(.55,.68,np.array(x))-.0) for x in np.linspace(.01,.68,110)]+[(.68+.07*math.sin(t),.025+.07*math.cos(t)) for t in np.linspace(0,pi,40)]+[(x,-.045) for x in np.linspace(.67,.01,60)]+[(0,-.045)],260); p=V.copy(); a=np.arctan2(p[:,1],p[:,0]); n=fbm(p,2.6,4); V=push(V,F,.02*n+.006*fbm(p,9)); V[:,:2]*=(1+.025*np.sin(3*a)+.015*np.sin(7*a+1))[:,None]; return V,F,mix((.90,.81,.63),(.985,.95,.86),.55+.8*fbm(p,6,8))
def udon(big):
    def f(r): V,F,S=strands(r,dome if big else flat,64 if big else 34,.062 if big else .115,.055 if big else .10,6,.84,100 if big else 70,10); V=settle(V) if big else V; return V,F,mix((.86,.81,.69),(.975,.95,.88),S)
    return f
#name: build, voxel, triangles, roughness, picture, core (squashed ball inside a heap), cage
J={'tofu':(tofu,.02,260,.55,512,0,.05),'crab':(crab,.018,420,.42,512,0,.04),'baby_corn':(cob(1.5,.19,13,34,(.97,.87,.52),(.78,.60,.24),(.93,.86,.62)),.009,3600,.42,1024,0,.05),'corn':(cob(1.5,.27,15,36,(.985,.79,.20),(.72,.44,.06),(.93,.87,.62)),.02,700,.35,512,0,.06),
'long_bean':(bean,.012,170,.42,256,0,.02),'fried_shallot':(shallots,.015,1300,.5,512,(.56,.49,.26),.08),'fried_garlic':(garlics,.022,700,.5,512,(.5,.44,.2),.08),'sesame':(seeds(.062,.036,2600,(.80,.66,.42),(.98,.92,.76),(.62,.56,.24),.1),.016,600,.5,512,(.55,.5,.2),.05),'toasted_rice':(seeds(.05,.032,3200,(.52,.33,.13),(.90,.72,.42),(.62,.56,.24),.45),.016,600,.6,512,(.55,.5,.2),.05),
'pork_rind':(rind,.018,520,.55,512,0,.06),'fish_ball':(fishball,.03,300,.38,256,0,.05),'olive':(olive,.022,420,.22,256,0,.03),'seaweed':(nori,0,420,.5,512,0,.03),'sprout':(sprout,.014,300,.35,256,0,.03),'butter':(butter,.02,420,.38,512,0,.04),
'macaroni':(pasta(2.7,1.5,.30,0,14),.018,520,.42,256,0,.04),'penne':(pasta(0,1.35,.26,1.1,16),.018,460,.42,256,0,.04),'mozzarella':(mozz,.03,320,.32,256,0,.05),'mozzarella_cut':(mozzcut,.018,260,.35,256,0,.04),'chashu':(chashu,.016,320,.4,512,0,.04),'tortilla':(tortilla,.014,420,.75,512,0,.03),'eggplant':(thaiegg,.022,900,.3,512,0,.05),
'squid':(squid,.013,1500,.3,512,0,.04),'squid_ring':(ring,.018,420,.3,256,0,.04),'dough':(dough,.018,700,.75,512,0,.05),'udon':(udon(0),.02,1100,.3,512,(.42,.36,.24),.07),'udon_mound':(udon(1),.012,2800,.3,1024,(.43,.40,.215),.05)}
for name,(build,vox,ntri,rough,px,core,cage) in J.items():
  if only and name not in only: continue
  try:
    t0=time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); r=np.random.default_rng(7); sc=bpy.context.scene; sc.world=bpy.data.worlds.new('w')
    V,F,C=build(r)
    if np.einsum('ij,ij->i',V[F[:,0]],np.cross(V[F[:,1]],V[F[:,2]])).sum()<0: F=F[:,::-1]
    if core: B,G=ball(32,20); k=len(V); B=B*np.array(core); B=settle(B) if 'mound' in name else B; F=np.concatenate([F,G+k]); C=np.concatenate([C,np.repeat(C.mean(0)[None]*.45,len(B),0)]); V=np.concatenate([V,B])
    s=1.5/np.ptp(V,axis=0).max(); V=V*s; hi=mesh('hi',V,F); rgb=np.ones((len(V),4),'f'); rgb[:,:3]=np.clip(C,0,1)**2.2; hi.data.color_attributes.new('s','FLOAT_COLOR','POINT').data.foreach_set('color',rgb.ravel())
    low=hi.copy(); low.data=hi.data.copy(); bpy.context.collection.objects.link(low); act(low)
    if vox: m=low.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=vox; bpy.ops.object.modifier_apply(modifier='r')
    n=sum(len(p.vertices)-2 for p in low.data.polygons); m=low.modifiers.new('d','DECIMATE'); m.ratio=min(1,ntri/n); bpy.ops.object.modifier_apply(modifier='d')
    for p in low.data.polygons: p.use_smooth=True
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.006); bpy.ops.object.mode_set(mode='OBJECT')
    hm=bpy.data.materials.new('h'); hm.use_nodes=True; T=hm.node_tree; T.nodes.clear(); O=T.nodes.new('ShaderNodeOutputMaterial'); e=T.nodes.new('ShaderNodeEmission'); at=T.nodes.new('ShaderNodeAttribute'); at.attribute_name='s'; T.links.new(at.outputs['Color'],e.inputs[0]); T.links.new(e.outputs[0],O.inputs[0]); hi.data.materials.append(hm)
    mt=bpy.data.materials.new(name); mt.use_nodes=True; low.data.materials.clear(); low.data.materials.append(mt); nt=mt.node_tree; bs=next(x for x in nt.nodes if x.type=='BSDF_PRINCIPLED'); I={}
    for q in 'cna':
        I[q]=bpy.data.images.new(name+'_'+q,px,px,float_buffer=q=='a')
        if q!='c': I[q].colorspace_settings.name='Non-Color'
        x=nt.nodes.new('ShaderNodeTexImage'); x.image=I[q]; I[q+'t']=x
    sc.render.engine='CYCLES'; sc.cycles.samples=24; sc.cycles.use_denoising=False; sc.render.bake.margin=8; sc.world.light_settings.distance=.13
    hi.select_set(True); low.select_set(True); bpy.context.view_layer.objects.active=low; kw=dict(use_selected_to_active=True,cage_extrusion=cage*s,max_ray_distance=cage*s*2.6)
    for q,ty in (('n','NORMAL'),('a','AO'),('c','EMIT')): nt.nodes.active=I[q+'t']; bpy.ops.object.bake(type=ty,**kw)
    c=np.empty(px*px*4,'f'); I['c'].pixels.foreach_get(c); o=np.empty(px*px*4,'f'); I['a'].pixels.foreach_get(o); c=c.reshape(-1,4); o=np.clip(o.reshape(-1,4)[:,:1],0,1)
    ao=.4+.6*o**.8; c[:,:3]*=ao**np.array([.8,1.05,1.3]); c[:,3]=1; I['c'].pixels.foreach_set(c.ravel()); I['c'].update()
    if px>256 and not 'mound' in name: I['n'].scale(px//2,px//2) if not core else None
    nt.links.new(I['ct'].outputs[0],bs.inputs['Base Color']); nm=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(I['nt'].outputs[0],nm.inputs['Color']); nt.links.new(nm.outputs[0],bs.inputs['Normal']); bs.inputs['Roughness'].default_value=rough
    nt.nodes.remove(I['at']); bpy.data.objects.remove(hi); low.name=name
    for q in 'cn': I[q].pack()
    p=os.path.join(out,name+'.glb'); bpy.ops.export_scene.gltf(filepath=p,export_format='GLB',export_image_format='WEBP',export_image_quality=88,export_animations=False,export_yup=True)
    print('OUT',name,len(F),'->',len(low.data.polygons),os.path.getsize(p)//1024,'KB',round(time.time()-t0,1),'s',flush=True)
  except Exception as e:
    import traceback; print('FAIL',name,repr(e)[:200],flush=True); traceback.print_exc()
