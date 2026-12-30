{
const COL=['#3987e5','#d95926','#199e70','#c98500','#d55181','#9085e9'];
const SLOT=['Weapon','Ability','Armor','Ring'];
const SN={hp:'HP',mp:'MP',att:'ATT',def:'DEF',spd:'SPD',dex:'DEX',vit:'VIT',wis:'WIS'};
const $=s=>document.querySelector(s),main=$('#main');
const h=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=n=>Math.round(n).toLocaleString('en-US');
let D,E,S={tab:'guide',cls:'Rogue',sel:0,sets:[],pick:{},env:{pet:45,vuln:0}};
const say=t=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>e.classList.remove('on'),1800)};
function save(){try{localStorage.setItem('rotmg-build-lab',JSON.stringify(S))}catch(e){}}
function sp(i,px=32){const x=(i%D.cols)*px,y=Math.floor(i/D.cols)*px;return `<i class="sp" aria-hidden="true" style="--s:${px}px;background-image:var(--sheet);background-size:${D.cols*px}px ${D.rows*px}px;background-position:-${x}px -${y}px"></i>`}
const withEnv=s=>({...s,buff:{...S.env}});
const run=(s,def=0)=>E.calc(withEnv(s),def);
const item=i=>D.items[i];

/* ---------- guide ---------- */
const bid=b=>D.builds.indexOf(b);
function picked(b){const p=S.pick[bid(b)]||[];return b.main.map((m,k)=>m.includes(p[k])?p[k]:m[0])}
function enchList(rows,it){return `<ul class="en">${rows.map(([raw,id])=>{const e=D.ench[id],a=raw.startsWith('[')||(e&&e.L.includes('AWAKENED'));
  return `<li${e?` data-tip="e${id}" data-it="${it}"`:''}>${e?sp(e.x,24):''}<span class="${a?'awk':''}">${h(raw.replace(/[\[\]]/g,''))}<small>${h(e?(e.n.toLowerCase()!==raw.toLowerCase().replace(/[\[\]]/g,'')?e.n+'. ':'')+e.d:'')}</small></span></li>`}).join('')}</ul>`}
function guide(){
  const bs=D.builds.filter(b=>b.c===S.cls);
  main.innerHTML=`<h1>Meta builds by class</h1>
  <p class="muted">Items and enchantments from Smite’s Meta Builds Guide in Shiny Hunters. Hover an item for its drops and recipe, or an enchantment for the cards, engravings and artifacts that help you roll it (press and hold on a phone). Click one to swap it in and see the DPS change.</p>
  <div class="classes">${D.classes.map(c=>`<button data-cls="${c.n}" aria-pressed="${c.n===S.cls}">${sp(c.x,40)}${c.n}<small>${(n=>n+(n===1?' build':' builds'))(D.builds.filter(b=>b.c===c.n).length)}</small></button>`).join('')}</div>
  ${bs.map(buildCard).join('')}`;
}
function buildCard(b){
  const id=bid(b),g=picked(b),r=E.calc({...E.fromBuild(b,g),buff:{pet:45}},0),st=r.panel.out;
  const en=i=>{const x=b.en.find(z=>z[0]===i);return x?enchList(x[1],i):'<p class="small muted">The guide lists no enchantments for this item.</p>'};
  return `<article class="build" id="b${id}"><div class="bhead"><div><h2>${h(b.n)}</h2>${b.note.map(n=>`<p class="muted small">${h(n)}</p>`).join('')}</div>
  <div class="dps"><div><b>${N(r.total)}</b><span class="small muted">DPS at 0 DEF, all shots hitting</span></div><button class="primary" data-add="${id}">Add to calculator</button></div></div>
  <div class="slots">${b.main.map((m,k)=>`<div><h4>${SLOT[k]}</h4><div class="opts">${m.map(i=>`<button class="opt" data-tip="i${i}" data-pick="${id},${k},${i}" aria-pressed="${i===g[k]}">${sp(item(i).x)}${h(item(i).n)}<small>${item(i).g}</small></button>`).join('')}</div>${en(g[k])}</div>`).join('')}</div>
  <div class="meta"><p class="small"><span class="muted">Stats without exalts:</span> ${STATS.map(s=>`${Math.round(st[s])} ${SN[s]}`).join(' · ')}</p>
  ${b.avoid.map(a=>`<p class="small">${h(a)}</p>`).join('')}
  ${b.swap.length?`<details><summary>Swapouts (${b.swap.length})</summary><div class="swaps">${b.swap.map(i=>{const x=b.en.find(z=>z[0]===i);return `<div><strong data-tip="i${i}">${sp(item(i).x)}${h(item(i).n)}</strong><ul>${x?x[1].map(([raw])=>`<li class="${raw.startsWith('[')?'awk':''}">${h(raw.replace(/[\[\]]/g,''))}</li>`).join(''):'<li>No enchantments listed</li>'}</ul></div>`}).join('')}</div></details>`:''}
  ${b.use.length?`<details><summary>Tips from the guide</summary>${b.use.map(u=>`<p class="small muted" style="margin:0 0 8px;max-width:80ch">${h(u)}</p>`).join('')}</details>`:''}</div></article>`;
}

