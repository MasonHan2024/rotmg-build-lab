// RotMG damage engine. Pure functions over data.json, no DOM.
const STATS=['hp','mp','att','def','spd','dex','vit','wis'];
const EXALT={hp:5,mp:5,att:1,def:1,spd:1,dex:1,vit:1,wis:1};
function makeEngine(D){
  const cls=n=>D.classes.find(c=>c.n===n);
  /* A set: {cls, gear:[i,i,i,i], en:[[e..]x4], ex:{stat:0-5}, buff:{...}, eff:100, hits:bool, ls:0-100} */
  function gearList(s){
    return s.gear.map((g,k)=>g==null||g<0?null:{it:D.items[g],k,en:(s.en[k]||[]).filter(e=>e>=0).map(e=>D.ench[e])});
  }
  function stats(s){
    const c=cls(s.cls),G=gearList(s).filter(Boolean),flat={},out={},extra={mpr:0,mfr:0};
    STATS.forEach(k=>flat[k]=(s.ex&&s.ex[k]||0)*EXALT[k]);
    const add=i=>{for(const k in i||{})flat[k]+=i[k]};
    const rel=[],bon=[];
    for(const g of G)for(const e of [g.it.e,...g.en.map(x=>x.e)]){
      add(e.i);if(e.r)rel.push(...e.r);if(e.b)bon.push(...e.b);extra.mpr+=e.mpr||0;extra.mfr+=e.mfr||0;
    }
    const sets=[];
    for(const S of D.sets){
      const n=new Set(s.gear.filter(g=>S.p.includes(g))).size;if(n<2)continue;
      // alien cores and similar: one ring shared by many weapons; the bonus belongs to that ring, so it must be worn
      if(S.p.length>4){const r=S.p.filter(g=>D.items[g].s===9);if(r.length&&!r.includes(s.gear[3]))continue}
      sets.push({n:S.n,k:n});add(S[2]);if(n>=3)add(S[3]);if(n>=4)add(S[4]);
    }
    STATS.forEach(k=>out[k]=c.b[k]+flat[k]);
    const base={...out},relAdd={};STATS.forEach(k=>relAdd[k]=0);
    for(const [k,a,f] of bon)relAdd[k]+=flat[f]*a/100;       // % of bonus stat
    for(const [k,a,f] of rel)relAdd[k]+=base[f]*a/100;       // % of total stat
    STATS.forEach(k=>out[k]+=relAdd[k]);
    const bf=s.buff||{};
    for(const k of STATS)out[k]+=+(bf['+'+k]||0);
    return {out,flat,relAdd,base:c.b,extra,sets};
  }
  const freq=dex=>1.5+6.5*Math.max(0,dex)/75;
  function subattacks(g){
    let S=g.it.w.map(x=>({...x})),dm=1,rf=1;
    for(const e of g.en){
      for(const [add,i,sub] of e.sa||[]){const x={...sub,src:e.n};if(add)S.push(x);else if(i<S.length)S[i]=x;else S.push(x)}
      dm*=e.dm||1;rf*=e.rf||1;
    }
    return S.map(x=>({...x,lo:x.lo*dm,hi:x.hi*dm,rof:x.rof*rf}));
  }
  const volley=(x,dex,bz)=>{
    const r=freq(dex)*x.rof*bz;
    if(x.bc){const d=Math.max(x.bm,x.bd-(x.bd-x.bm)*Math.min(1,Math.max(0,dex)/75))/bz;return Math.min(r,x.bc/Math.max(d,x.bc/r))}
    return r;
  };
  const uptime=(rate,pr,cd,du)=>{const r=rate*pr;if(r<=0)return 0;return cd?Math.min(1,du/(cd+1/r)):Math.min(1,r*du)};
  function calc(s,DEF){
    const G=gearList(s),W=G[0],A=G[1],st=stats(s),o={...st.out},bf=s.buff||{},notes=[];
    const bz=bf.berserk?1.25:1,eff=(s.eff==null?100:s.eff)/100;
    const S=W?subattacks(W):[];
    const all=[],worn=i=>s.gear.includes(i)&&i>=0,ok=f=>(!f.wa||f.wa.every(worn))&&(!f.wo||f.wo.some(worn))&&!(f.wn&&f.wn.every(worn)); // gear conditions
    for(const g of G)if(g){for(const f of g.it.f||[])if(ok(f))all.push({f,g,n:g.it.n});for(const e of g.en)for(const f of e.f||[])if(ok(f))all.push({f,g,n:e.n})}
    // mana and casting
    const mc=A?A.en.reduce((m,e)=>m*(e.mc||1),1):1,cost=A?A.it.mp*mc:0,cd=A?A.it.cd||0.5:0;
    const regen=o=>0.5+0.12*o.wis+st.extra.mpr*o.mp+st.extra.mfr+(bf.pet==null?45:+bf.pet);
    const casts=o=>!A?0:(bf.mana||cost<=0?1/cd:Math.min(1/cd,Math.max(0,regen(o))/cost));
    // average stat procs
    const rate0=S.length?[...new Set(S.map(x=>volley(x,o.dex,bz).toFixed(3)))].reduce((a,b)=>a+ +b,0):0;
    const best={},boosts=[];
    for(const {f,g,n} of all)if(f.t==='stat'){
      const r=f.w==='shoot'?rate0:f.w==='cast'?casts(o):f.w==='hurt'?(s.hits?1:0):f.w==='hit'?rate0*eff:0;
      const u=uptime(r,f.pr||1,f.cd||0,f.du);if(!u||f.req)continue;
      const v=f.a*u,key=f.st+(v<0?'-':'+')+(f.pr?'proc':n);
      if(!best[key]||Math.abs(v)>Math.abs(best[key].v))best[key]={v,st:f.st,n,u};
    }
    for(const k in best){o[best[k].st]+=best[k].v;boosts.push(best[k])}
    const mul=all.find(x=>x.f.t==='mul');
    if(mul&&casts(o)){const v=o.att*mul.f.a/100*Math.min(1,casts(o)*mul.f.du);o.att+=v;boosts.push({v,st:'att',n:mul.n})}
    const am=(0.5+Math.max(0,o.att)/50)*(bf.damaging?1.25:1);
    let def=DEF;if(bf.broken)def=0;if(bf.exposed)def-=20;
    let mult=(bf.curse?1.25:1)*(1+(+bf.vuln||0)/100);
    const hit=(d,ap)=>Math.max(d*0.1,d-(ap&&def>0?0:def));
    const sm=A?(A.it.e.sm||1)*A.en.reduce((m,e)=>m*(e.e.sm||1),1):1;
    const scale=(f,own)=>Math.max(0,o[f.s]-f.m)*(own?sm:1);
    const src=[];const rows=[];
    // lethal strike
    const L=all.find(x=>x.f.t==='ls');let lsUp=0,lsF=0,lsP=0;
    if(L){const x=scale(L.f,true);lsF=L.f.a+L.f.sd*x;lsP=Math.min(1,L.f.pc+L.f.sp*x);lsUp=s.ls!=null?s.ls/100:Math.min(1,L.f.du/Math.max(cd,L.f.du))}
    let events=0;const seen={};
    for(const x of S){
      const v=volley(x,o.dex,bz),d=(x.lo+x.hi)/2*am;
      const n0=hit(d,x.ap),n1=L?Math.max((d+lsF)*0.1,d+lsF-(x.ap?0:def*(1-lsP))):n0;
      const dps=v*x.n*(n0*(1-lsUp)+n1*lsUp)*eff*mult+(x.bl?v*x.n*x.bl*eff:0); // bleeding stacks per projectile and ignores defense
      rows.push({bl:x.bl,n:x.src||W.it.n,shots:x.n,pat:x.pat,ap:x.ap,dmg:n0,v,dps,rng:x.rng});
      const k=v.toFixed(3);if(!seen[k]){seen[k]=1;events+=v}
    }
    const weapon=rows.reduce((a,b)=>a+b.dps,0);
    const cr=casts(o),stacks=cr?Math.min(100,rows.reduce((a,b)=>a+b.v*b.shots,0)*eff/cr):0;let ability=0,procs=0;const un=new Set();let boost=1;
    for(const {f,g,n} of all){
      if(f.t==='x'){if(f.w!=='hurt'&&f.w!=='switch')un.add(n);continue}
      if(!['proj','area','dot'].includes(f.t))continue;
      const own=g.k===1,x=scale(f,own),hold=f.req==='Stasis Immune'&&A&&A.it.hold;
      if(f.hx&&(stacks<f.hx[0]||stacks>f.hx[1]))continue;
      const per=f.a+f.sd*x+(f.hs?stacks*(f.hs+f.hk*x):0),shots=f.n+Math.floor((f.sn||0)*x+1e-6);
      const one=f.t==='dot'?per:hit(per,f.ap),cast=one*shots*mult*(f.t==='proj'?eff:1);
      let r=0;
      if(f.w==='cast')r=f.cd?1/(f.cd+(cr?1/cr:1e9)*0.5):cr;
      else if(f.w==='shoot'){r=events;if(f.cd&&r)r=r/Math.max(1,Math.ceil(f.cd*r-1e-6))}
      else if(f.w==='hit'){r=events*eff;}
      else continue;
      if(f.w==='cast'&&f.cd)r=Math.min(cr,1/f.cd);
      r*=f.pr||1;if(f.w==='hit'&&f.cd)r=Math.min(r,1/f.cd);
      if(hold)r*=bf.mana?1:Math.min(1,(regen(o)-(bf.pet==null?45:+bf.pet))/A.it.hold);
      else if(f.req){if(f.req==='LethalStrike'&&L){const dd=Math.max(lsF*0.1,lsF-def*(1-lsP));const v=r*lsUp*f.n*dd*eff*mult;ability+=v;src.push({n:n+' (Lethal Strike shots)',per:lsF*f.n,r:r*lsUp,dps:v,a:1})}continue}
      const v=cast*r;
      if(f.bo){const b=(f.bo-1+f.sb*x);boost=Math.max(boost,1+b*Math.min(1,r*f.du))}
      if(!v)continue;
      const isA=own&&(f.w==='cast'||hold);if(isA)ability+=v;else procs+=v;
      src.push({n,per:cast,r,dps:v,a:isA?1:0,shots,note:f.note});
    }
    if(W&&W.it.n==='Vigor'){const r=S.reduce((a,x)=>a+volley(x,o.dex,bz),0)*0.05,v=1500*r*mult;procs+=v;un.delete('Vigor');src.push({n:'Vigor festival spirits',per:1500,r,dps:v,a:0})}
    let w2=weapon;
    if(boost>1){w2*=boost;ability*=boost;procs*=boost;rows.forEach(r=>r.dps*=boost);src.forEach(r=>r.dps*=boost)}
    const extra=+s.xtra||0;if(extra)src.push({n:'Extra DPS you entered',per:extra,r:1,dps:extra,a:0});
    procs+=extra;
    const merged=[];for(const x of src){const m=merged.find(y=>y.n===x.n&&y.a===x.a);if(m){m.dps+=x.dps;m.per+=x.per;if(Math.abs(m.r-x.r)>1e-9)m.r=Math.max(m.r,x.r)}else merged.push({...x})}
    return {weapon:w2,ability,procs,total:w2+ability+procs,rows,src:merged.sort((a,b)=>b.dps-a.dps),stats:o,panel:st,boosts,boost,
      aps:freq(o.dex)*bz,am,casts:cr,cost,cd,regen:regen(o),un:[...un],forms:A&&A.it.fm||[],lsUp,hasLS:!!L,hits:rows.reduce((a,b)=>a+b.v*b.shots,0)};
  }
  function fits(e,it){return e.c.every(l=>l==='EQUIPMENT'||it.l.includes(l))&&!e.ic.some(l=>it.l.includes(l))}
  function clash(a,b){return a.n===b.n||a.ix.some(l=>l&&b.L.includes(l))||b.ix.some(l=>l&&a.L.includes(l))}
  function fromBuild(b,pick){
    const gear=pick||b.main.map(m=>m[0]);
    const en=gear.map(g=>{const r=b.en.find(x=>x[0]===g);return r?r[1].map(x=>x[1]).filter(x=>x>=0):[]});
    const names=b.swap.map(i=>D.items[i].n);
    const s={name:b.n,cls:b.c,gear:[...gear],en,ex:{},buff:{},eff:100,hits:false};
    if(b.c==='Rogue')s.ls=names.includes('Cloak of the Planewalker')?80:44;
    return s;
  }
  return {stats,calc,fits,clash,fromBuild,cls,freq};
}
/* Shatters tower room: 3x3, a shot flips the tower and its up/down/left/right neighbours, goal is all green (511).
   Boards and shot lists are 9-bit numbers, bit 0 = top left. Every board has exactly one shot list. */
const FLIP=[...Array(9).keys()].map(i=>[...Array(9).keys()].reduce((m,j)=>{const a=Math.abs(i%3-j%3)+Math.abs((i/3|0)-(j/3|0));return a<2?m|1<<j:m},0));
const shootAll=(b,s)=>FLIP.reduce((x,f,i)=>s>>i&1?x^f:x,b);
const SOLVE=[];for(let s=0;s<512;s++)SOLVE[shootAll(511,s)]=s;
if(typeof module!=='undefined')module.exports={makeEngine,STATS,FLIP,SOLVE,shootAll};
