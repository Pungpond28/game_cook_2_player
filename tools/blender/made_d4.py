# Spring onion and Chinese sausage: no usable scan was found, so they are modelled here with painted detail and baked like the others.
# blender -b --factory-startup -P made_d4.py -- <outdir> [name,name]
import os
_s=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'pieces_d4.py'),encoding='utf-8').read()
_h,_t=_s.split('\n#name: build')
exec(_h.replace("os.path.abspath(__file__)","r'%s'"%os.path.abspath(__file__)))
def springonion(r):
    P=[]
    ax=lambda z: np.stack([.010*np.sin(z*3.1),.008*np.sin(z*2.3+1),z],-1)
    def green(z,a,k=0): # white foot, pale green, then deep green with a grey bloom; fine lines run lengthwise
        l=fbm(np.stack([np.cos(a)*9,np.sin(a)*9,z*.8+k],-1),2.2,5); b=fbm(np.stack([np.cos(a),np.sin(a),z*2+k],-1),1.7,9)
        c=mix((.945,.945,.90),(.80,.88,.62),step(.34,.56,z+.05*l)); c=mix(c,(.50,.68,.30),step(.52,.74,z+.05*l)); c=mix(c,(.21,.42,.14),step(.68,.98,z+.06*b)); c=mix(c,(.36,.54,.32),step(.8,1.05,z)*np.clip(.28+.7*b,0,.55))
        return c*(1+.13*l)[:,None]
    z=np.linspace(.055,.80,150); path=ax(z)
    rad=lambda A,B:(.043+.020*np.exp(-((B-.045)/.075)**2)-.018*np.exp(-(B/.018)**2)+.0012*np.sin(A*17+3*np.sin(B*5))+.0016*np.sin(A*5+B*7))
    V,F,a,t=tube(path,rad,110); P.append((V,F,green(V[:,2],a)*(1-.22*np.exp(-(t/.02)**2))[:,None]))
    # an outer skin that stops part way in a slanted, papery edge
    z=np.linspace(.10,.66,120); th=np.linspace(-2.2,2.2,90); A,Z=np.meshgrid(th,z); top=.60-.20*(np.abs(A)/2.2)**2+.012*np.sin(A*9); Z=.10+(Z-.10)/.56*(top-.10); B=(Z-.055)/.745; q=rad(A,B)+.0035+.002*np.sin(A*3+Z*20)*np.clip(Z*2,0,1)
    C=ax(Z.ravel()); V=C+np.stack([np.cos(A)*q,np.sin(A)*q,0*q],-1).reshape(-1,3); F=grid(90,120,False); e=step(.90,1,(Z/top).ravel()); W=V-np.stack([np.cos(A),np.sin(A),0*A],-1).reshape(-1,3)*.0045
    c=mix(green(V[:,2]-.05,A.ravel(),3),(.90,.86,.70),e*.7); P.append((np.concatenate([V,W]),np.concatenate([F,F[:,::-1]+len(V)]),np.concatenate([c,c])))
    # hollow leaves, some cut square, some with a dry tip
    for i,(an,h,sp,w,cut) in enumerate([(.4,1.50,.075,.030,1),(2.6,1.46,.070,.029,1),(4.6,1.38,.085,.028,0),(1.6,1.27,.060,.024,0),(5.7,1.18,.050,.021,0),(3.5,1.42,.030,.026,1)]):
        d=np.array([math.cos(an),math.sin(an),0]); n=np.array([-d[1],d[0],0]); base=ax(np.array([.66]))[0]
        k=[base+d*.012,base+d*(.020)+[0,0,.12],base+d*(.024+sp*.35)+n*.006+[0,0,.32],base+d*(.03+sp*.8)+n*.018*(-1)**i+[0,0,(h-.66)*.72],[*(base+d*(.03+sp*1.05)+n*.012*(-1)**i)[:2],h]]
        path=curve(k,130); f=(lambda w,cut,i:lambda A,B:(w*(.72+.5*np.sin(np.clip(B*1.5+.25,0,1.57)))*(1-(.25 if cut else .90)*B**(1.3 if cut else 3))*(1+.02*np.sin(A*13+i)),w*.74*(.72+.5*np.sin(np.clip(B*1.5+.25,0,1.57)))*(1-(.25 if cut else .90)*B**(1.3 if cut else 3))*(1-.16*np.clip(np.cos(A*2+i),0,1))))(w,cut,i)
        V,F,a,t=tube(path,f,60); c=green(V[:,2]+.06*(i%3),a,i*3); c=mix(c,(.70,.62,.36),step(.93,1,t)*(0 if cut else .8))
        if cut: c=mix(c,(.16,.30,.10),step(.999,1,t)*(np.arange(len(V))>=len(V)-1)*.9); V[-1,2]-=.035
        P.append((V,F,c))
    for i in range(34): # roots
        a=r.random()*TAU; q=.026*math.sqrt(r.random()); b=ax(np.array([.06]))[0]+[q*math.cos(a),q*math.sin(a),0]; o=np.array([math.cos(a),math.sin(a),0])*(.012+.045*r.random()); w=r.normal(size=3)*.010
        V,F,A,t=tube(curve([b,b+o*.4+[0,0,-.025]+w,b+o+[0,0,-.045-.03*r.random()]],10),lambda A,B:.0042*(1-.45*B),6); P.append((V,F,mix((.86,.80,.62),(.66,.54,.36),t)))
    V,F,C=join(*P); V=V-[0,0,V[:,2].min()]; V[:,:2]-=(V[:,:2].max(0)+V[:,:2].min(0))/2; return V,F,C