/* ---------- calculator ---------- */
const nextCol=()=>COL.findIndex((_,i)=>!S.sets.some(s=>s.col===i));
function addSet(s){if(S.sets.length>=6){say('Six builds is the limit. Remove one first.');return false}S.sets.push({...s,col:nextCol()});S.sel=S.sets.length-1;return true}
/* counterfactuals: a bare default loadout, a baseline to compare against, and each item taken away */
const starter=c=>{const sl=E.cls(c).slots[0];let b=-1;D.items.forEach((it,i)=>{if(it.s===sl&&/^T\d/.test(it.g)&&(b<0||+it.g.slice(1)>+item(b).g.slice(1)))b=i});return b};
const bare=c=>({name:'Default '+c,cls:c,gear:[starter(c),-1,-1,-1],en:[[],[],[],[]],ex:{},buff:{},eff:100,hits:false});
const ref=()=>S.sets.find(s=>s.col===S.ref);
const without=(s,k,whole)=>({...s,gear:whole?s.gear.map((g,q)=>q===k?-1:g):s.gear,en:s.en.map((a,q)=>k==null||q===k?[]:a)});
function diff(v,b){if(!(b>0))return '';const p=Math.round((v/b-1)*100);return `<small class="${p>0?'up':p<0?'down':'muted'}">${p>0?'+':p<0?'−':''}${N(Math.abs(p))}%</small>`}
function total(s){const b=ref(),v=run(s).total;return N(v)+(b&&b!==s?diff(v,run(b).total):b?'<small class="muted">baseline</small>':'')}
function calcView(){
  main.innerHTML=`<h1>DPS calculator</h1><p class="muted">Compare up to six builds. Every change recalculates straight away.</p>
  <div class="env panel" id="env"></div>
  <div class="calc"><section aria-label="Builds"><div class="acts" style="margin-bottom:12px"><select id="newCls" aria-label="Class for new build">${D.classes.map(c=>`<option>${c.n}</option>`).join('')}</select><button class="primary" id="addNew">Add guide build</button><button id="addBare">Add default</button><p class="small muted" style="flex-basis:100%">Default is the class with only a T14 weapon: no other items, enchantments or exalts. Click its slots to change it.</p></div><div id="cards"></div></section>
  <section class="right" aria-label="Results"><div class="panel"><h2>DPS by enemy defense</h2><label class="small cmp">Compare against <select id="ref"></select></label><div class="legend" id="legend"></div><div class="cwrap"><svg id="chart" role="img" aria-label="Line chart of DPS against enemy defense. The table below has the same numbers."></svg><div id="tip" hidden></div></div><div class="scroll" id="table"></div></div><div class="panel" id="break"></div></section></div>`;
  $('#newCls').value=S.cls;env();cards();results();
}
const BUF=[['damaging','Damaging'],['berserk','Berserk'],['curse','Curse'],['exposed','Exposed'],['broken','Armor broken'],['mana','Infinite mana']];
function env(){
  $('#env').innerHTML=`<h3>Buffs and enemy, for all builds</h3><div class="chips">${BUF.map(([k,n])=>`<button class="chip" id="bf-${k}" data-buf="${k}" aria-pressed="${!!S.env[k]}">${n}</button>`).join('')}</div>
  <label>Vulnerable <select id="vuln">${[0,5,10,15].map(v=>`<option value="${v}" ${+S.env.vuln===v?'selected':''}>${v?v+'%':'None'}</option>`).join('')}</select></label>
  <label>Pet MP per second <input type="number" id="pet" min="0" max="200" value="${+S.env.pet}"></label>`;
}
function cards(){
  $('#cards').innerHTML=S.sets.map((s,i)=>{
    const r=run(s),on=i===S.sel,c=E.cls(s.cls);
    const head=`<button class="chead" data-sel="${i}" aria-expanded="${on}"><i class="dot" style="background:${COL[s.col]}"></i>${sp(c.x)}<span><b>${h(s.name)}</b><small class="muted">${s.cls}</small></span><em>${total(s)}</em></button>`;
    if(!on)return `<div class="card">${head}</div>`;
    const gives=[];s.gear.forEach(g=>{const v=g>=0&&item(g)?.gv;for(const k in v||{})gives.push(`${k} (${v[k]}s, ${item(g).n})`)});
    return `<div class="card on">${head}<div class="cbody">
      <div class="acts"><input id="nm" value="${h(s.name)}" maxlength="60" aria-label="Build name"><button data-dup="${i}">Duplicate</button><button data-plain="${i}">Copy without enchantments</button><button data-del="${i}">Remove</button></div>
      ${s.gear.map((g,k)=>{const it=item(g);return `<div class="gear"><button data-item="${k}"${it?` data-tip="i${g}"`:''}>${it?sp(it.x)+h(it.n)+`<small>${it.g}</small>`:'Choose '+SLOT[k].toLowerCase()}</button>
        ${it?`<div class="ens">${s.en[k].map((e,j)=>`<button data-en="${k},${j}" data-tip="e${e}" data-it="${g}">${sp(D.ench[e].x,16)}${h(D.ench[e].n)}</button>`).join('')}${s.en[k].length<4?`<button class="add" data-en="${k},${s.en[k].length}">Add enchantment</button>`:''}</div>`:''}</div>`}).join('')}
      <div><div class="acts" style="align-items:center;margin-bottom:8px"><h4 style="flex:1">Stats and exaltations</h4><button data-ex="5">Max exalts</button><button data-ex="0">Clear</button></div>
      <div class="stats">${STATS.map(k=>`<div>${SN[k]}<b>${Math.round(r.panel.out[k])}</b><span class="step"><button data-st="${k},-1" aria-label="Lower ${SN[k]} exalt">−</button><span>${s.ex[k]||0}/5</span><button data-st="${k},1" aria-label="Raise ${SN[k]} exalt">+</button></span></div>`).join('')}</div></div>
      <label class="small">Shots that hit: <b id="effv">${s.eff}%</b><input type="range" id="eff" min="5" max="100" step="5" value="${s.eff}"></label>
      ${r.hasLS?`<label class="small">Lethal Strike uptime: <b id="lsv">${s.ls==null?Math.round(r.lsUp*100):s.ls}%</b><input type="range" id="ls" min="0" max="100" step="5" value="${s.ls==null?Math.round(r.lsUp*100):s.ls}"></label>`:''}
      <label class="small" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">Extra DPS (summons and anything not counted) <input type="number" id="xtra" min="0" max="999999" value="${+s.xtra||0}"></label>
      <button class="chip" id="hits" aria-pressed="${!!s.hits}" style="justify-self:start">Count OnHit procs (I’m taking damage)</button>
      ${gives.length?`<p class="small muted">This gear can apply: ${h(gives.join(', '))}. Turn on the matching buff above to count it.</p>`:''}
    </div></div>`}).join('')||'<div class="panel"><p>No builds yet. Add one here, or open Meta builds and add a guide build.</p></div>';
  $('#calcCount').textContent=S.sets.length||'';
}
function nice(m){const p=10**Math.floor(Math.log10(m||1));return [1,2,2.5,5,10].map(x=>x*p).find(x=>x>=m/4)||p}
let CH=null;
function results(){
  const svg=$('#chart');if(!svg)return;
  const B0=ref();$('#ref').innerHTML='<option value="-1">Nothing</option>'+S.sets.map(s=>`<option value="${s.col}"${s===B0?' selected':''}>${h(s.name)}</option>`).join('');
  $('#legend').innerHTML=S.sets.map(s=>`<span><i class="dot" style="background:${COL[s.col]}"></i>${h(s.name)}</span>`).join('');
  const W=Math.max(300,svg.clientWidth||600),H=300,L=54,R=14,T=12,B=40,xs=[];for(let d=0;d<=100;d+=5)xs.push(d);
  const ser=S.sets.map(s=>({s,y:xs.map(d=>run(s,d).total)})),mx=Math.max(1,...ser.flatMap(a=>a.y)),st=nice(mx),top=Math.ceil(mx/st)*st;
  const X=d=>L+(W-L-R)*d/100,Y=v=>T+(H-T-B)*(1-v/top);
  let o='';for(let v=0;v<=top+1;v+=st)o+=`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#2c2122"/><text x="${L-8}" y="${Y(v)+4}" text-anchor="end">${v>=1000?+(v/1000).toFixed(1)+'k':v}</text>`;
  for(let d=0;d<=100;d+=20)o+=`<text x="${X(d)}" y="${H-20}" text-anchor="middle">${d}</text>`;
  o+=`<text x="${(L+W-R)/2}" y="${H-3}" text-anchor="middle">Enemy defense</text>`;
  o+=ser.map(a=>`<polyline fill="none" stroke="${COL[a.s.col]}" stroke-width="2"${a.s===B0?' stroke-dasharray="7 5"':''} stroke-linejoin="round" points="${a.y.map((v,i)=>X(xs[i])+','+Y(v)).join(' ')}"/>`).join('')+'<g id="cross"></g>';
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('height',H);svg.innerHTML=o;CH={ser,xs,X,Y,W,L,R,T,H,B};
  const cols=[0,25,50,75,100],by=B0&&ser.find(a=>a.s===B0).y;
  $('#table').innerHTML=`<table><thead><tr><th>DPS at defense</th>${cols.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${ser.map(a=>`<tr><td><i class="dot" style="background:${COL[a.s.col]}"></i>${h(a.s.name)}${a.s===B0?' <small class="muted">baseline</small>':''}</td>${cols.map(c=>`<td>${N(a.y[c/5])}${by&&a.s!==B0?diff(a.y[c/5],by[c/5]):''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  brk();
}
function brk(){
  const s=S.sets[S.sel],el=$('#break');if(!s){el.hidden=true;return}el.hidden=false;const r=run(s),p=x=>r.total?Math.round(x/r.total*100)+'%':'0%';
  const rows=[...r.rows.map(x=>[`${x.n}: ${x.pat?x.pat.join('/')+' shots in turn':x.shots+(x.shots===1?' shot':' shots')}${x.ap?', armor piercing':''}${x.bl?', bleeding':''}`,N(x.dmg),x.v.toFixed(2),x.dps]),...r.src.map(x=>[x.n+(x.a?' (ability)':' (proc)'),N(x.per),x.r.toFixed(2),x.dps])];
  el.innerHTML=`<h2>Where ${h(s.name)}’s damage comes from</h2><p class="small muted">At 0 defense: weapon ${p(r.weapon)}, ability ${p(r.ability)}, procs ${p(r.procs)}. ${r.aps.toFixed(2)} attacks per second before the weapon’s fire rate. ${r.cost?`Ability ${r.casts.toFixed(2)} casts per second at ${Math.round(r.cost)} MP.`:''}</p>
  <div class="scroll"><table><thead><tr><th>Source</th><th>Damage each</th><th>Per second</th><th>DPS</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${h(x[0])}</td><td>${x[1]}</td><td>${x[2]}</td><td>${N(x[3])}</td></tr>`).join('')}</tbody></table></div>
  ${whatIf(s,r.total)}
  ${r.boosts.length?`<p class="small muted" style="margin-top:10px">Average stat procs included: ${r.boosts.filter(b=>['att','dex','wis','vit','def','spd'].includes(b.st)&&Math.abs(b.v)>=.1).map(b=>`${b.v>0?'+':'−'}${Math.abs(b.v).toFixed(1)} ${SN[b.st]} (${h(b.n)})`).join(', ')}</p>`:''}
  ${r.boost>1?`<p class="small muted">Poison damage boost: +${Math.round((r.boost-1)*100)}% on everything.</p>`:''}
  ${r.un.length?`<p class="small" style="margin-top:8px"><b>Not counted:</b> summons or special effects from ${h(r.un.join(', '))}. The game files don’t say how often they hit, so real DPS is higher.</p>`:''}
  ${r.forms.length?`<p class="small" style="margin-top:8px">Only the ability’s normal mode is counted, not ${h(r.forms.join(', '))}.</p>`:''}`;
}
function whatIf(s,full){
  const cell=v=>{const d=v-full;return `<td>${N(v)}<small class="${d<=-.5?'down':d>=.5?'up':'muted'}">${d<=-.5?'−':d>=.5?'+':''}${N(Math.abs(d))}</small></td>`},dash='<td class="muted">–</td>';
  const on=s.gear.map((g,k)=>({it:item(g),g,k})).filter(x=>x.it);if(!on.length)return '';
  return `<h3 style="margin-top:18px">What if you didn’t have it?</h3><p class="small muted">DPS at 0 defense after taking away one thing and keeping the rest.</p>
  <div class="scroll"><table class="wi"><thead><tr><th>Take away</th><th>Its enchantments</th><th>The whole item</th></tr></thead><tbody>${on.map(x=>`<tr><td data-tip="i${x.g}"><span>${sp(x.it.x,24)}${h(x.it.n)}</span></td>${s.en[x.k].length?cell(run(without(s,x.k)).total):dash}${cell(run(without(s,x.k,1)).total)}</tr>`).join('')}${s.en.some(e=>e.length)?`<tr><td>Every enchantment</td>${cell(run(without(s)).total)}${dash}</tr>`:''}</tbody></table></div>`;
}
function refresh(){cards();results();save()}

/* ---------- pickers ---------- */
let P=null;
function openPick(kind,k,j){P={kind,k,j};$('#pickSearch').value='';const s=S.sets[S.sel];
  $('#pickTitle').textContent=kind==='item'?`Choose ${SLOT[k].toLowerCase()}`:`Enchantment for ${item(s.gear[k]).n}`;
  const base=run(s).total,out=[];
  if(kind==='item'){const sl=E.cls(s.cls).slots[k];if(item(s.gear[k]))out.push({i:-1,n:'Leave this slot empty',x:0,d:'',v:run(without(s,k,1)).total-base,top:1});D.items.forEach((it,i)=>{if(it.s!==sl)return;const t={...s,gear:s.gear.slice(),en:s.en.map(a=>a.slice())};t.gear[k]=i;t.en[k]=t.en[k].filter(e=>E.fits(D.ench[e],it));out.push({i,n:it.n,x:it.x,d:[it.g,...Object.entries(it.e.i||{}).map(([a,v])=>(v>0?'+':'')+v+' '+SN[a])].join(', '),v:run(t).total-base})})}
  else{const it=item(s.gear[k]),others=s.en[k].filter((_,q)=>q!==j).map(e=>D.ench[e]);
    if(j<s.en[k].length)out.push({i:-1,n:'Remove this enchantment',x:0,d:'',v:run({...s,en:s.en.map((a,q)=>q===k?a.filter((_,z)=>z!==j):a)}).total-base,top:1});
    D.ench.forEach((e,i)=>{if(!E.fits(e,it)||others.some(o=>E.clash(o,e)))return;const en=s.en.map(a=>a.slice());en[k][j]=i;out.push({i,n:e.n,x:e.x,d:e.d,v:run({...s,en}).total-base})})}
  P.list=out.sort((a,b)=>(b.top||0)-(a.top||0)||b.v-a.v||a.n.localeCompare(b.n));
  $('#pickNote').textContent='Sorted by DPS change at 0 defense.';drawPick();const d=$('#picker');if(!d.open)d.showModal();$('#pickList').scrollTop=0}
function drawPick(){const q=$('#pickSearch').value.trim().toLowerCase(),l=P.list.filter(x=>!q||(x.n+' '+x.d).toLowerCase().includes(q));
  $('#pickList').innerHTML=l.map(x=>`<button class="pick" data-choose="${x.i}"${x.i<0?'':P.kind==='item'?` data-tip="i${x.i}"`:x.i>=0?` data-tip="e${x.i}" data-it="${S.sets[S.sel].gear[P.k]}"`:''}>${x.i<0?'<i class="sp"></i>':sp(x.x)}<span>${h(x.n)}<small>${h(x.d)}</small></span><em class="${x.v>=.5?'up':x.v<=-.5?'down':'muted'}">${x.v>=.5?'+':x.v<=-.5?'−':''}${N(Math.abs(x.v))}</em></button>`).join('')||'<p class="muted">Nothing matches that search.</p>'}
function choose(i){const s=S.sets[S.sel];if(P.kind==='item'){s.gear[P.k]=i;s.en[P.k]=i<0?[]:s.en[P.k].filter(e=>E.fits(D.ench[e],item(i)))}else if(i<0)s.en[P.k].splice(P.j,1);else s.en[P.k][P.j]=i;$('#picker').close();refresh()}

/* ---------- downloads ---------- */
function downloads(){
  const base=window.BUILD_DATA?'https://masonhan2024.github.io/rotmg-build-lab/':'';
  const icon=$('#tab-downloads svg').outerHTML;
  const sprite=name=>sp(D.classes.find(c=>c.n===name).x,64);
  main.innerHTML=`<h1>Downloads</h1>
    <p class="muted dl-intro">The source code and the build lab work offline without a game account.</p>
    <div class="dl-grid">
      <article class="panel dl-card" aria-labelledby="source-title">
        <header>${sprite('Rogue')}<div><h2 id="source-title">GigaDodger</h2>
          <p class="small muted">v1.5.0 · Offline source code</p></div></header>
        <p>Compare eight dodge presets on the same projectile crossing, or run the party and portal simulations.</p>
        <p class="muted small">The source ZIP includes C++ and JavaScript source, tests and build instructions. The portable ZIP is the ready-to-run Windows package: extract it and run <strong>Start GigaDodger.cmd</strong>. No game client is included.</p>
        <div class="dl-actions">
          <a class="dl-button primary" href="${base}downloads/GigaDodger-1.5.0-source.zip" download>${icon}Download source ZIP</a>
          <a class="dl-button" href="https://github.com/MasonHan2024/rotmg-build-lab/releases/download/gigadodger-1.5.0-portable/GigaDodger-1.5.0-portable.zip">${icon}Download portable ZIP (Windows, 142 MB)</a>
          <a href="https://github.com/MasonHan2024/gigadodger-public/tree/fb6bddae288db97271b02a44ff6d60f0a278d157" target="_blank" rel="noopener">View on GitHub</a>
        </div>
      </article>
      <article class="panel dl-card" aria-labelledby="offline-title">
        <header>${sprite('Wizard')}<div><h2 id="offline-title">RotMG build lab</h2>
          <p class="small muted">Offline HTML · Data from ${h(D.ver)}</p></div></header>
        <p>Keep the ${D.builds.length} builds, DPS calculator, drop tables and puzzle solver in one file.</p>
        <p class="muted small">Extract the ZIP and open <strong>RotMG build lab.html</strong> in your browser. Your saved builds stay in the browser where you created them.</p>
        <div class="dl-actions">
          <a class="dl-button" href="${base}downloads/RotMG-build-lab.zip" download>${icon}Download Build Lab ZIP</a>
        </div>
      </article>
    </div>`;
}

/* ---------- about ---------- */
function about(){main.innerHTML=`<div class="prose"><h1>How it works</h1>
<p>Builds come from the <b>Meta Builds Guide by Smite</b> in Shiny Hunters, read on 26 December 2026. Item, enchantment and set numbers come from the installed game client, not a wiki. This page uses game files dated <b>${h(D.ver)}</b>: ${N(D.items.length)} items, ${D.ench.length} enchantments and ${D.sets.length} set bonuses.</p>
<h2>Where items come from</h2><p>Hover a UT or ST item to see where it drops and how to craft it. Every picture links to its RealmEye page. Recipes and pictures come from the game files. Enemies, dungeons and realm biomes come from the <a href="https://rotmg-builds.com/pages/tracker.html" target="_blank" rel="noopener">rotmg-builds.com tracker</a> (updated 9 November 2026). Items it doesn’t list use the game’s own dungeon label, then <a href="https://umienjoyers.com" target="_blank" rel="noopener">Umi Enjoyers</a>’ item list; those show the dungeon’s final boss, which may not be the exact enemy. “Realm” means it drops outside a dungeon.</p>
<h2>Glossary</h2><p>Enemy HP, defense, attacks and immunities, and dungeon difficulty, come from the game files. HP is the base value, before any scaling for the number of players. Many bosses exist in several versions; the entry shows the normal one and lists the rest. Where an enemy lives comes from the tracker, its realm terrain, or its art; “going by its art” marks the last kind. Skins, dyes, cloths, emotes, titles, blueprints and item stacks are left out, and so are test and retired enemies.</p>
<h2>Scaling</h2><p>Every number comes from the game files, and the layout follows an infographic Greeneerie shared in Shiny Hunters’ Season 30 thread. A few bonuses too small to notice are left out: under 1% of the base value per 100 points. A scepter’s bolt scales with WIS, while the shock it leaves scales with the scepter’s own stat. The files store that shock and poison per 10 points, so they’re divided here.</p>
<h2>Realm</h2><p>Biomes and enemy ranks come from the game files. Drops and dungeon portals come from the same drop data as the item pages, and a few extra portal sources were read off the realm hunting infographics Australian posts in Shiny Hunters. No drop chances are shown, because the game files don’t contain them.</p>
<h2>Shatters puzzle</h2><p>The solver tries every combination of shots, and each of the 512 possible boards has exactly one answer. The flip rules come from <a href="https://die.github.io/shatters-puzzle" target="_blank" rel="noopener">die’s Shatters puzzle page</a>; the tower pictures come from the game files.</p>
<h2>Enchantment odds</h2><p>Each enchantment has a base weight in the game files, and every tarot card, engraving and artifact multiplies some of them. The percentages divide an enchantment’s weight by all the weights that fit that item. They assume the game rolls straight from those weights and that no other enchantment on the item blocks it. The dungeon next to an artifact is the one it belongs to.</p>
<h2>After a game patch</h2><p>These calculations use a snapshot of the game data. Check the date above before comparing against a newer patch. Offline copies keep the data they shipped with.</p>
<p>This is an unofficial fan project. Realm of the Mad God and its game art belong to their respective owners.</p>
<h2>Damage formulas</h2><ul><li>Attacks per second = 1.5 + 6.5 × DEX ÷ 75, times the weapon’s fire rate. Berserk adds 25%.</li><li>Shot damage = average damage × (0.5 + ATT ÷ 50). Damaging adds 25%.</li><li>Defense is subtracted from each shot, down to a minimum of 10%. Armor piercing and Armor broken ignore it. Exposed removes 20.</li><li>Curse adds 25% and Vulnerable adds its own percentage on top.</li><li>Bleeding is counted per projectile and ignores defense.</li><li>Procs use their average uptime from chance, duration and cooldown.</li><li>Casts per second are limited by MP cost, MP regeneration and cooldown.</li></ul>
<h2>Comparing against a default</h2><p>“Add default” makes a class with only its T14 weapon, the first one the game lists. Pick any build under “Compare against” and the others show how much more or less DPS they do. “What if you didn’t have it?” recalculates the selected build with one item or its enchantments taken away. Those losses don’t add up to the total, because items boost each other.</p>
<h2>What to keep in mind</h2><ul><li>DPS assumes every shot hits. Lower “Shots that hit” for spread weapons at range.</li><li>When an ability fires a full ring of shots, only the few that can reach one target count. Hex stacks are estimated from your hit rate.</li><li>Summoned creatures and a few special effects can’t be calculated from the game files. The breakdown names them, and you can type your own number into “Extra DPS”.</li><li>“X or Y” enchantments use the first choice. Tradeoffs pick a downside the guide doesn’t warn about. You can change both in the calculator.</li><li>A short part of the guide (end of Wisdom Samurai, start of Ogmur Knight) couldn’t be read from Discord and was filled from Realmweaver’s copy.</li></ul></div>`}

/* ---------- where it comes from (shown inside the hover panel) ---------- */
const WIKI={"Beekeeper's Flamethrower":"beekeeper's-flamethrower","Berserker's Breastplate":'berserkers-breastplate',"Reaper's Shroud":'reapers-shroud',"Titan's Heart":'titans-heart',"Swarmlord's Sigil":"swarmlord's-sigil","Helm of the Jack-o'-naut":"helm-of-the-jack-o'-naut","Ghost Ship's Bell":'ghost-ships-bell','Traditional Blouse':'traditional-bouse'};
const wiki=n=>{n=n.replace(/ \(shiny\)/i,'');return 'https://www.realmeye.com/wiki/'+encodeURIComponent(WIKI[n]||n.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''))};
const rare=t=>t.g==='UT'||t.g==='ST';
function mob(i,px){const c=D.mobs.cols,r=D.mobs.rows;return `<i class="sp" aria-hidden="true" style="--s:${px}px;background-image:var(--mobs);background-size:${c*px}px ${r*px}px;background-position:-${i%c*px}px -${Math.floor(i/c)*px}px"></i>`}
function chip(name,link,pic,q){const c=`class="ic${pic?'':' t'}" data-nm="${h(name)}" aria-label="${h(name)}${link?', RealmEye page':''}"`,b=(pic||h(name))+(q>1?`<q>×${q}</q>`:'');
  return link?`<a ${c} href="${h(link)}" target="_blank" rel="noopener">${b}</a>`:`<span ${c}>${b}</span>`}
function ico(key,px,extra){const [x,l]=D.mobs.n[key]||[0],n=key.replace('@','');return chip(n+(extra?', '+extra:''),l&&'https://www.realmeye.com/wiki/'+encodeURI(l),x?mob(x,px):'')}
const node=(k,i)=>k==='i'?item(i):D.mats[i];
const itemIco=(t,q,px=32)=>chip(t.n,rare(t)||t.src?wiki(t.n):'',sp(t.x,px),q);
function dropRows(s,px,deep){
  const G=new Map();s.forEach(([w,d,b])=>{const k='@'+(d||'Realm');if(!G.has(k))G.set(k,[]);if(w)G.get(k).push([w,d?'':b])});
  return [...G].map(([k,l])=>{const po=deep&&G.size<4&&D.portals[k.slice(1)];
    return `<div class="row">${ico(k,px)}${l.length?`<div style="--s:${px}px">${l.map(([w,b])=>ico(w,px,b)).join('')}</div>`:''}</div>${po?`<div class="row sub"><h5 style="align-self:center">Portal from</h5><div style="--s:24px">${po.flatMap(([b,who])=>who.filter(w=>w[0]!=='+').map(w=>ico(w,24,b==='The Realm'?'Realm':b))).join('')}</div></div>`:''}`}).join('');
}
function craftRows(c,path){
  const r=c.r||[],txt=[c.bp?'blueprint':'',c.f?N(c.f)+' forgefire':'',...Object.entries(c.m||{}).map(([k,v])=>`${v} ${k} materials`),...(c.d||[]).map(([n,l])=>`dismantle ${n} × ${l}`)].filter(Boolean).join(', ');
  return (r.length?`<div class="row"><div style="--s:32px;border:0;padding:0">${r.map(([k,i,q])=>itemIco(node(k,i),q)).join('')}</div></div>`:'')+`<p style="margin:0">${h(txt)}</p>`+
    r.map(([k,i])=>{const t=node(k,i),key=k+i;if(path.includes(key)||path.length>2||!(t.src||t.c?.r))return '';
      return `<div class="sub" style="display:grid;gap:4px"><h5>${h(t.n)}</h5>${t.src?dropRows(t.src,24):craftRows(t.c,[...path,key])}</div>`}).join('');
}
let UP=null;
function usedIn(i){
  if(!UP){UP={};D.items.forEach((t,q)=>(t.c?.r||[]).forEach(([k,x])=>{if(k==='i'&&x!==q)(UP[x]=UP[x]||new Set()).add(q)}))}
  return [...(UP[i]||[])];
}
const CAP='Hover a picture for its name. Click it for RealmEye.';
function sources(i){
  const t=item(i);if(!rare(t))return '';const u=usedIn(i),o=[];
  if(t.src)o.push(`<div class="src"><h5>Drops from${t.so==='t'||!t.src[0][0]?'':' (final boss shown)'}</h5>${dropRows(t.src,40,1)}</div>`);
  if(t.c)o.push(`<div class="src"><h5>${t.src?'Or craft':'Craft'}</h5>${craftRows(t.c,['i'+i])}</div>`);
  if(u.length)o.push(`<div class="src"><h5>Upgrades into</h5><div class="row"><div style="--s:32px;border:0;padding:0">${u.slice(0,16).map(q=>itemIco(item(q))).join('')}</div></div></div>`);
  return o.length?o.join('')+`<p class="cap">${CAP}</p>`:'<div class="src"><p style="margin:0">No known drop or recipe.</p></div>';
}

/* ---------- what helps you roll an enchantment ---------- */
const hits=(o,x,L)=>o.some(l=>L.includes(l))&&!x.some(l=>L.includes(l));
function weigh(L,w,a){
  if(!(a?a.inc:[[['ROLLABLE'],[]]]).some(r=>hits(r[0],r[1],L)))return 0;
  for(const [o,x,m,add] of a?a.w:[])if(hits(o,x,L))w=w*m+(add||0);
  return w;
}
const TOT={};
const sureOf=a=>a.sure=a.sure||D.ench.filter(e=>e.w&&weigh(e.P||[],e.w,a)/e.w>=1e6);
function odds(it,e,a){
  if(a&&sureOf(a).length&&!(sureOf(a).includes(e)&&E.fits(e,it)))return 0;
  const k=D.items.indexOf(it)+'|'+(a?a.n:'');
  if(TOT[k]==null)TOT[k]=D.weights.reduce((n,[c,ic,L,w])=>n+(E.fits({c,ic},it)?weigh(L,w,a):0),0);
  return TOT[k]?weigh(e.P||[],e.w||0,a)/TOT[k]:0;
}
const pct=p=>p>=.995?'100%':p>=.1?Math.round(p*100)+'%':p>=.01?(p*100).toFixed(1)+'%':p>=.0001?(p*100).toFixed(2)+'%':'under 0.01%';
function helps(e,it){
  if(!it||!E.fits(e,it))return '';
  const base=odds(it,e),l=D.arts.map(a=>[a,odds(it,e,a)]).filter(([,p])=>p>base*1.15&&p>.0001).sort((a,b)=>b[1]-a[1]),
    top=[...l.filter(([a])=>a.k==='a').slice(0,4),...l.filter(([a])=>a.k==='e').slice(0,2)].sort((a,b)=>b[1]-a[1]);
  return `<div class="src"><h5>${base?`Chance per roll on ${h(it.n)}: ${pct(base)}`:`Can’t roll on ${h(it.n)} without help`}</h5>${top.map(([a,p])=>`<div class="art">${chip(a.n,wiki(a.n),sp(a.x,32))}<span>${h(a.n)}<small>${[a.dust[0]?`${a.dust[0]} ${a.dust[1]} dust`:'',a.use===1?'used up':a.use?`${a.use*100}% chance to be used up`:'not used up'].filter(Boolean).join(', ')}</small></span>${a.p?ico('@'+a.p,24):''}<b>${pct(p)}</b></div>`).join('')||'<p style="margin:0">No card, engraving or artifact raises it.</p>'}</div>${top.length?`<p class="cap">${CAP}</p>`:''}`;
}

/* ---------- hover descriptions ---------- */
const WH={cast:'On use',shoot:'On shoot',hit:'On enemy hit',hurt:'When hit',switch:'On swap'};
const plus=o=>Object.entries(o||{}).map(([a,v])=>(v>0?'+':'−')+Math.abs(v)+' '+SN[a]).join(', ');
function fxText(f){
  const n=v=>+(+v).toFixed(2),pre=(WH[f.w]||'On use')+(f.pr?` (${n(f.pr*100)}% chance)`:'')+': ',sc=f.sd?`, +${n(f.sd)} per ${SN[f.s]} over ${f.m}`:'',cd=f.w!=='cast'&&f.cd?`, ${n(f.cd)}s cooldown`:'';
  if(f.t==='proj'&&!f.a)return '';
  if(f.t==='proj')return pre+`${n(f.n)} ${f.n===1?'shot':'shots'} of ${N(f.a)} damage${f.ap?', armor piercing':''}${sc}${f.sn>=.01?`, +1 shot per ${n(1/f.sn)} ${SN[f.s]}`:''}${cd}`;
  if(f.t==='area'&&(f.a||f.hs))return pre+`${f.sk?`shock the target ${f.n===1?'once':n(f.n)+' times'} for `:''}${N(f.a)} damage${f.ap?', armor piercing':''}${f.tg>1?` to up to ${f.tg} targets`:''}${sc}${f.hs?`, +${n(f.hs)} per hex stack`:''}${cd}`;
  if(f.t==='dot')return pre+`${N(f.a)} damage ignoring defense${sc}${f.bo?`, and the target takes ${Math.round((f.bo-1)*100)}% more damage`:''}${cd}`;
  if(f.t==='stat')return pre+`${plus({[f.st]:f.a})} for ${n(f.du)}s${cd}`;
  if(f.t==='ls')return pre+`Lethal Strike for ${n(f.du)}s, +${N(f.a)} damage per shot${sc}`;
  return '';
}
/* "Scepter, ability for Sorcerer" */
function usedBy(t){
  const k=D.classes[0].slots.length,at=[...Array(k).keys()].find(q=>D.classes.some(c=>c.slots[q]===t.s)),l=D.classes.filter(c=>c.slots[at]===t.s).map(c=>c.n);
  return `<p><b>${TYPES[t.s]}</b>${at===3||/armor/.test(TYPES[t.s])?'':', '+SLOT[at].toLowerCase()} for ${l.length===D.classes.length?'every class':h(l.join(', '))}</p>`;
}
function itemTip(i){
  const t=item(i),L=[],e=t.e;
  if(e.i)L.push(plus(e.i));
  for(const [k,a,f] of e.r||[])L.push(`+${a}% of ${SN[f]} as ${SN[k]}`);
  for(const [k,a,f] of e.b||[])L.push(`+${a}% of bonus ${SN[f]} as ${SN[k]}`);
  for(const w of t.w||[])L.push(`${w.pat?w.pat.join('/')+' shots in turn':w.n+(w.n===1?' shot':' shots')}, ${w.lo===w.hi?w.lo:w.lo+'–'+w.hi} damage, ${Math.round(w.rof*100)}% fire rate${w.rng?`, ${+w.rng.toFixed(1)} tiles`:''}${w.ap?', armor piercing':''}${w.bl?', bleeding':''}`);
  if(t.hold)L.push(`Costs ${t.hold} MP per second while held`);else if(t.mp)L.push(`Costs ${t.mp} MP, ${t.cd}s cooldown`);
  const G=new Map();for(const f of t.f||[]){const x=fxText({...f,sd:0,sn:0});if(!x)continue;const nm=a=>a.filter(q=>q!==i&&q>=0).map(q=>item(q).n).join(' + '),w=f.wa&&nm(f.wa)?'with '+nm(f.wa):f.wn&&nm(f.wn)?'without '+nm(f.wn):'';if(!G.has(x))G.set(x,new Set());G.get(x).add(w)}
  G.forEach((c,x)=>{c=[...c];L.push(x+(c.includes('')?'':` (only ${c.length>3?'with certain other items':c.join(', or ')})`))});
  const SC=allSc(t).filter(([r,q])=>q!=null||r[5]!=='worn');
  for(const k in t.gv||{})L.push(`Applies ${k} for ${t.gv[k]}s`);
  for(const x of t.tip||[])if(!L.includes(x))L.push(x);
  if(t.fm)L.push('Other modes: '+t.fm.join(', '));
  const st=D.sets.filter(s=>s.p.includes(i)&&(t.s===9||s.p.length<=4)).slice(0,2);
  return `<header>${sp(t.x)}${rare(t)?`<a href="${h(wiki(t.n))}" target="_blank" rel="noopener">${h(t.n)}</a>`:h(t.n)}<small>${t.g}</small></header>${usedBy(t)}${t.de?`<p class="fl">${h(t.de)}</p>`:''}${L.length?`<ul>${[...new Set(L)].map(x=>`<li>${h(x)}</li>`).join('')}</ul>`:''}${SC.length?`<div class="src"><h5>Scales with ${[...new Set(SC.map(([r])=>SN[r[0]]))].join(', ')}</h5><ul style="margin:0">${SC.map(([r,q])=>`<li>${q!=null?`<span class="awk">${h(D.ench[q].n)}:</span> `:''}${h(scText(r))}</li>`).join('')}</ul></div>`:''}${st.map(s=>`<p><b>${h(s.n)}</b>${[2,3,4].filter(k=>s[k]).map(k=>`<br>${k} pieces: ${h(plus(s[k]))}`).join('')}</p>`).join('')}${sources(i)}`;
}
const tipEl=$('#itip');let tipFor=null,press,tipT;
function hideTip(){clearTimeout(tipT);tipFor=null;if(tipEl.matches(':popover-open'))tipEl.hidePopover()}
function showTip(el){
  if(el===tipFor)return;hideTip();tipFor=el;const box=el.closest('dialog')||document.body;if(tipEl.parentNode!==box)box.append(tipEl);tipEl.scrollTop=0;const k=el.dataset.tip,i=+k.slice(1),x=D.ench[i];
  tipEl.innerHTML=!el.dataset.it?tipOf(k):`<header>${sp(x.x,24)}${h(x.n)}</header><p>${h(x.d)}</p>${helps(x,item(+el.dataset.it))}`;
  tipEl.showPopover();
  const r=el.getBoundingClientRect(),w=tipEl.offsetWidth,t=tipEl.offsetHeight,W=document.documentElement.clientWidth,H=innerHeight;
  let l=r.right+10,y=r.top;
  if(l+w>W-8)l=r.left-w-10;
  if(l<8){l=Math.max(8,Math.min(r.left,W-w-8));y=r.bottom+8;if(y+t>H-8&&r.top-t-8>=8)y=r.top-t-8}
  tipEl.style.left=l+'px';tipEl.style.top=Math.max(8,Math.min(y,H-t-8))+'px';
}
const later=(f,ms)=>{clearTimeout(tipT);tipT=setTimeout(f,ms)},cap=t=>{const c=tipEl.querySelector('.cap');if(c)c.innerHTML=t?`<b>${h(t.dataset.nm)}</b>${t.href?' on RealmEye':''}`:CAP};
document.addEventListener('pointerover',ev=>{if(ev.pointerType==='touch'||!D)return;const e=ev.target;
  if(tipEl.contains(e)){clearTimeout(tipT);cap(e.closest('.ic'));return}
  const el=e.closest?.('[data-tip]');
  if(el===tipFor&&el)clearTimeout(tipT);else if(el)later(()=>el.isConnected&&showTip(el),tipFor?140:0);else if(tipFor)later(hideTip,300);else clearTimeout(tipT)});
document.documentElement.addEventListener('pointerleave',()=>{if(tipFor)later(hideTip,300)});
document.addEventListener('pointerdown',ev=>{if(tipEl.contains(ev.target))return;hideTip();clearTimeout(press);press=undefined;const el=ev.target.closest('[data-tip]');if(ev.pointerType==='touch'&&el)press=setTimeout(()=>{showTip(el);press=0},450)});
['pointerup','pointercancel','pointerleave'].forEach(n=>document.addEventListener(n,()=>{if(press)clearTimeout(press)}));
document.addEventListener('contextmenu',ev=>{if(tipFor&&ev.pointerType==='touch')ev.preventDefault()});
document.addEventListener('focusin',ev=>{if(tipEl.contains(ev.target)){cap(ev.target.closest('.ic'));return}const el=ev.target.closest('[data-tip]');if(el&&el.matches(':focus-visible'))showTip(el);else if(!el)hideTip()});
document.addEventListener('scroll',ev=>{if(ev.target!==tipEl)hideTip()},true);
document.addEventListener('keydown',ev=>{if(ev.key==='Escape')hideTip()});

/* ---------- glossary: items, enemies, dungeons ---------- */
/* entry keys: i gear, m material, o other item, n enemy, d dungeon or biome */
const TYPES={1:'Sword',2:'Dagger',3:'Bow',8:'Wand',17:'Staff',24:'Katana',4:'Tome',5:'Shield',11:'Spell',12:'Seal',13:'Cloak',15:'Quiver',16:'Helm',18:'Poison',19:'Skull',20:'Trap',21:'Orb',22:'Prism',23:'Scepter',25:'Star',27:'Wakizashi',28:'Lute',29:'Mace',30:'Sheath',31:'Sigil',6:'Leather armor',7:'Heavy armor',14:'Robe',9:'Ring'};
let X=null;const low=n=>n.toLowerCase().replace(/^the /,'');
function ix(){
  if(X)return X;X={foe:new Map(),pl:new Map(),fd:{},pd:{},pf:{},op:{},all:{}};
  D.foes.forEach((f,i)=>X.foe.set(low(f.n),i));D.places.forEach((p,i)=>X.pl.set(low(p.n),i));
  const put=(o,k,v)=>{if(k!=null){(o[k]=o[k]||[]).includes(v)||o[k].push(v)}};
  for(const [t,L] of [['i',D.items],['m',D.mats]])L.forEach((it,i)=>(it.src||[]).forEach(([w,d,b])=>{put(X.fd,X.foe.get(low(w)),t+i);put(X.pd,X.pl.get(low(d||b||'Realm')),t+i)}));
  D.foes.forEach((f,i)=>(f.p||[]).forEach(p=>put(X.pf,X.pl.get(low(p)),i)));
  for(const d in D.portals)for(const [,who] of D.portals[d])for(const w of who)if(X.pl.has(low(d)))put(X.op,X.foe.get(low(w)),X.pl.get(low(d)));
  for(const k in X.pf)X.pf[k].sort((a,b)=>(D.foes[b].b||0)-(D.foes[a].b||0)||(D.foes[b].hp||0)-(D.foes[a].hp||0));
  const src=t=>(t.src||[]).map(s=>s.join(' ')).join(' ');
  X.all.items=[...D.items.map((t,i)=>({k:'i'+i,n:t.n,ty:TYPES[t.s],g:t.g,s:t.s,sub:t.g+' '+TYPES[t.s].toLowerCase(),q:src(t)})),...D.mats.map((t,i)=>({k:'m'+i,n:t.n,ty:'Material',sub:'Material',q:src(t)})),...D.other.map((t,i)=>({k:'o'+i,n:t.n,ty:t.k,sub:t.k,q:''}))].sort((a,b)=>a.n.localeCompare(b.n));
  X.all.enemies=D.foes.map((f,i)=>({k:'n'+i,n:f.n,f,sub:[f.b?'Boss':'',(f.p||[])[0]||''].filter(Boolean).join(', ')||(f.hp?N(f.hp)+' HP':''),q:(f.p||[]).join(' ')})).sort((a,b)=>a.n.localeCompare(b.n));
  X.all.dungeons=D.places.map((p,i)=>({k:'d'+i,n:p.n,ty:p.k,p,sub:p.q?'Difficulty '+p.q:p.k,q:''})).sort((a,b)=>a.n.localeCompare(b.n));
  return X;
}
const ent=k=>({i:D.items,m:D.mats,o:D.other,n:D.foes,d:D.places,e:D.ench})[k[0]][+k.slice(1)];
const plN=p=>D.mobs.n['@'+p.n]||[0];
const pic=(k,px)=>{const t=ent(k);if(k[0]==='n')return t.x?mob(t.x,px):'';if(k[0]==='d')return plN(t)[0]?mob(plN(t)[0],px):'';return sp(t.x,px)};
const gt=(k,sub)=>`<button class="gt" data-go="${k}" data-tip="${k}">${pic(k,32)||'<i class="sp none" aria-hidden="true"></i>'}<span>${h(ent(k).n)}${sub?`<small>${h(sub)}</small>`:''}</span></button>`;
const wikiOf=k=>{const t=ent(k);if(k[0]==='n')return t.l?'https://www.realmeye.com/wiki/'+encodeURI(t.l):'';if(k[0]==='d')return plN(t)[1]&&!/^Various|setpieces/.test(t.n)?'https://www.realmeye.com/wiki/'+encodeURI(plN(t)[1]):'';return k[0]==='i'&&!rare(t)?'':wiki(t.n)};
/* in the hover panel: a row of pictures. In the opened entry: named buttons that lead to the next entry */
function bunch(title,ks,deep,sub){
  if(!ks.length)return '';const max=deep?ks.length:18,l=ks.slice(0,max);
  return `<div class="src"><h5>${title}${ks.length>3?` (${ks.length})`:''}</h5>${deep?`<div class="gl">${l.map(k=>gt(k,sub&&sub(k))).join('')}</div>`:`<div class="row"><div style="--s:32px;border:0;padding:0">${l.map(k=>chip(ent(k).n,wikiOf(k),ent(k).k==='Realm biome'?'':pic(k,32))).join('')}${ks.length>max?`<span class="muted">+${ks.length-max} more</span>`:''}</div></div>`}</div>`;
}
const top=(k,tag)=>{const u=wikiOf(k),n=h(ent(k).n);return `<header>${pic(k,32)}${u?`<a href="${h(u)}" target="_blank" rel="noopener">${n}</a>`:n}<small>${h(tag||'')}</small></header>`};
const best=l=>[...l].sort((a,b)=>(ent(a).g==='UT'||ent(a).g==='ST'?0:a[0]==='i'?1:2)-(ent(b).g==='UT'||ent(b).g==='ST'?0:b[0]==='i'?1:2));
function foeTip(k,deep){
  const f=ent(k),i=+k.slice(1),A=(f.a||[]).map(([d,ap,fx])=>[d?N(d)+' damage':'',ap?'armor piercing':'',...fx].filter(Boolean).join(', ')),lim=deep?99:6;ix();
  const pl=(f.p||[]).map(p=>X.pl.get(low(p))).filter(p=>p!=null).map(p=>'d'+p);
  return top(k,f.b?'Boss':'')+(f.hp?`<p class="big"><b>${N(f.hp)}</b> HP <b>${N(f.df)}</b> DEF</p>`:'<p class="muted">Not a single enemy with stats in the game files.</p>')
    +bunch('Drops',best(X.fd[i]||[]),deep,q=>ent(q).g||'Material')+bunch('Opens',(X.op[i]||[]).map(q=>'d'+q),deep)
    +(f.im?`<p>Immune to ${h(f.im.join(', '))}</p>`:'')
    +(f.v?`<p class="muted">Other versions in the game files: ${f.v.slice(0,deep?8:3).map(([n,hp,df])=>`${h(n)} (${N(hp)} HP, ${N(df)} DEF)`).join('; ')}</p>`:'')
    +(A.length?`<div class="src"><h5>Attacks</h5><ul style="margin:0">${A.slice(0,lim).map(a=>`<li>${h(a)}</li>`).join('')}</ul>${A.length>lim?`<p class="muted" style="margin:0">+${A.length-lim} more</p>`:''}</div>`:'')
    +(pl.length?bunch(f.g?'Found in (going by its art)':'Found in',pl,deep):'<p class="muted">No location known.</p>');
}
function placeTip(k,deep){
  const p=ent(k),i=+k.slice(1);ix();const from=(D.portals[p.n]||[]).flatMap(([b,who])=>who.filter(w=>w[0]!=='+').map(w=>X.foe.get(low(w)))).filter(q=>q!=null).map(q=>'n'+q),
    fo=(X.pf[i]||[]).map(q=>'n'+q),dr=X.pd[i]||[];
  return top(k,p.k)+(p.q?`<p>Difficulty <b>${p.q}</b> of 10</p>`:'')+bunch('Portal drops from',[...new Set(from)],deep)+bunch('Enemies',fo,deep,q=>(ent(q).b?'Boss, ':'')+(ent(q).hp?N(ent(q).hp)+' HP, '+ent(q).df+' DEF':''))+bunch('Item drops',best(dr),deep,q=>ent(q).g||'Material')
    +(fo.length||dr.length?'':'<p class="muted">Nothing is linked to this place yet.</p>');
}
function thingTip(k,deep){const t=ent(k),i=+k.slice(1);return top(k,k[0]==='m'?'Material':t.k)+(t.d?`<p class="fl">${h(t.d)}</p>`:'')+(t.src?`<div class="src"><h5>Drops from</h5>${dropRows(t.src,40,1)}</div>`:'')+(t.c?.r?`<div class="src"><h5>Craft</h5>${craftRows(t.c,[k])}</div>`:'')+(k[0]==='m'?matUse(i):'')+(artAt(t.n)>=0?artBlock(artAt(t.n),deep):'')}
function matUse(i){const l=D.items.flatMap((t,q)=>(t.c?.r||[]).some(([a,x])=>a==='m'&&x===i)?['i'+q]:[]);return bunch('Used to craft',l,0)}
const tipOf=(k,deep)=>k[0]==='i'?itemTip(+k.slice(1)):k[0]==='n'?foeTip(k,deep):k[0]==='d'?placeTip(k,deep):k[0]==='e'?enchTip(k,deep):thingTip(k,deep);
let GS=[];
function openEntry(k,back){if(!back)GS.push(k);hideTip();const d=$('#entry');$('#entBody').innerHTML=tipOf(k,1);$('#entBody header').id='entT';d.querySelectorAll('.cap').forEach(e=>e.remove());d.querySelectorAll('.ic').forEach(e=>e.title=e.dataset.nm);
  $('#entBack').style.visibility=GS.length>1?'':'hidden';if(!d.open)d.showModal();d.scrollTop=0}
const GK=[['items','Items'],['enemies','Enemies'],['dungeons','Dungeons']];let GN=120;
const GL=()=>S.gl=S.gl||{k:'items',q:'',ty:'',c:'',g:'',p:'',b:0,so:'n'};
function gloss(){
  ix();const g=GL();
  main.innerHTML=`<h1>Glossary</h1><p class="muted">Every item, enemy and dungeon from the game files. Hover for details, click to open the entry and follow its links.</p>
  <div class="chips" style="margin:16px 0 12px" id="gk"></div><div class="env panel" style="margin:0 0 16px" id="gf"></div><p class="muted small" id="gn" aria-live="polite"></p><div class="gl" id="gg"></div><button id="gmore" style="margin-top:16px">Show more</button>`;
  gfilters();glist();
}
const opt=(v,t,c)=>`<option value="${h(v)}"${v===c?' selected':''}>${h(t)}</option>`;
function gfilters(){
  const g=GL(),kinds=[...new Set(X.all.items.filter(x=>x.k[0]!=='i').map(x=>x.ty))].sort(),pls=[...new Set(D.foes.flatMap(f=>f.p||[]))].filter(p=>X.pl.has(low(p))).sort();
  $('#gf').innerHTML=`<input id="gq" type="search" value="${h(g.q)}" placeholder="${g.k==='items'?'Name, enemy or dungeon':g.k==='enemies'?'Name or place':'Name'}" aria-label="Search the glossary" autocomplete="off">`+
  (g.k==='items'?`<label>Type <select id="g-ty">${opt('','All',g.ty)}<optgroup label="Gear">${Object.values(TYPES).map(t=>opt(t,t,g.ty)).join('')}</optgroup><optgroup label="Other">${kinds.map(t=>opt(t,t,g.ty)).join('')}</optgroup></select></label><label>Class <select id="g-c">${opt('','Any',g.c)}${D.classes.map(c=>opt(c.n,c.n,g.c)).join('')}</select></label><label>Rarity <select id="g-g">${opt('','Any',g.g)}${['UT','ST','Tiered'].map(c=>opt(c,c,g.g)).join('')}</select></label>`
  :g.k==='enemies'?`<label>Place <select id="g-p">${opt('','Anywhere',g.p)}${pls.map(p=>opt(p,p,g.p)).join('')}</select></label><label>Sort <select id="g-so">${[['n','Name'],['hp','Most HP'],['df','Most defense']].map(([v,t])=>opt(v,t,g.so)).join('')}</select></label><button class="chip" id="g-b" aria-pressed="${!!g.b}">Bosses only</button>`
  :`<label>Kind <select id="g-dk">${opt('','All',g.dk||'')}${['Dungeon','Realm biome','Event or other'].map(p=>opt(p,p,g.dk)).join('')}</select></label><label>Sort <select id="g-ds">${[['n','Name'],['q','Hardest first'],['e','Easiest first']].map(([v,t])=>opt(v,t,g.ds)).join('')}</select></label>`);
}
function gfind(kind){
  const g=GL(),q=g.q.trim().toLowerCase(),hit=x=>!q||x.n.toLowerCase().includes(q)||x.q.toLowerCase().includes(q);let l=X.all[kind].filter(hit);
  if(kind==='items'){const sl=g.c&&E.cls(g.c).slots;l=l.filter(x=>(!g.ty||x.ty===g.ty)&&(!sl||sl.includes(x.s))&&(!g.g||(g.g==='Tiered'?/^T\d/.test(x.g||''):x.g===g.g)))}
  if(kind==='enemies'){l=l.filter(x=>(!g.p||(x.f.p||[]).includes(g.p))&&(!g.b||x.f.b));if(g.so!=='n')l=[...l].sort((a,b)=>(b.f[g.so]||0)-(a.f[g.so]||0))}
  if(kind==='dungeons'){l=l.filter(x=>!g.dk||x.ty===g.dk);if(g.ds==='q')l=[...l].sort((a,b)=>(b.p.q||0)-(a.p.q||0));if(g.ds==='e')l=[...l].sort((a,b)=>(a.p.q||99)-(b.p.q||99))}
  if(q)l=[...l].sort((a,b)=>b.n.toLowerCase().includes(q)-a.n.toLowerCase().includes(q));
  return l;
}
function glist(more){
  if(!more)GN=120;const g=GL(),l=gfind(g.k),sub=x=>g.k==='enemies'&&g.so!=='n'?(g.so==='hp'?N(x.f.hp||0)+' HP':(x.f.df||0)+' DEF')+(x.f.b?', boss':''):x.sub;
  $('#gk').innerHTML=GK.map(([k,n])=>`<button class="chip" data-gk="${k}" aria-pressed="${k===g.k}">${n} ${N(k===g.k?l.length:gfind(k).length)}</button>`).join('');
  $('#gn').textContent=l.length?'':'Nothing matches. Clear the search or a filter.';
  $('#gg').innerHTML=l.slice(0,GN).map(x=>gt(x.k,sub(x))).join('');$('#gmore').hidden=l.length<=GN;$('#gmore').textContent=`Show more (${N(Math.max(0,l.length-GN))} left)`;
}

/* ---------- scaling: which stat each item grows with ---------- */
const SFULL={hp:'Life',mp:'Mana',att:'Attack',def:'Defense',spd:'Speed',dex:'Dexterity',vit:'Vitality',wis:'Wisdom'};
const n2=v=>(+(+v).toFixed(2)).toLocaleString('en-US'),COUNT=/^Shots$|targets$|^Hits$/;
const ownSc=t=>(t.sc||[]).map(r=>[r]),allSc=t=>[...ownSc(t),...(t.se||[]).flatMap(q=>D.ench[q].sc.map(r=>[r,q]))];
const lbl=(l,b)=>l.endsWith(', %')?[l.slice(0,-3),b+'%']:[l,b];
function scText(r){
  const [s,m,l,b,p,w,c,mode]=r,st=SN[s];
  if(w==='worn')return `${l.split(',')[0]} +${n2(p*100)}% of ${l.includes('bonus')?'bonus':'total'} ${st}`;
  if(!p)return `${l} grow with ${st} (amount not in the game files)`;
  const [a,v]=lbl(l,n2(b)),pc=l.endsWith(', %')?'%':'';
  return `${a}: ${b?v+', ':''}+${COUNT.test(l)&&p<1?`1 per ${n2(1/p)}`:`${n2(p)}${pc} per`} ${st}${m?` over ${n2(m)}`:''}${mode?` (${mode})`:''}${c?' (only with certain other items)':''}`;
}
const scAt=(r,x)=>{const [,m,l,b,p]=r;const v=b+p*Math.max(0,x-m);return COUNT.test(l)?Math.floor(v+1e-6):v};
const QS=()=>S.sc=S.sc||{s:'',c:'',k:'',g:'r',e:1,at:{}};
const capOf=(s,c)=>Math.round((c?E.cls(c).b[s]:Math.max(...D.classes.map(z=>z.b[s])))+(s==='hp'||s==='mp'?100:40));
function scItems(s){
  const q=QS(),sl=q.c&&E.cls(q.c).slots;
  return D.items.flatMap((t,i)=>{
    if(q.g==='r'&&!rare(t)||q.g==='t'&&rare(t)||sl&&!sl.includes(t.s)||q.k!==''&&!D.classes.some(c=>c.slots[+q.k]===t.s))return [];
    const L=allSc(t).filter(([r,e])=>r[0]===s&&(e==null||q.e));
    return L.length?[{i,t,L,only:L.every(x=>x[1]!=null)}]:[]}).sort((a,b)=>b.only-a.only||a.t.s-b.t.s||a.t.n.localeCompare(b.t.n));
}
function scale(){
  const q=QS();
  main.innerHTML=`<h1>Items by the stat they scale with</h1><p class="muted">Hover an item for its numbers. Pick one stat to see what every item gives at your amount.</p>
  <div class="env panel" style="margin:16px 0"><label>Class <select id="s-c">${opt('','Any',q.c)}${D.classes.map(c=>opt(c.n,c.n,q.c)).join('')}</select></label><label>Slot <select id="s-k">${opt('','Any',q.k)}${SLOT.map((n,k)=>opt(''+k,n,q.k)).join('')}</select></label><label>Rarity <select id="s-g">${[['r','UT and ST'],['t','Tiered'],['','All']].map(([v,t])=>opt(v,t,q.g)).join('')}</select></label><button class="chip" id="s-e" aria-pressed="${!!q.e}">Include enchantments</button></div>
  <div class="chips" id="sk"></div><div id="sv" style="margin-top:16px"></div>`;drawScale();
}
const ORD=['hp','mp','spd','def','att','dex','vit','wis'];
function drawScale(){
  const q=QS(),L=Object.fromEntries(ORD.map(s=>[s,scItems(s)]));
  $('#sk').innerHTML=[['','All stats'],...ORD.map(s=>[s,`${SFULL[s]} ${L[s].length}`])].map(([k,n])=>`<button class="chip" data-sk="${k}" aria-pressed="${q.s===k}">${n}</button>`).join('');
  if(!q.s){$('#sv').innerHTML=`<p class="muted small" style="margin-bottom:12px">Gold frame: it only scales with one of its own enchantments.</p><div class="scs">${ORD.map(s=>`<section class="panel sc-${s}"><h2>${SFULL[s]}</h2><div class="sci">${L[s].map(x=>`<button data-go="i${x.i}" data-tip="i${x.i}" class="${x.only?'au':''}" aria-label="${h(x.t.n)}">${sp(x.t.x,32)}</button>`).join('')||'<p class="muted small">Nothing with these filters.</p>'}</div></section>`).join('')}</div>`;return}
  $('#sv').innerHTML=`<label class="at">Your ${SN[q.s]} <input type="number" id="s-at" min="0" max="3000" value="${q.at[q.s]??capOf(q.s,q.c)}"></label><div class="scl" id="scl"></div>`;drawAt();
}
function drawAt(){
  const q=QS(),x=Math.max(0,+$('#s-at').value||0);
  $('#scl').innerHTML=scItems(q.s).map(({i,t,L,only})=>`<div class="panel"><button class="gt${only?' au':''}" data-go="i${i}" data-tip="i${i}">${sp(t.x,32)}<span>${h(t.n)}<small>${t.g} ${TYPES[t.s].toLowerCase()}</small></span></button><ul>${L.map(([r,e])=>{const [a,v]=lbl(r[2],n2(scAt(r,x)));
    return `<li>${e!=null?`<span class="awk">${h(D.ench[e].n)}:</span> `:''}${h(scText(r))}${r[4]?` <b>${r[5]==='worn'?(r[2].includes('bonus')?`+${n2(r[4]*10)} ${r[2].split(',')[0]} per 10 bonus ${SN[r[0]]}`:`+${n2(r[4]*x)} ${r[2].split(',')[0]} at ${n2(x)}`):r[3]||COUNT.test(r[2])?`${h(v)} at ${n2(x)}`:`+${n2(r[4]*Math.max(0,x-r[1]))} at ${n2(x)}`}</b>`:''}</li>`}).join('')}</ul></div>`).join('')||'<p class="muted">Nothing scales with this stat under these filters.</p>';
}

/* ---------- enchanting items: what each card, engraving and artifact does ---------- */
const LN={LIFE:'Life',MANA:'Mana',DAMAGERESISTANCE:'Damage resistance',WEAPONFIRERATE:'Fire rate',RELATIVEBONUS:'Relative bonus',TRADEOFF:'Tradeoff',DUALSTAT:'Dual stat',SINGLESTAT:'Single stat',TIER1:'tier I',TIER2:'tier II',TIER3:'tier III',UNIQUE:'unique',AWAKENED:'awakened',ALIEN:'alien'};
const ln=l=>LN[l]||l[0]+l.slice(1).toLowerCase();
let AG={};
function artInfo(k){
  if(AG[k])return AG[k];const a=D.arts[k],o={sure:[],only:[],up:[],down:[],none:[]};
  D.ench.forEach((e,i)=>{if(!e.w)return;const P=e.P||[],w0=weigh(P,e.w),w=weigh(P,e.w,a),m=w/e.w;
    if(!w){if(w0)o.none.push([i,0])}else if(m>=1e6)o.sure.push([i,m]);else if(!w0)o.only.push([i,m]);else if(m>1.001)o.up.push([i,m]);else if(m<.999)o.down.push([i,m])});
  o.up.sort((x,y)=>y[1]-x[1]);o.only.sort((x,y)=>y[1]-x[1]);if(o.sure.length)o.only=[],o.up=[],o.down=[],o.none=[];
  const has=l=>D.ench.some(e=>e.w&&(e.P||[]).includes(l)),lab=a.w.filter(r=>r[0][0][0]!=='#'&&r[2]<1e6).map(r=>[/^TIER/.test(r[0][0])?r[0]:r[0].filter(has),r[2],r[1]]).filter(r=>r[0].length);
  o.lines=lab.map(([l,m,x])=>`${(z=>z[0].toUpperCase()+z.slice(1))(l.map(ln).join(', '))} enchantments${x.length?` (not ${x.map(ln).join(', ')})`:''}: ${m===0?'can’t roll':`${n2(m)}× as likely to be picked`}`);
  if(o.sure.length){o.lines=[];o.on=D.items.flatMap((t,i)=>o.sure.some(([q])=>E.fits(D.ench[q],t))?['i'+i]:[])}
  const named=new Set(a.w.flatMap(r=>r[0]).filter(l=>l[0]==='#'));o.star=o.up.filter(([i])=>(D.ench[i].P||[]).some(l=>named.has(l)));
  return AG[k]=o;
}
const artAt=n=>D.arts.findIndex(a=>a.n===n),artUse=a=>[a.dust[0]?`${a.dust[0]} ${a.dust[1]} dust`:'',a.use===1?'used up every time':a.use?`${a.use*100}% chance to be used up`:'not used up'].filter(Boolean).join(', ');
const et=([i,m],t)=>`<button class="gt" data-go="e${i}" data-tip="e${i}">${sp(D.ench[i].x,24)}<span>${h(D.ench[i].n)}<small>${t||n2(m)+'×'}</small></span></button>`;
/* engravings: one enchantment, worded differently per weapon type, and the gear it goes on */
function sureBlock(o,deep){
  const N1=[...new Set(o.sure.map(([i])=>D.ench[i].n))],one=n=>o.sure.filter(([i])=>D.ench[i].n===n),kind=e=>e.c.filter(c=>D.weapon.has(c)).map(c=>c[0]+c.slice(1).toLowerCase()).join(' ');
  const show=N1.flatMap(n=>{const l=one(n),ds=[...new Set(l.map(([i])=>D.ench[i].d))];return deep&&ds.length>1?l.map(([i])=>et([i],`${kind(D.ench[i])?`<b>${kind(D.ench[i])}</b> `:''}${h(D.ench[i].d)}`)):[et(l[0],ds.length>1?(l.some(([i])=>kind(D.ench[i]))?'<b>guaranteed</b> The bonus depends on the item type. Open the engraving to see each.':`<b>guaranteed, one of these at random:</b> ${h(ds.join(' '))}`):`<b>guaranteed</b> ${h(ds[0])}`)]});
  return `<div class="gl one">${show.join('')}</div>${o.on.length>150?`<p class="muted small">Goes on ${N(o.on.length)} different items.</p>`:o.on.length?bunch('Goes on',o.on,deep,q=>ent(q).g):'<p class="muted small">No current item can take it.</p>'}`;
}
function artBlock(k,deep){
  const o=artInfo(k),a=D.arts[k],row=(t,l,s)=>l.length?`<div class="src"><h5>${t}</h5>${deep?`<div class="gl">${l.map(x=>et(x,s)).join('')}</div>`:`<p style="margin:0">${l.slice(0,8).map(([i])=>h(D.ench[i].n)).join(', ')}${l.length>8?` and ${l.length-8} more`:''}</p>`}</div>`:'';
  if(o.sure.length)return `<p class="muted">${artUse(a)}</p>`+sureBlock(o,deep);
  return `<p class="muted">${artUse(a)}</p>${o.lines.length?`<ul>${o.lines.map(t=>`<li>${h(t)}</li>`).join('')}</ul>`:''}`+row('Can’t roll without an item like this',o.only)+row(deep?'More likely':'Named boosts',deep?o.up:o.star)+(deep?row('Less likely',o.down)+(o.none.length?`<p class="muted">${o.none.length} listed enchantments can’t roll while it’s in use.</p>`:''):'');
}
function enchTip(k,deep){
  const e=ent(k),i=+k.slice(1),l=D.arts.map((a,q)=>[q,weigh(e.P||[],e.w||0,a)/(e.w||1)]).filter(([q,m])=>m>1.001&&(m>=1e6||!sureOf(D.arts[q]).length)).sort((a,b)=>b[1]-a[1]),fit=e.c.some(c=>!/^(EQUIPMENT|WEAPON|ABILITY|ARMOR|RING|UT|ST)$/.test(c))?D.items.flatMap((t,q)=>E.fits(e,t)?['i'+q]:[]):[];
  return `<header>${sp(e.x,24)}${h(e.n)}<small>${e.L.includes('AWAKENED')?'Awakened':'Enchantment'}</small></header><p>${h(e.d)}</p>`+(fit.length&&fit.length<=40?bunch('Goes on',fit,deep,q=>ent(q).g):'')
    +(l.length?`<div class="src"><h5>Easier to get with</h5>${l.slice(0,deep?99:6).map(([q,m])=>{const a=D.arts[q];return `<div class="art">${chip(a.n,wiki(a.n),sp(a.x,32))}<span>${h(a.n)}</span><b>${m>=1e6?'guaranteed':n2(m)+'×'}</b></div>`}).join('')}</div>`:'<p class="muted">No card, engraving or artifact raises it.</p>');
}
const QA=()=>S.ar=S.ar||{q:'',k:'',it:''},AK=[['','All'],['t','Tarot cards'],['p','Premium cards'],['d','Dungeon and event items'],['e','Engravings']];
const kindA=a=>/Tarot/.test(a.n)?'t':/^Premium/.test(a.n)?'p':a.k==='e'?'e':'d';
function arts(){
  const q=QA();
  main.innerHTML=`<h1>What each enchanting item gives</h1><p class="muted">Every tarot card, engraving and special item you can use while enchanting. Pick your gear to see real chances per roll, before and after.</p>
  <div class="env panel" style="margin:16px 0"><input id="a-q" type="search" value="${h(q.q)}" placeholder="Card, item or enchantment" aria-label="Search enchanting items" autocomplete="off"><label>Your gear <input id="a-it" list="a-l" value="${h(q.it)}" placeholder="Any item name" autocomplete="off"></label><datalist id="a-l">${D.items.filter(t=>t.l).map(t=>`<option value="${h(t.n)}">`).join('')}</datalist></div>
  <div class="chips" id="ak"></div><p class="muted small" id="an" aria-live="polite" style="margin:12px 0"></p><div class="arts" id="al"></div>`;drawArts();
}
function drawArts(){
  const q=QA(),t=q.q.trim().toLowerCase(),it=D.items.find(x=>x.n.toLowerCase()===q.it.trim().toLowerCase());
  $('#ak').innerHTML=AK.map(([k,n])=>`<button class="chip" data-ak="${k}" aria-pressed="${q.k===k}">${n}</button>`).join('');
  const l=D.arts.map((a,k)=>[a,k,artInfo(k)]).filter(([a,k,o])=>(!q.k||kindA(a)===q.k)&&(!t||a.n.toLowerCase().includes(t)||[...o.sure,...o.only,...o.up].some(([i])=>D.ench[i].n.toLowerCase().includes(t))));
  $('#an').textContent=!l.length?'Nothing matches. Clear the search.':q.it.trim()&&!it?'No item has that exact name. Pick one from the list.':it?`Chances per roll on ${it.n}. Of the numbered tiers, only IV is listed; lower tiers are boosted too unless the card says they can’t roll.`:'“4.5×” multiplies that enchantment’s weight in the roll, not its final chance.';
  $('#al').innerHTML=l.map(([a,k,o])=>{
    let b;
    if(it){const r=D.ench.map((e,i)=>E.fits(e,it)?[i,odds(it,e),odds(it,e,a)]:0).filter(x=>x&&x[2]>x[1]*1.05&&x[2]>1e-5).sort((x,y)=>y[2]-x[2]);
      const hit=t?r.filter(x=>D.ench[x[0]].n.toLowerCase().includes(t)):[],top=[...hit,...r.filter(x=>!hit.includes(x))].slice(0,5);
      b=top.length?`<div class="gl">${top.map(([i,p,z])=>et([i],`${p?pct(p):'can’t roll'} → <b>${pct(z)}</b>`)).join('')}</div>`:`<p class="muted small">${o.sure.length?'Doesn’t go on this item.':'Doesn’t help on this item.'}</p>`}
    else if(o.sure.length)b=sureBlock(o,0);
    else{const s=[...o.only.map(x=>[x,`${(c=>c>1?`needs one of ${c} items like this`:'only with this')(D.arts.filter(z=>weigh(D.ench[x[0]].P||[],1,z)>0).length)}, ${n2(x[1])}×`]),...o.star.map(x=>[x])];
      b=(o.lines.length?`<ul>${o.lines.map(x=>`<li>${h(x)}</li>`).join('')}</ul>`:'')+(s.length?`<div class="gl one">${s.slice(0,6).map(([x,y])=>et(x,`<b>${y||n2(x[1])+'×'}</b> ${h(D.ench[x[0]].d)}`)).join('')}</div>${s.length>6?`<p class="muted small">+${s.length-6} more in its entry</p>`:''}`:'')}
    return `<article class="panel"><button class="gt" data-go="${artKey(a.n)}">${sp(a.x,40)}<span>${h(a.n)}<small>${artUse(a)}</small></span></button>${b}</article>`}).join('');
}
const artKey=n=>'o'+D.other.findIndex(o=>o.n===n);

/* ---------- Shatters puzzle ---------- */
const bits=n=>[...Array(9).keys()].filter(i=>n>>i&1),PZ=()=>S.pz=S.pz||{b:0,m:'set'},POS=['top left','top middle','top right','middle left','center','middle right','bottom left','bottom middle','bottom right'];
function puzzle(){
  main.innerHTML=`<h1>Shatters puzzle solver</h1><p class="muted">For the room with nine red and green towers. Shooting one flips it and the towers directly above, below, left and right of it. Turn them all green to get through.</p>
  <div class="pz"><div class="panel"><div class="chips" id="pzm"></div><p class="small muted" id="pzh" style="margin:10px 0 14px"></p><div class="tw" id="tw"></div>
  <div class="acts" style="margin-top:14px"><button data-pz="0">All red</button><button data-pz="511">All green</button><button data-pz="r">Random, to practice</button></div></div>
  <div class="panel" id="pza" aria-live="polite"></div></div>`;drawPz();
}
function drawPz(){
  const p=PZ(),s=SOLVE[p.b],l=bits(s);
  $('#pzm').innerHTML=[['set','1. Match the room'],['shoot','2. Shoot']].map(([k,n])=>`<button class="chip" data-pzm="${k}" aria-pressed="${p.m===k}">${n}</button>`).join('');
  $('#pzh').textContent=p.m==='set'?'Click a tower to switch it between red and green until this looks like your room.':'Click each tower as you shoot it. The board flips like the real one, so you keep your place.';
  $('#tw').innerHTML=[...Array(9).keys()].map(i=>{const on=p.b>>i&1,x=s>>i&1;return `<button data-tw="${i}" class="${on?'g':'r'}${x?' x':''}" aria-label="${POS[i]}: ${on?'green':'red'}${x?', shoot this one':''}">${mob(D.mobs.tower[on],64)}<small>${on?'green':'red'}</small>${x?'<b>Shoot</b>':''}</button>`}).join('');
  $('#pza').innerHTML=l.length?`<h2>Shoot ${l.length===1?'this tower':`these ${l.length} towers`}</h2><p class="muted small">Once each, in any order. A second shot on the same tower undoes the first.</p><ul>${l.map(i=>`<li>${POS[i][0].toUpperCase()+POS[i].slice(1)}</li>`).join('')}</ul>`:'<h2>All green</h2><p class="muted">Nothing left to shoot.</p>';
  $('#pza').innerHTML+='<p class="small muted" style="margin-top:14px">On a keyboard, 1 to 9 work the towers, laid out like a number pad (7 is top left).</p>';
}
function hitTw(i){const p=PZ();p.b^=p.m==='shoot'?FLIP[i]:1<<i;drawPz();save()}
document.addEventListener('keydown',ev=>{if(D&&S.tab==='puzzle'&&/^[1-9]$/.test(ev.key)&&!ev.ctrlKey&&!ev.altKey&&!ev.metaKey){const k=ev.key-1;hitTw((2-(k/3|0))*3+k%3)}});

/* ---------- realm: who lives where, what they drop, which portal they open ---------- */
const RS=()=>S.rl=S.rl||{v:'d',q:'',b:'',all:0};
const rt=(k,px=40,cls='')=>`<button class="rt ${cls}" data-go="${k}" data-tip="${k}" aria-label="${h(ent(k).n)}">${pic(k,px)||`<span>${h(ent(k).n)}</span>`}</button>`;
const RK=[[2,'Event bosses'],[1,'Setpieces and rare enemies'],[0,'Regular enemies']];
function realmView(){
  ix();const r=RS();
  main.innerHTML=`<h1>Realm</h1><p class="muted">${{d:'Which enemies to kill for each dungeon, and what the dungeon drops.',b:'Every enemy in each biome. The small portal is the dungeon it opens.',w:'Items that drop in the realm itself, and which enemies drop them.'}[r.v]} Hover an enemy for its drops, click for the full entry.</p>
  <div class="chips" style="margin:16px 0 12px">${[['d','By dungeon'],['b','By biome'],['w','Realm drops']].map(([v,t])=>`<button class="chip" data-rv="${v}" aria-pressed="${r.v===v}">${t}</button>`).join('')}</div>
  <div class="env panel" style="margin:0 0 20px"><input id="rq" type="search" value="${h(r.q)}" placeholder="${{d:'Dungeon, enemy or item',b:'Enemy, dungeon or item',w:'Item or enemy'}[r.v]}" aria-label="Search the realm" autocomplete="off">
  <label>Biome <select id="rb">${opt('','All',r.b)}${[...new Set(D.realm.map(z=>z.t))].map(t=>`<optgroup label="${t}">${D.realm.filter(z=>z.t===t).map(z=>opt(z.n,z.n,r.b)).join('')}</optgroup>`).join('')}</select></label>
  ${r.v==='b'?`<button class="chip" data-rk="all" aria-pressed="${!!r.all}">Show enemies with nothing to farm</button>`:''}</div><div id="rl"></div>`;
  realmList();
}
const named=k=>low(ent(k).n);
const foeHas=(i,q)=>named('n'+i).includes(q)||(X.fd[i]||[]).some(k=>named(k).includes(q))||(X.op[i]||[]).some(p=>named('d'+p).includes(q));
const VETS=()=>D.realm.filter(z=>/^Vet/.test(z.t)).map(z=>z.n);
function realmList(){
  const r=RS(),q=low(r.q.trim());let o='';
  if(r.v==='d')o=realmDungeons(q,r.b);
  else if(r.v==='b')o=D.realm.filter(z=>!r.b||z.n===r.b).map(z=>{
    const e=z.e.filter(([i])=>(r.all||(X.fd[i]||[]).length||(X.op[i]||[]).length)&&(!q||low(z.n).includes(q)||foeHas(i,q)));if(!e.length)return '';
    return `<section class="panel rz"><h2>${h(z.n)}<small>${h(z.t)}</small></h2>${RK.map(([v,t])=>{const l=e.filter(x=>x[1]===v);return l.length?`<h4>${t}</h4><div class="re">${l.map(([i])=>`<button class="rf" data-go="n${i}" data-tip="n${i}">${pic('n'+i,40)}<span>${h(D.foes[i].n)}</span>${(X.op[i]||[]).slice(0,2).map(d=>pic('d'+d,20)).join('')}</button>`).join('')}</div>`:''}).join('')}</section>`}).join('');
  else o=realmItems(q,r.b);
  $('#rl').innerHTML=o||'<p class="muted">Nothing matches.</p>';
}
function realmDungeons(q,bi){
  const Z=new Set(D.realm.map(z=>z.n)),vets=VETS();
  return Object.entries(D.portals).map(([n,from])=>{
    const p=X.pl.get(low(n));if(p==null)return null;
    const G=from.map(([b,who])=>[b==='The Realm'?'Anywhere in the realm':b==='Veteran Biome'?'Any veteran biome':b,[...new Set(who.map(w=>X.foe.get(low(w))).filter(i=>i!=null&&D.foes[i].x))]]).filter(([b,l])=>l.length&&(Z.has(b)||b==='Any veteran biome'));
    return G.length?{n,p,G,d:best(X.pd[p]||[])}:null}).filter(Boolean)
    .filter(x=>(!bi||x.G.some(([b])=>b===bi||b==='Any veteran biome'&&vets.includes(bi)))&&(!q||low(x.n).includes(q)||x.d.some(k=>named(k).includes(q))||x.G.some(([b,l])=>low(b).includes(q)||l.some(i=>named('n'+i).includes(q)))))
    .sort((a,b)=>(D.places[b.p].q||0)-(D.places[a.p].q||0)||a.n.localeCompare(b.n))
    .map(({n,p,G,d})=>`<section class="panel rd"><div class="rh">${rt('d'+p,56)}<div><h2>${h(n)}</h2>${D.places[p].q?`<p class="muted small">Difficulty ${D.places[p].q} of 10</p>`:''}</div></div>
      <div class="rx"><h4>Drops</h4><div class="ri">${d.slice(0,20).map(k=>rt(k,32)).join('')||'<span class="muted small">None listed</span>'}${d.length>20?`<button class="chip" data-go="d${p}">+${d.length-20} more</button>`:''}</div></div>
      <div class="rx"><h4>Farm these</h4><div class="rg">${G.map(([b,l])=>`<div class="rb${b===bi?' on':''}"><h5>${h(b)}</h5><div class="ri">${l.map(i=>rt('n'+i,40)).join('')}</div></div>`).join('')}</div></div></section>`).join('');
}
function realmItems(q,bi){
  const at={};D.realm.forEach(z=>z.e.forEach(([i])=>(at[i]=at[i]||[]).push(z.n)));const M=new Map();
  for(const [t,L] of [['i',D.items],['m',D.mats]])L.forEach((it,x)=>(it.src||[]).forEach(([w,d,b])=>{const i=X.foe.get(low(w));if(d||i==null||!at[i]||bi&&!at[i].includes(bi))return;const k=t+x;if(!M.has(k))M.set(k,[]);M.get(k).includes(i)||M.get(k).push(i)}));
  const any=k=>M.get(k).every(i=>at[i][0]==='Anywhere in the realm')?1:0,l=best([...M.keys()]).sort((a,b)=>any(a)-any(b)||(b[0]==='i')-(a[0]==='i')).filter(k=>!q||named(k).includes(q)||M.get(k).some(i=>named('n'+i).includes(q)));
  return l.length?`<div class="rw">${l.map(k=>`<div class="panel rn"><button class="gt" data-go="${k}" data-tip="${k}">${pic(k,32)}<span>${h(ent(k).n)}<small>${h(ent(k).g||'Material')}</small></span></button><div class="ri">${M.get(k).slice(0,12).map(i=>rt('n'+i,36)).join('')}${M.get(k).length>12?`<button class="chip" data-go="${k}">+${M.get(k).length-12} more</button>`:''}</div></div>`).join('')}</div>`:'';
}

/* ---------- wiring ---------- */
function show(tab,push){S.tab=tab;document.querySelectorAll('nav button').forEach(b=>b.dataset.tab===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  ({guide,calc:calcView,realm:realmView,gloss,scale,arts,puzzle,downloads,about})[tab]();$('#calcCount').textContent=S.sets.length||'';
  if(push)try{history.replaceState(null,'','#'+(tab==='guide'?S.cls.toLowerCase():routes[tab]))}catch(e){}save()}
document.addEventListener('click',ev=>{const t=ev.target.closest('button');if(!t||!D)return;if(press===0){press=undefined;return}hideTip();const d=t.dataset,s=S.sets[S.sel];
  if(d.tab){show(d.tab,1);scrollTo(0,0)}
  else if(d.rv){RS().v=d.rv;realmView();$(`[data-rv="${d.rv}"]`).focus();save()}
  else if(d.rk){const r=RS();r[d.rk]=r[d.rk]?0:1;realmView();$(`[data-rk="${d.rk}"]`).focus();save()}
  else if(d.cls){S.cls=d.cls;show('guide',1);$(`[data-cls="${d.cls}"]`).focus()}
  else if(d.pick){const [b,k,i]=d.pick.split(',').map(Number),p=picked(D.builds[b]);p[k]=i;S.pick[b]=p;$('#b'+b).outerHTML=buildCard(D.builds[b]);$(`[data-pick="${d.pick}"]`).focus();save()}
  else if(d.add){const b=D.builds[+d.add];const x=E.fromBuild(b,picked(b));if(addSet(x)){$('#calcCount').textContent=S.sets.length;say('Added to the calculator');save()}}
  else if(t.id==='addNew'){const c=$('#newCls').value,b=D.builds.find(x=>x.c===c);const x=E.fromBuild(b);if(addSet(x))refresh()}
  else if(t.id==='addBare'){const x=bare($('#newCls').value);if(addSet(x)){if(!ref())S.ref=S.sets[S.sel].col;refresh();say('Added. Other builds now show their gain over '+ref().name+'.')}}
  else if(d.plain){const c=JSON.parse(JSON.stringify(s));c.name=c.name.slice(0,44)+', no enchants';c.en=[[],[],[],[]];if(addSet(c))refresh()}
  else if(d.sel){S.sel=+d.sel===S.sel?-1:+d.sel;refresh();$(`[data-sel="${d.sel}"]`).focus()}
  else if(d.dup){const c=JSON.parse(JSON.stringify(s));c.name=c.name.slice(0,54)+' copy';if(addSet(c))refresh()}
  else if(d.del){if(S.sets[+d.del].col===S.ref)S.ref=-1;S.sets.splice(+d.del,1);S.sel=Math.min(S.sel,S.sets.length-1);refresh()}
  else if(d.buf){S.env[d.buf]=!S.env[d.buf];env();refresh();$('#bf-'+d.buf).focus()}
  else if(d.item)openPick('item',+d.item)
  else if(d.en){const [k,j]=d.en.split(',').map(Number);openPick('en',k,j)}
  else if(d.choose)choose(+d.choose)
  else if(d.ex){STATS.forEach(k=>s.ex[k]=+d.ex);refresh()}
  else if(d.st){const [k,v]=d.st.split(',');s.ex[k]=Math.max(0,Math.min(5,(s.ex[k]||0)+ +v));refresh();$(`[data-st="${d.st}"]`).focus()}
  else if(t.id==='hits'){s.hits=!s.hits;refresh();$('#hits').focus()}
  else if(d.tw){hitTw(+d.tw);$(`[data-tw="${d.tw}"]`).focus()}
  else if(d.pzm){PZ().m=d.pzm;drawPz();save();$(`[data-pzm="${d.pzm}"]`).focus()}
  else if(d.pz){const p=PZ();p.b=d.pz==='r'?Math.random()*511|0:+d.pz;p.m=d.pz==='r'?'shoot':'set';drawPz();save()}
  else if(d.go){if(!$('#entry').open)GS=[];openEntry(d.go)}
  else if(d.sk!=null){QS().s=d.sk;drawScale();save();$(`[data-sk="${d.sk}"]`).focus()}
  else if(t.id==='s-e'){QS().e=QS().e?0:1;t.setAttribute('aria-pressed',!!QS().e);drawScale();save()}
  else if(d.ak!=null){QA().k=d.ak;drawArts();save();$(`[data-ak="${d.ak}"]`).focus()}
  else if(d.gk){GL().k=d.gk;gfilters();glist();save();$(`[data-gk="${d.gk}"]`).focus()}
  else if(t.id==='g-b'){GL().b=GL().b?0:1;t.setAttribute('aria-pressed',!!GL().b);glist();save()}
  else if(t.id==='gmore'){const n=GN;GN+=240;glist(1);$('#gg').children[n]?.focus({preventScroll:true})}
  else if(t.id==='entBack'){GS.pop();openEntry(GS[GS.length-1],1)}
  else if(t.id==='entClose')$('#entry').close();
  else if(t.id==='pickClose')$('#picker').close();
});
document.addEventListener('input',ev=>{const t=ev.target,s=S.sets[S.sel];
  if(t.id==='pickSearch')drawPick();
  else if(t.id==='rq'){RS().q=t.value;realmList();save()}
  else if(t.id==='rb'){RS().b=t.value;realmList();save()}
  else if(t.id==='gq'){GL().q=t.value;glist();save()}
  else if(t.id.startsWith('g-')){GL()[t.id.slice(2)]=t.value;glist();save()}
  else if(t.id==='s-at'){QS().at[QS().s]=Math.max(0,+t.value||0);drawAt();save()}
  else if(/^s-[ckg]$/.test(t.id)){QS()[t.id[2]]=t.value;drawScale();save()}
  else if(t.id==='a-q'){QA().q=t.value;drawArts();save()}
  else if(t.id==='a-it'){QA().it=t.value;drawArts();save()}
  else if(t.id==='eff'){s.eff=+t.value;$('#effv').textContent=t.value+'%';live()}
  else if(t.id==='ls'){s.ls=+t.value;$('#lsv').textContent=t.value+'%';live()}
  else if(t.id==='xtra'){s.xtra=Math.max(0,+t.value||0);live()}
  else if(t.id==='nm'){s.name=t.value;live()}
  else if(t.id==='pet'){S.env.pet=Math.max(0,+t.value||0);live()}
  else if(t.id==='ref'){S.ref=+t.value;refresh();$('#ref').focus()}
  else if(t.id==='vuln'){S.env.vuln=+t.value;live()}
});
function live(){S.sets.forEach((s,i)=>{const b=$(`[data-sel="${i}"]`);if(b){b.querySelector('em').innerHTML=total(s);b.querySelector('b').textContent=s.name}});results();save()}
document.addEventListener('pointermove',ev=>{const c=$('#chart'),tip=$('#tip');if(!c||!CH)return;const r=c.getBoundingClientRect(),x=ev.clientX-r.left;
  if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom||!CH.ser.length||$('#picker').open){tip.hidden=true;$('#cross').innerHTML='';return}
  const i=Math.max(0,Math.min(20,Math.round((x-CH.L)/(CH.W-CH.L-CH.R)*20))),px=CH.X(CH.xs[i]);
  $('#cross').innerHTML=`<line x1="${px}" x2="${px}" y1="${CH.T}" y2="${CH.H-CH.B}" stroke="#8d7a7c"/>`+CH.ser.map(a=>`<circle cx="${px}" cy="${CH.Y(a.y[i])}" r="4.5" fill="${COL[a.s.col]}" stroke="#161112" stroke-width="2"/>`).join('');
  tip.hidden=false;tip.innerHTML=`<b>${CH.xs[i]} defense</b>`+CH.ser.slice().sort((a,b)=>b.y[i]-a.y[i]).map(a=>`<div><i class="dot" style="background:${COL[a.s.col]}"></i>${h(a.s.name)}<b>${N(a.y[i])}</b></div>`).join('');
  tip.style.left=(px>CH.W/2?Math.max(0,px-tip.offsetWidth-14):Math.min(px+14,CH.W-tip.offsetWidth))+'px'});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(D&&S.tab==='calc')results()},120)});
