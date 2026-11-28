# Gera app/avaliacao3d/avatar-f.bin e avatar-m.bin a partir do MakeHuman (CC0). Rode na raiz do site, com o base.obj e o repositório do MakeHuman (pastas targets/macrodetails e rigs) baixados ao lado: python3 scripts/avatar3d/gerar-avatar.py 22
import json, numpy as np, struct
T='repo/makehuman/data/targets/macrodetails/'
V=[];F=[];grp=None;G={}
for ln in open('base.obj'):
    if ln.startswith('v '): V.append([float(x) for x in ln.split()[1:4]])
    elif ln.startswith('g '): grp=ln.split()[1].strip()
    elif ln.startswith('f '):
        idx=[int(p.split('/')[0])-1 for p in ln.split()[1:]]
        if grp=='body': F.append(idx)
        G.setdefault(grp,set()).update(idx)
V=np.array(V)
def tgt(name,w):
    d=np.zeros_like(V)
    for ln in open(T+name):
        if ln.startswith('#') or not ln.strip(): continue
        p=ln.split(); d[int(p[0])]+=w*np.array([float(x) for x in p[1:4]])
    return d
def cen(v,g): return v[sorted(G[g])].mean(0)
W8=json.load(open('repo/makehuman/data/rigs/default_weights.mhw'))['weights']
def peso_braco(suf):
    w=np.zeros(len(V))
    for k,lst in W8.items():
        if k.endswith(suf) and k.split('.')[0].startswith(('upperarm','lowerarm','wrist','metacarpal','finger')):
            for i,x in lst: w[i]+=x
    return np.clip(w,0,1)
def baixa_bracos(v,ang):
    v=v.copy()
    for lado,suf in (('l','.L'),('r','.R')):
        S=cen(v,f'joint-{lado}-shoulder'); sg=np.sign(S[0])
        w=peso_braco(suf); d=v-S
        th=-sg*np.radians(ang)*w; c,s=np.cos(th),np.sin(th)
        x=d[:,0].copy(); y=d[:,1].copy()
        v[:,0]=S[0]+x*c-y*s; v[:,1]=S[1]+x*s+y*c
    return v
def corpo(sexo,musc,ang):
    v=V.copy()
    for e in ['african','asian','caucasian']: v+=tgt(f'{e}-{sexo}-young.target',1/3)
    v+=tgt(f'universal-{sexo}-young-averagemuscle-averageweight.target',1-musc)
    v+=tgt(f'universal-{sexo}-young-maxmuscle-averageweight.target',musc)
    v=baixa_bracos(v,ang)
    used=sorted({i for f in F for i in f}); m={o:n for n,o in enumerate(used)}
    pos=v[used]; tri=[]
    for f in F:
        f=[m[i] for i in f]; tri+=[f[0],f[1],f[2]]+([f[0],f[2],f[3]] if len(f)==4 else [])
    pos=pos-[0,pos[:,1].min(),0]; pos/=pos[:,1].max()
    braco=(peso_braco('.L')+peso_braco('.R'))[used]
    return pos,tri,braco
import sys
ang=float(sys.argv[1]) if len(sys.argv)>1 else 20
for nome,sx,mu in (('f','female',.35),('m','male',.45)):
    pos,tri,braco=corpo(sx,mu,ang)
    q=np.round(pos*30000).astype('<i2')
    with open(f'app/avaliacao3d/avatar-{nome}.bin','wb') as fh:
        fh.write(struct.pack('<II',len(pos),len(tri))); fh.write(q.tobytes()); fh.write(np.array(tri,dtype='<u2').tobytes()); fh.write(np.round(np.clip(braco,0,1)*255).astype('u1').tobytes())
print('ok')
