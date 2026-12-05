// MATTJNO Studio : le tableau de bord. Aucune donnée ici, tout vient de /studio/api après connexion.
const DATA={mes_matchs:[]};
const dash=(()=>{const calcs={},dessins={};const P={periode:30,sport:'',comp:'',trajet:180,clubs:false,miens:false,mois:'',jour:''};
  const run=n=>document.querySelectorAll('[data-draw="'+n+'"]').forEach(e=>{if(e.closest('[hidden]'))return;try{dessins[n](e)}catch(x){console.error(n,x)}});
  const tout=()=>Object.keys(dessins).forEach(run);
  return {colors:['#2a78d6','#e8663d','#1baf7a','#8a63d2','#b98a00'],tout,params:()=>P,setParams(o){Object.assign(P,o);tout()},calc(i,o){calcs[i]=o},
    data(i){if(calcs[i])return calcs[i].inputs.every(x=>DATA[x])?{status:'ok',data:calcs[i].fn(...calcs[i].inputs.map(x=>DATA[x]))}:{status:'loading'};return DATA[i]?{status:'ok',data:DATA[i]}:{status:'loading'}},
    draw(n,f){if(f)dessins[n]=f;run(n)}}})();
function dire(t){const p=document.getElementById('message');p.textContent=t;p.hidden=!t}
async function api(nom,corps){try{const r=await fetch('/studio/api/'+nom,corps?{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(corps)}:{});if(r.status===401){location.reload();return {ok:false,erreur:'session terminée'}}const d=await r.json();return r.ok?{ok:true,d}:{ok:false,erreur:d.erreur||'erreur'}}catch{return {ok:false,erreur:'pas de connexion'}}}
function poser(id,etat){DATA.mes_matchs=DATA.mes_matchs.filter(x=>x.id!==id);if(etat)DATA.mes_matchs.push({id,etat});dash.tout()}
function telecharger(nom,texte){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+texte],{type:'text/csv'}));a.download=nom;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
async function charger(){const [a,b]=await Promise.all([api('donnees'),api('choix')]);
  if(!a.ok||!b.ok){dire('Les données n’ont pas pu être chargées : '+(a.erreur||b.erreur));return}
  DATA.mes_matchs=Object.entries(b.d).map(([id,etat])=>({id,etat}));
  if(a.d.jeux){Object.assign(DATA,a.d.jeux);document.getElementById('maj').textContent='Relevé du '+new Date(a.d.maj.slice(0,10)+'T12:00:00Z').toLocaleDateString('fr-FR',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'});dire('')}else dire('Aucun relevé pour l’instant : importe le fichier de données.');
  dash.tout();direct()}
const IG_IMPORT={};
async function direct(frais){const etat=document.getElementById('ig-etat'),b=document.getElementById('ig-frais');etat.textContent=frais?'Actualisation…':'';
  const r=await fetch('/studio/api/instagram'+(frais?'?frais=1':'')).then(async x=>({s:x.status,d:await x.json().catch(()=>({}))})).catch(()=>({s:0,d:{}}));
  if(r.s===401){location.reload();return}
  if(r.s===503){etat.textContent='Instagram : relevé importé. Le direct arrive quand la clé Instagram est posée.';return}
  if(r.s!==200||!r.d.jeux){etat.textContent='Instagram ne répond pas : relevé importé affiché. '+(r.d.erreur||'');b.hidden=false;return}
  // Direct seul : tout Instagram vient de l'API. Heures cachées si Instagram ne les fournit pas.
  ['ig_compte','ig_posts','ig_heures'].forEach(k=>{if(!(k in IG_IMPORT))IG_IMPORT[k]=DATA[k];DATA[k]=r.d.jeux[k]||null});
  $$('#ig-heures,#fait-heures',e=>{e.hidden=!DATA.ig_heures});
  // Sport ou titre que la légende n'a pas permis de trouver : repris du relevé importé, même jour
  const avant=IG_IMPORT.ig_posts||[];DATA.ig_posts=DATA.ig_posts.map(p=>{if(p.sport!=='Autre')return p;const v=avant.find(x=>x.date===p.date);return v?{...p,sport:v.sport,titre:p.titre.startsWith('Publication du')?v.titre:p.titre}:p});
  const h=new Date(r.d.maj).toLocaleString('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  etat.textContent=`Instagram en direct${r.d.compte?' (@'+r.d.compte+')':''}, relevé du ${h}.${r.d.alerte?' '+r.d.alerte:''}`;b.hidden=false;dash.tout()}
document.getElementById('ig-frais').addEventListener('click',()=>direct(true));
document.getElementById('import').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let j;try{j=JSON.parse(await f.text())}catch{dire('Ce fichier n’est pas lisible.');return}dire('Import en cours…');const r=await api('donnees',j);if(r.ok)await charger();else dire(r.erreur)});
const SP=['Football','Basket','Handball','Hockey','Football US'];
const col=s=>{const i=SP.indexOf(s);return i<0?'var(--cds-chart-muted)':dash.colors[i]};
const nf=n=>n==null||n===''?'—':Number(n).toLocaleString('fr-FR');
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const today=iso(new Date());
const plus=(n)=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
const jourFr=(s,o)=>new Date(s+'T12:00:00Z').toLocaleDateString('fr-FR',{timeZone:'UTC',...(o||{weekday:'long',day:'numeric',month:'long'})});
const $=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const $$=(q,f)=>document.querySelectorAll(q).forEach(f);
/* --- calculs --- */
dash.calc('ig_sport',{title:'Instagram par sport',description:'Médiane des vues et des interactions, total des abonnés gagnés, publications des 12 derniers mois',inputs:['ig_posts'],fn:(posts)=>{const med=a=>{const s=a.filter(x=>x!=null).sort((x,y)=>x-y),m=s.length>>1;return !s.length?null:s.length%2?s[m]:Math.round((s[m-1]+s[m])/2)};const g={};posts.forEach(p=>(g[p.sport]=g[p.sport]||[]).push(p));return Object.entries(g).map(([sport,l])=>({sport,posts:l.length,mediane:med(l.map(p=>p.vues)),interactions:med(l.map(p=>p.interactions)),abonnes:l.reduce((s,p)=>s+(p.abonnes_gagnes||0),0)})).sort((a,b)=>b.mediane-a.mediane)}});
dash.calc('ig_format',{title:'Instagram par format',description:'Médiane des vues et des interactions, total des abonnés gagnés, publications des 12 derniers mois',inputs:['ig_posts'],fn:(posts)=>{const med=a=>{const s=a.filter(x=>x!=null).sort((x,y)=>x-y),m=s.length>>1;return !s.length?null:s.length%2?s[m]:Math.round((s[m-1]+s[m])/2)};const g={};posts.forEach(p=>(g[p.format]=g[p.format]||[]).push(p));return Object.entries(g).map(([format,l])=>({format,posts:l.length,mediane:med(l.map(p=>p.vues)),interactions:med(l.map(p=>p.interactions)),abonnes:l.reduce((s,p)=>s+(p.abonnes_gagnes||0),0)})).sort((a,b)=>b.mediane-a.mediane)}});
dash.calc('ig_total',{title:'Enregistrements, 12 mois',description:'Nombre de publications et somme des enregistrements',inputs:['ig_posts'],fn:(posts)=>[{posts:posts.length,enregistrements:posts.reduce((s,p)=>s+(p.enregistrements||0),0)}]});
// Viral : au moins 3 fois les vues de la publication médiane, ou plus de personnes touchées que d'abonnés
const SEUIL_VIRAL=3;
const mediane=a=>{const s=a.filter(x=>x!=null).sort((x,y)=>x-y),m=s.length>>1;return !s.length?null:s.length%2?s[m]:(s[m-1]+s[m])/2};
const fr1=v=>(Math.round(10*v)/10).toLocaleString('fr-FR');
dash.calc('ig_viraux',{title:'Posts viraux',description:'Publications à 3 fois la médiane des vues ou plus, ou qui touchent plus de personnes que tu n’as d’abonnés',inputs:['ig_posts','ig_compte'],fn:(posts,compte)=>{
  const v=posts.filter(p=>p.vues!=null),mv=mediane(v.map(p=>p.vues)),ab=(compte.find(r=>r.periode===30)||{}).abonnes||null;
  const taux=p=>p.touches&&p.partages!=null?100*p.partages/p.touches:null,tm=mediane(v.map(taux));
  return v.map(p=>({...p,fois:mv?p.vues/mv:null,hors:ab&&p.touches!=null?p.touches/ab:null,taux:taux(p),taux_med:tm})).filter(p=>(p.fois!=null&&p.fois>=SEUIL_VIRAL)||(p.hors!=null&&p.hors>1)).sort((a,b)=>b.fois-a.fois)}});
dash.calc('ig_pic',{title:'Heure de pointe',description:'Heure où le plus d’abonnés sont actifs, heure de Paris',inputs:['ig_heures'],fn:(heures)=>heures.slice().sort((a,b)=>b.abonnes_actifs-a.abonnes_actifs).slice(0,1)});
dash.calc('kd_total',{title:'Total des albums de match',description:'Somme des vues des liens, hors albums privés',inputs:['kd_liens'],fn:(liens)=>{const l=liens.filter(x=>x.sport!=='Privé'),s=k=>l.reduce((t,x)=>t+x[k],0);return [{vues30:s('vues30'),vues90:s('vues90'),vues180:s('vues180')}]}});
dash.calc('kd_top',{title:'Album le plus vu',description:'Album de match le plus vu sur 30 jours',inputs:['kd_liens'],fn:(liens)=>liens.filter(x=>x.sport!=='Privé').sort((a,b)=>b.vues30-a.vues30).slice(0,1)});
dash.calc('idees_matchs',{title:'Prochaine occasion par idée',description:'Prochain match d’un de tes clubs dans le sport de l’idée, à 3 heures ou moins',inputs:['idees','matchs'],fn:(idees,matchs)=>{const d=new Date(),a=new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);const pris={};return idees.map(i=>{const m=matchs.find(x=>x.club&&x.sport===i.sport&&x.trajet!=null&&x.trajet<=180&&x.date>a&&!pris[x.id]);if(m)pris[m.id]=1;return {format:i.format,affiche:m?m.affiche:'',date:m?m.date:'',ville:m?m.ville:''}})}});

/* --- outils de dessin --- */
const un=(name,id,f,fmt)=>dash.draw(name,el=>{const g=dash.data(id);if(g.status!=='loading')void 0;const r=g.status==='ok'&&g.data?f(g.data):null;el.textContent=r==null?'—':(fmt||nf)(r)});
const p30=d=>(d.find(r=>r.periode===30)||{});
un('t-vues','ig_compte',d=>p30(d).vues);un('t-abo','ig_compte',d=>p30(d).abonnes);
['t-alb','k-30'].forEach(n=>un(n,'kd_total',d=>d[0]&&d[0].vues30));un('k-90','kd_total',d=>d[0]&&d[0].vues90);un('k-180','kd_total',d=>d[0]&&d[0].vues180);
un('f-sport','ig_sport',d=>d[0]&&d[0].sport,String);un('f-sportv','ig_sport',d=>d[0]&&d[0].mediane);
un('f-nf','ig_compte',d=>(d.find(r=>r.periode===90)||{}).part_non_abonnes,v=>nf(v)+' %');
un('f-sv','ig_total',d=>d[0]&&d[0].enregistrements);un('f-n','ig_total',d=>d[0]&&d[0].posts);un('f-h','ig_pic',d=>d[0]&&d[0].heure,String);
un('f-viral','ig_viraux',d=>d.length?`${d[0].titre}, ${d[0].fois!=null?fr1(d[0].fois)+' fois tes vues habituelles':'au-delà de tes abonnés'}`:'aucun sur 12 mois',String);
un('f-al','kd_top',d=>d[0]&&d[0].album,String);un('f-alv','kd_top',d=>d[0]&&d[0].uniques30);
const attente=(el,g)=>{if(g.status!=='loading')void 0;if(g.status==='ok'&&g.data)return false;el.replaceChildren($('span','mj-note',g.status==='error'?'Ces données n’ont pas pu être chargées.':'—'));return true};
function tip(box){const t=$('div','mj-tip');t.hidden=true;box.append(t);return {show(x,y,lines){t.replaceChildren(...lines.map((l,i)=>{const d=$('div','',l);if(i)d.style.color='var(--cds-text-secondary)';return d}));t.hidden=false;const w=box.clientWidth,tw=t.offsetWidth;t.style.left=Math.max(0,Math.min(w-tw,x-tw/2))+'px';t.style.top=Math.max(0,y-t.offsetHeight-8)+'px'},hide(){t.hidden=true}}}
function colonnes(el,rows,{x,y,lab,tick,lines,color,aria,ref}){
  el.replaceChildren();const W=el.clientWidth||320,H=220,m={t:14,r:6,b:24,l:44};
  const svg=d3.select(el).append('svg').attr('width',W).attr('height',H).attr('role','img').attr('aria-label',aria);
  const X=d3.scaleBand().domain(rows.map(x)).range([m.l,W-m.r]).padding(.25),Y=d3.scaleLinear().domain([0,Math.max(d3.max(rows,y)||1,ref?ref.v:0)]).nice(4).range([H-m.b,m.t]);
  const entier=v=>Number.isInteger(v);
  const g=svg.append('g');Y.ticks(4).filter(entier).forEach(v=>{g.append('line').attr('x1',m.l).attr('x2',W-m.r).attr('y1',Y(v)).attr('y2',Y(v)).style('stroke','var(--cds-chart-grid)');const tx=svg.append('g').attr('class','mj-axis').append('text').attr('x',m.l-6).attr('y',Y(v)+4).attr('text-anchor','end').text(v>=1000?(v/1000).toLocaleString('fr-FR')+' k':v)});
  const bw=Math.min(X.bandwidth(),26);
  svg.append('g').selectAll('path').data(rows).join('path').attr('d',r=>{const x0=X(x(r))+(X.bandwidth()-bw)/2,y0=Y(y(r)),b=H-m.b,k=Math.min(4,bw/2,b-y0);return b-y0<=0?'':`M${x0},${b}V${y0+k}Q${x0},${y0} ${x0+k},${y0}H${x0+bw-k}Q${x0+bw},${y0} ${x0+bw},${y0+k}V${b}Z`}).style('fill',color);
  if(ref){svg.append('line').attr('x1',m.l).attr('x2',W-m.r).attr('y1',Y(ref.v)).attr('y2',Y(ref.v)).attr('stroke-dasharray','4 4').style('stroke','var(--color-fg-muted)');svg.append('g').attr('class','mj-axis').append('text').attr('x',W-m.r).attr('y',Y(ref.v)-5).attr('text-anchor','end').text(ref.lab)}
  const pas=Math.max(1,Math.ceil(rows.length*tick/(W-m.l-m.r)));
  const ax=svg.append('g').attr('class','mj-axis');rows.forEach((r,i)=>{if(i%pas===0&&X(x(r))+X.bandwidth()/2<W-tick/2+6)ax.append('text').attr('x',X(x(r))+X.bandwidth()/2).attr('y',H-6).attr('text-anchor','middle').text(lab(r))});
  const t=tip(el);
  svg.append('g').selectAll('rect').data(rows).join('rect').attr('x',r=>X(x(r))-X.step()*.12).attr('y',0).attr('width',X.step()).attr('height',H-m.b).style('fill','transparent').on('pointerenter pointermove pointerdown',(e,r)=>t.show(X(x(r))+X.bandwidth()/2,Y(y(r)),lines(r))).on('pointerleave',()=>t.hide());
}
function barres(el,rows,id,key,val,c){el.replaceChildren();const max=d3.max(rows,r=>r[val])||1;rows.forEach((r,i)=>{const b=$('div','mj-bar');b.append($('span','',r[key]));const v=$('b','',nf(r[val]));b.append(v);const t=$('i');t.style.width=(100*r[val]/max)+'%';t.style.background=c||dash.colors[0];b.append(t);el.append(b)});if(!rows.length)el.append($('span','mj-note','Rien à afficher pour l’instant.'))}
dash.draw('legende',el=>el.replaceChildren(...SP.map(s=>{const l=$('span');const d=$('i','mj-dot');d.style.background=col(s);l.append(d,s);return l})));

/* --- Instagram --- */
dash.draw('ig-tuiles',el=>{const g=dash.data('ig_compte');if(attente(el,g))return;const per=dash.params().periode||30;
  const T=[['vues','Vues'],['spectateurs','Personnes touchées'],['part_non_abonnes','Vues de non-abonnés'],['interactions','Interactions'],['comptes_engages','Comptes engagés'],['clics_lien','Clics vers le site']];
  const r=g.data.find(x=>x.periode===per)||{};el.replaceChildren(...T.map(([k,l])=>{const c=$('div','mj-card mj-tile');c.append($('small','',l));const b=$('b','',k==='part_non_abonnes'?nf(r[k])+' %':nf(r[k]));c.append(b);return c}))});
dash.draw('ig-chrono',el=>{const g=dash.data('ig_posts');if(attente(el,g))return;const rows=g.data.slice().sort((a,b)=>a.date<b.date?-1:1);const mv=mediane(rows.map(r=>r.vues));
  colonnes(el,rows,{x:r=>r.id,y:r=>r.vues,lab:r=>jourFr(r.date,{day:'numeric',month:'short'}),tick:56,color:r=>col(r.sport),aria:'Vues de chaque publication Instagram des 12 derniers mois, par date et par sport, avec le seuil viral',ref:mv?{v:SEUIL_VIRAL*mv,lab:`Seuil viral : ${SEUIL_VIRAL} fois ta médiane`}:null,
    lines:r=>[`${nf(r.vues)} vues${mv&&r.vues!=null?` (${fr1(r.vues/mv)} fois ta médiane)`:''}`,r.titre,`${r.sport}, ${r.format.toLowerCase()}, ${jourFr(r.date)}`,`${nf(r.jaime)} j’aime, ${nf(r.partages)} partages, ${nf(r.enregistrements)} enregistrements, +${nf(r.abonnes_gagnes)} abonnés`]})});
dash.draw('viraux',el=>{const g=dash.data('ig_viraux');if(attente(el,g))return;el.replaceChildren();
  if(!g.data.length){el.append($('span','mj-note','Aucun post viral sur les 12 derniers mois avec ces critères.'));return}
  g.data.forEach(p=>{const r=$('div','mj-m mj-vir');r.append($('span','h',p.fois!=null?'×'+fr1(p.fois):'—'));const a=$('div','a');const l=$('span');const d=$('i','mj-dot');d.style.background=col(p.sport);l.append(d);
    if(p.lien&&/^https:\/\/(www\.)?instagram\.com\//.test(p.lien)){const k=$('a','',p.titre);k.href=p.lien;k.target='_blank';k.rel='noopener noreferrer';l.append(k)}else l.append(p.titre);
    a.append(l,$('span','s',[`${nf(p.vues)} vues`,p.hors!=null?`touché ${fr1(p.hors)} fois ton nombre d’abonnés`:'',p.taux!=null?`${fr1(p.taux)} % de partages${p.taux_med!=null?` (médiane ${fr1(p.taux_med)} %)`:''}`:'',`${p.sport}, ${p.format.toLowerCase()}, ${jourFr(p.date,{day:'numeric',month:'short',year:'numeric'})}`].filter(Boolean).join(' · ')));r.append(a);el.append(r)})});
dash.draw('ig-heures',el=>{const g=dash.data('ig_heures');if(attente(el,g))return;const rows=g.data.slice().sort((a,b)=>a.heure-b.heure);colonnes(el,rows,{x:r=>r.heure,y:r=>r.abonnes_actifs,lab:r=>r.heure+' h',tick:34,color:()=>dash.colors[0],aria:'Abonnés actifs selon l’heure de Paris',lines:r=>[`${nf(r.abonnes_actifs)} abonnés actifs`,`vers ${r.heure} h, heure de Paris`]})});
const corps=(name,id,key,cols,tri)=>dash.draw(name,el=>{const g=dash.data(id);if(g.status!=='ok'||!g.data){el.replaceChildren();return}const rows=tri?g.data.slice().sort(tri):g.data;el.replaceChildren(...rows.map(r=>{const tr=$('tr');cols.forEach(([k,f])=>{const td=$('td');if(k===cols[0][0]&&r.sport&&SP.includes(r.sport)){const d=$('i','mj-dot');d.style.background=col(r.sport);td.append(d)}const v=(f||nf)(r[k]);if(k===cols[0][0]&&r.lien&&/^https:\/\/(www\.)?instagram\.com\//.test(r.lien)){const l=$('a','',v);l.href=r.lien;l.target='_blank';l.rel='noopener noreferrer';td.append(l)}else td.append(v);tr.append(td)});return tr}))});
corps('tb-sport','ig_sport','sport',[['sport',String],['posts'],['mediane'],['interactions'],['abonnes']]);
corps('tb-format','ig_format','format',[['format',String],['posts'],['mediane'],['interactions'],['abonnes']]);
corps('tb-posts','ig_posts','id',[['titre',String],['date',d=>jourFr(d,{day:'numeric',month:'short'})],['vues'],['jaime'],['commentaires'],['partages'],['enregistrements'],['abonnes_gagnes']],(a,b)=>b.vues-a.vues);
$$('[data-per]',b=>b.addEventListener('click',()=>{$$('[data-per]',x=>x.classList.toggle('is-on',x===b));dash.setParams({periode:Number(b.dataset.per)})}));

/* --- Tendances --- */
dash.draw('tend',el=>{const g=dash.data('tend_formats');if(attente(el,g))return;barres(el,g.data,'tend_formats','format','vignettes')});
dash.draw('idees',el=>{const g=dash.data('idees'),m=dash.data('idees_matchs');if(attente(el,g))return;el.replaceChildren(...g.data.map(i=>{const c=$('div','mj-card');const h=$('h3');const d=$('i','mj-dot');d.style.background=col(i.sport);h.append(d,i.titre);c.append(h,$('p','',i.texte));const o=m.status==='ok'&&m.data?m.data.find(x=>x.format===i.format):null;c.append($('p','mj-note',o&&o.affiche?`${jourFr(o.date,{weekday:'short',day:'numeric',month:'short'})} : ${o.affiche}, ${o.ville}`:'Pas de match proche connu'));return c}))});

/* --- Planning --- */
const etats=()=>{const g=dash.data('mes_matchs');const o={};(g.status==='ok'?g.data:[]).forEach(r=>{if(r.etat)o[r.id]=r.etat});return o};
const SUITE={'' :'repere',repere:'couvre',couvre:''},NOM={'':'Retenir',repere:'Repéré',couvre:'Accrédité'};
async function choisir(m,e){const {etat:avant}=DATA.mes_matchs.find(x=>x.id===m.id)||{};poser(m.id,e);const r=await api('choix',{id:m.id,etat:e});if(!r.ok)poser(m.id,avant||'');dire(r.ok?'':'Ce choix n’a pas pu être enregistré : '+r.erreur)}
function ligne(m,et){const r=$('div','mj-m');const mark=e=>e;
  r.append(mark($('span','h',m.heure||'–'),'heure'));const a=$('div','a');const l=$('span');const d=$('i','mj-dot');d.style.background=col(m.sport);l.append(d,mark($('span','',m.affiche),'affiche'));
  const s=$('span','s');const tj=m.trajet==null?'':`${m.trajet>=60?Math.floor(m.trajet/60)+' h '+(m.trajet%60?String(m.trajet%60).padStart(2,'0'):''):m.trajet+' min'} en ${m.mode}`.replace(/ +/g,' ');
  s.textContent=[m.comp+(m.tour&&m.tour!==m.affiche?', '+m.tour:''),m.salle||m.ville,tj,m.statut==='à confirmer'?'à confirmer':''].filter(Boolean).join(' · ');
  a.append(l,s);r.append(a);const e=et[m.id]||'';const b=$('button','mj-st '+(e==='repere'?'r':e==='couvre'?'c':''),NOM[e]);b.setAttribute('aria-label',`${NOM[e]} : ${m.affiche}`);b.onclick=()=>choisir(m,SUITE[e]);r.append(b);return r}
function jours(el,rows,et){el.replaceChildren();let j='';rows.forEach(m=>{if(m.date!==j){j=m.date;el.append($('div','mj-day',jourFr(j)))}el.append(ligne(m,et))})}
const filtre=(d,et)=>{const p=dash.params();return d.filter(m=>m.date>=today&&(!p.sport||m.sport===p.sport)&&(!p.comp||m.comp===p.comp)&&(p.miens?et[m.id]:((p.trajet>=9999||(m.trajet!=null&&m.trajet<=p.trajet))&&(!p.clubs||m.club))))};
dash.draw('prochains',el=>{const g=dash.data('matchs');if(attente(el,g))return;const et=etats();const r=g.data.filter(m=>m.date>=today&&m.club&&m.trajet!=null&&m.trajet<=180).slice(0,9);jours(el,r,et);if(!r.length)el.append($('span','mj-note','Aucun match à venir.'))});
dash.draw('comp',sel=>{const g=dash.data('matchs'),p=dash.params();const c=g.status==='ok'?[...new Set(g.data.filter(m=>!p.sport||m.sport===p.sport).map(m=>m.comp))].sort((a,b)=>a.localeCompare(b,'fr')):[];sel.replaceChildren(new Option('Toutes les compétitions',''),...c.map(x=>new Option(x)));sel.value=p.comp||'';sel.onchange=()=>dash.setParams({comp:sel.value,jour:''})});
$$('select[data-f="sport"]',s=>s.addEventListener('change',()=>dash.setParams({sport:s.value,comp:'',jour:''})));
$$('select[data-f="trajet"]',s=>s.addEventListener('change',()=>dash.setParams({trajet:Number(s.value),jour:''})));
$$('input[data-f]',c=>c.addEventListener('change',()=>dash.setParams({[c.dataset.f]:c.checked,jour:''})));
const moisVu=()=>dash.params().mois||today.slice(0,7);
$$('[data-mois]',b=>b.addEventListener('click',()=>{const [y,m]=moisVu().split('-').map(Number);const d=new Date(y,m-1+Number(b.dataset.mois),1);const s=iso(d).slice(0,7);if(s>=today.slice(0,7)&&s<='2027-08')dash.setParams({mois:s,jour:''})}));
dash.draw('mois',el=>{el.textContent=jourFr(moisVu()+'-01',{month:'long',year:'numeric'})});
dash.draw('cal',el=>{const g=dash.data('matchs');if(attente(el,g))return;const et=etats(),mo=moisVu(),sel=dash.params().jour;const par=d3.group(filtre(g.data,et).filter(m=>m.date.startsWith(mo)),m=>m.date);
  const [y,m]=mo.split('-').map(Number),n=new Date(y,m,0).getDate(),dec=(new Date(y,m-1,1).getDay()+6)%7;el.replaceChildren(...['L','M','M','J','V','S','D'].map(w=>$('div','w',w)));for(let i=0;i<dec;i++)el.append($('div'));
  for(let j=1;j<=n;j++){const d=`${mo}-${String(j).padStart(2,'0')}`,l=par.get(d)||[];const b=$('button',(sel===d?'is-on ':'')+(l.some(x=>et[x.id])?'is-star':''));b.disabled=!l.length;b.setAttribute('aria-label',`${jourFr(d)}, ${l.length} matchs`);b.append($('span','n',l.length?`${j} (${l.length})`:String(j)));const ds=$('span','ds');SP.filter(s=>l.some(x=>x.sport===s)).forEach(s=>{const k=$('i','mj-dot');k.style.background=col(s);ds.append(k)});b.append(ds);b.onclick=()=>{limite=40;dash.setParams({jour:sel===d?'':d})};el.append(b)}});
let limite=40;
const vus=()=>{const g=dash.data('matchs');if(g.status!=='ok')return [];const p=dash.params(),et=etats();return filtre(g.data,et).filter(m=>p.jour?m.date===p.jour:p.miens||m.date>=moisVu()+'-01')};
dash.draw('liste-titre',el=>{const p=dash.params();el.textContent=p.jour?jourFr(p.jour):p.miens?'Mes matchs retenus':'À venir'});
dash.draw('liste',el=>{const g=dash.data('matchs');if(attente(el,g))return;const r=vus();jours(el,r.slice(0,limite),etats());if(!r.length)el.append($('span','mj-note',dash.params().miens?'Aucun match retenu. Touche « Retenir » sur un match pour le garder ici.':'Aucun match avec ces filtres.'));if(r.length>limite){const b=$('button','mj-btn','Afficher la suite');b.style.marginTop='12px';b.onclick=()=>{limite+=40;dash.draw('liste')};el.append(b)}});
$$('[data-export]',b=>b.addEventListener('click',async()=>{let ok=true;try{const g=dash.data('matchs'),et=etats();const L=g.data.filter(m=>et[m.id]&&m.date>=today);const q=x=>'"'+String(x).replace(/"/g,'""')+'"',us=d=>{const [y,m,j]=d.split('-');return `${m}/${j}/${y}`};
  const lignes=L.map(m=>{let f=m.date,hf='';if(m.heure){const x=new Date(m.date+'T'+m.heure);x.setHours(x.getHours()+2);f=iso(x);hf=String(x.getHours()).padStart(2,'0')+':'+String(x.getMinutes()).padStart(2,'0')}return [`${m.affiche} (${m.comp})`,us(m.date),m.heure||'',us(f),hf,m.heure?'False':'True',[m.salle,m.ville].filter(Boolean).join(', '),`${NOM[et[m.id]]}, ${m.statut}`].map(q).join(',')});
  telecharger('mattjno-matchs.csv',['Subject,Start Date,Start Time,End Date,End Time,All Day Event,Location,Description',...lignes].join('\r\n'))}catch(e){ok=false}dire(ok?'':'L’export a échoué.')}));

/* --- Albums, site --- */
dash.draw('stock',el=>{const g=dash.data('kd_stockage');if(attente(el,g))return;const tot=d3.sum(g.data,r=>r.go);const c=[dash.colors[0],dash.colors[1],dash.colors[2],'var(--color-border-line)'];const b=$('div','mj-stack');const l=$('div','mj-legend');l.style.marginTop='10px';g.data.forEach((r,i)=>{const s=$('i');s.style.cssText=`width:${100*r.go/tot}%;background:${c[i]};min-width:2px`;b.append(s);const k=$('span');const d=$('i','mj-dot');d.style.background=c[i];const v=$('b','',r.go.toLocaleString('fr-FR')+' Go');k.append(d,r.type+' ',v);l.append(k)});el.replaceChildren(b,l)});
corps('tb-liens','kd_liens','album',[['album',String],['vues30'],['uniques30'],['vues90'],['uniques90'],['vues180']],(a,b)=>b.vues30-a.vues30||b.vues90-a.vues90||b.vues180-a.vues180);
/* --- onglets --- */
function ouvrir(id){if(![...document.querySelectorAll('.mj-sec')].some(s=>s.id===id))return;$$('.mj-sec',s=>{s.hidden=s.id!==id});$$('.mj-tab',b=>b.classList.toggle('is-on',b.dataset.tab===id));history.replaceState(null,'','#'+id);dash.tout();window.scrollTo(0,0)}
$$('.mj-tab',b=>b.addEventListener('click',()=>ouvrir(b.dataset.tab)));
const depart=location.hash.slice(1);if(depart)ouvrir(depart);
charger();
let avant='apercu';window.addEventListener('beforeprint',()=>{document.querySelectorAll('.mj-sec').forEach(s=>{if(!s.hidden&&document.querySelectorAll('.mj-sec:not([hidden])').length===1)avant=s.id});$$('.mj-sec',s=>{s.hidden=false})});window.addEventListener('afterprint',()=>ouvrir(avant));