const routes={calc:'calculator',realm:'realm',gloss:'glossary',scale:'scaling',arts:'enchanting',puzzle:'shatters',downloads:'downloads',about:'about'};
function hash(){
  const k=location.hash.slice(1).toLowerCase(),tab=Object.keys(routes).find(t=>routes[t]===k);
  if(tab){S.tab=tab;return}
  const c=D.classes.find(c=>c.n.toLowerCase()===k);
  if(c){S.cls=c.n;S.tab='guide'}
}
addEventListener('hashchange',()=>{if(D){hash();show(S.tab)}});
function valid(o){return o&&o.ver===D.ver&&Array.isArray(o.sets)&&o.sets.every(s=>E.cls(s.cls)&&s.gear.length===4)}
async function boot(){
  try{D=window.BUILD_DATA||await fetch('data.json').then(r=>{if(!r.ok)throw r.status;return r.json()})}catch(e){$('#loading').textContent='The game data didn’t load. Reload the page to try again.';return}
  E=makeEngine(D);D.weapon=new Set(['STAFF','SWORD','DAGGER','WAND','BOW','KATANA','DUALBLADE','SPELLBLADE','TACHI','MORNINGSTAR','FLAIL','LONGBOW','ARMOR','RING','ABILITY']);document.documentElement.style.setProperty('--mobs',`url("${window.BUILD_MOBS||new URL('mobs.png',document.baseURI)}")`);document.documentElement.style.setProperty('--sheet',`url("${window.BUILD_SHEET||new URL('sprites.png',document.baseURI)}")`);
  let o=null;try{o=JSON.parse(localStorage.getItem('rotmg-build-lab'))}catch(e){}
  if(valid(o))S={...S,...o};else{for(const [c,n] of [['Wizard','Full Attack'],['Ninja','Attack & Dex'],['Necromancer','Attack']]){const b=D.builds.find(b=>b.c===c&&b.n.startsWith(n));if(b)addSet({...E.fromBuild(b)})}S.sel=0}
  S.ver=D.ver;hash();const l=$('#logo');l.outerHTML=sp(D.classes.find(c=>c.n==='Wizard').x,28);show(S.tab);
}
boot();
}