def lapcheong(r):
    n=420; y=np.linspace(-.66,.66,n); path=np.stack([.075*np.cos(y*2.1)-.05+.008*np.sin(y*9),y,0*y+.14+.006*np.sin(y*7)],-1)
    def f(A,B):
        e=np.clip(np.minimum(B,1-B)/.085,0,1); return .128*np.sqrt(np.clip(1-(1-e)**2.2,.012,1))*(1+.05*np.sin(B*9+1)+.03*np.sin(A*2+B*6))
    V,F,a,t=tube(path,f,240); s=t*1.32; u=np.stack([np.cos(a)*.13,np.sin(a)*.13,s],-1)
    e=step(0,.10,np.minimum(t,1-t)); warp=u+.02*np.stack([fbm(u,7,3),fbm(u,7,4),fbm(u,5,5)],-1)
    ridge=1-np.abs(fbm(warp*[1,1,.26],15,11,3))*2.4; fine=1-np.abs(fbm(warp*[1,1,.4],38,12,2))*2.2 # skin drawn into long wrinkles as it dried
    fat=step(.44,.20,cells(warp*[1,1,.8],19,5)); fat2=step(.42,.2,cells(warp,34,8)); G=np.clip(fat+.6*fat2,0,1)
    h=.0135*ridge+.0042*fine+.0030*G; V=push(V,F,h*(.35+.65*e)); vein=np.clip(-ridge*.9-.1,0,1)
    lean=mix((.40,.085,.060),(.56,.16,.10),.5+.8*fbm(u,9,21)); c=mix(lean,(.72,.42,.33),G*(.50+.30*fbm(u,16,31))); c=mix(c,(.27,.055,.045),np.clip(.85-ridge,0,1)*.7); c=mix(c,(.33,.08,.06),(1-e)*.75); P=[(V,F,c)]
    for g,k in ((-1,0),(1,n-1)): # twisted, tied ends
        b=path[k]; d=np.array([0,g,0.]); q=[b-d*.02,b+d*.035,b+d*.075+[.006,0,-.012],b+d*.11+[-.008*g,0,-.028]]
        V,F,a,t=tube(curve(q,60),lambda A,B:.017+.016*B**2+.005*np.sin(A*5+B*16)*(.4+B),40); P.append((V,F,mix((.36,.12,.08),(.62,.36,.22),t+.3*np.sin(a*5+t*16))))
        th=np.linspace(0,TAU*3,160); ring=np.stack([b[0]+np.cos(th)*.0235,b[1]+g*(.012+.0022*th/TAU*2.4),b[2]+np.sin(th)*.0235],-1); V,F,a,t=tube(ring,lambda A,B:0*A+.0052,10); P.append((V,F,mix((.80,.72,.55),(.95,.90,.78),.5+.5*np.sin(a*2+t*160))))
    V,F,C=join(*P); V=V-[0,0,V[:,2].min()]; V[:,:2]-=(V[:,:2].max(0)+V[:,:2].min(0))/2; return V,F,C
J={'spring_onion':(springonion,.0055,3000,.42,1024,0,.012),'chinese_sausage':(lapcheong,.009,4200,.33,1024,0,.02)}
exec('for name,(build,'+_t.split('\nfor name,(build,')[1])
