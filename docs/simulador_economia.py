"""MANITA · simulador de economía (Monte Carlo). Compara el sistema actual con el de Misiones de Club.
Perfiles: días por semana, tandas por día (CPU / amigo), % de victorias, dorados y paradas por tanda.
Estrategia de compra: Pasaporte Mundial (130, 2 cartas) mientras falte más del 30 %; después, Nuevo Horizonte (300, país nuevo garantizado).
Repetidos: receta de 8 repetidos + 130 → país nuevo; si no llega, 3 repetidos → 1 mundial.
"""
import random,statistics as st,sys,json
N=198
PROF={'ocasional':dict(days=3,cpu=2,ami=0,win=.45,gold=1.2,sav=1.0,miss_d=.55),
      'habitual':dict(days=5,cpu=3,ami=1,win=.5,gold=1.5,sav=1.2,miss_d=.8),
      'intensivo':dict(days=7,cpu=4,ami=5,win=.55,gold=1.8,sav=1.4,miss_d=.95)}
def run(sysname,prof,weeks,seed,extra=None):
    R=random.Random(seed);own=[0]*N;f=0;P=PROF[prof]
    def new_ids():return [i for i in range(N) if own[i]==0]
    def add(i):own[i]+=1
    def rnd():add(R.randrange(N))
    def choose_new(k=3):
        L=new_ids()
        if L:add(R.choice(L))
    for i in range(3):rnd()          # sobre de bienvenida aproximado
    res={}
    for w in range(1,weeks+1):
        wk_done=0;wk_tandas=0;wk_wins=0;wk_gold=0;wk_sav=0
        days=R.sample(range(7),P['days'])
        for d in range(7):
            if d not in days:continue
            first=True
            nt=P['cpu']+P['ami']
            for t in range(nt):
                win=R.random()<P['win'];g=max(0,round(R.gauss(P['gold'],.8)));s=max(0,round(R.gauss(P['sav'],.8)))
                base=(50 if win else 20)+5*g+10*s
                if t<P['cpu']:mult=1 if t<3 else .15
                else:mult=1.3 if (t-P['cpu'])<5 else .15
                f+=round(base*mult)+(60 if first else 0);first=False
                wk_tandas+=1;wk_wins+=win;wk_gold+=g;wk_sav+=s
            if sysname=='actual':
                # 3 retos (≈40 cada uno) y, si cumples los 3, 1 futbolista nuevo a elegir entre 3
                done=sum(R.random()<P['miss_d'] for _ in range(3));f+=40*done
                if done==3:choose_new()
            else:
                # misiones diarias: mismo presupuesto en fichas (≈40 cada una), sin carta diaria
                done=sum(R.random()<P['miss_d'] for _ in range(3));f+=40*done
        if sysname!='actual':
            # misiones semanales: 5 disponibles; con 3 → recompensa principal; con 5 → extra
            p_each=min(.95,.25+.11*wk_tandas)   # más tandas, más fácil cumplirlas
            wdone=sum(R.random()<p_each for _ in range(5))
            if wdone>=3:
                for _ in range(extra.get('elecciones',2)):choose_new()
                f+=extra.get('fichas3',0)
            if wdone==5:f+=extra.get('fichas5',0)
            if extra.get('ruta'):  # futuras recompensas competitivas (solo para medir impacto)
                pts=3*wk_wins+min(3,wk_tandas-wk_wins)
                if pts>=18:rnd();rnd();choose_new()
                elif pts>=9:rnd();rnd()
        # compras
        while True:
            col=sum(1 for x in own if x);
            if col>=N:break
            if col<N*.7 and f>=130:f-=130;rnd();rnd();continue
            if col>=N*.7 and f>=300:f-=300;choose_new();continue
            break
        while True:
            dups=sum(max(0,x-1) for x in own);col=sum(1 for x in own if x)
            if col>=N:break
            if dups>=8 and f>=130:
                k=8
                for i in range(N):
                    while own[i]>1 and k:own[i]-=1;k-=1
                f-=130;choose_new();continue
            if dups>=3 and col<N*.7:
                k=3
                for i in range(N):
                    while own[i]>1 and k:own[i]-=1;k-=1
                rnd();continue
            break
        res[w]=sum(1 for x in own if x)
    return res
def summary(sysname,extra=None,weeks=(4,8,12,24),runs=60):
    out={}
    for pr in PROF:
        rs=[run(sysname,pr,24,s,extra) for s in range(runs)]
        out[pr]={w:round(st.mean(r[w] for r in rs)) for w in weeks}
        full=[next((w for w in range(1,25) if r[w]>=N),99) for r in rs]
        out[pr]['completa_sem']=round(st.median(full),1)
    return out
if __name__=='__main__':
    configs={'ACTUAL (retos + carta diaria)':('actual',None),
             'MISIONES: 2 elecciones semanales':('mis',{'elecciones':2,'fichas3':60,'fichas5':60}),
             'MISIONES: 3 elecciones semanales':('mis',{'elecciones':3,'fichas3':60,'fichas5':60}),
             'MISIONES 3 elec + futura Ruta Mundial':('mis',{'elecciones':3,'fichas3':60,'fichas5':60,'ruta':1})}
    allr={}
    for name,(s,e) in configs.items():
        r=summary(s,e);allr[name]=r
        print('\n'+name)
        for pr,v in r.items():print(f"  {pr:10s} sem4 {v[4]:3d}  sem8 {v[8]:3d}  sem12 {v[12]:3d}  sem24 {v[24]:3d}   completa ≈ semana {v['completa_sem']}")
    json.dump(allr,open('/tmp/eco/res.json','w'),ensure_ascii=False,indent=1)
