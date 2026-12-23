// ── Tab «Gráficos» (solo d2, 2026-12-11, a pedido) ─────────────────────────────────────────────────────────────────────────────
// Evolución apuesta por apuesta (P&L, ROI o acierto acumulados) de todo lo que se apuesta en el d2: PICK (H1–H7), REMATE R1, A PUERTA S1 y
// CÓRNERS K1 (hipotética, NO se apuesta: sale del watchlist con la misma regla que S1, ver _remRenderResumen). Filtros por familia, subtipo, mercado,
// liga, lado, favorito y banda de cuota; las líneas se pueden agrupar por cualquiera de esas dimensiones. Solo medición: no cambia ninguna apuesta.
// Usa de index.html: _DATA, _remLineas, _remUna, _hipTabla, _hipFila (todas globales).
(function(G){
'use strict';
const PAL=['#378add','#e24b4a','#3b9d4a','#e08a1e','#8b5cf6','#14b8a6','#d946ef','#a16207','#64748b','#ec4899','#0ea5e9','#84cc16','#f97316','#6366f1'];
const GF={fam:new Set(),sub:new Set(),mer:new Set(),liga:new Set(),lado:new Set(),rol:new Set(),cuo:new Set(),
  by:'sub',met:'pl',x:'id',tot:true,hidden:new Set(),col:{}};
const DIMS=[['fam','Familia'],['sub','Subtipo'],['mer','Mercado'],['liga','Liga'],['lado','Lado'],['rol','Favorito'],['cuo','Banda de cuota']];
const POR=[['sub','Subtipo (H1…H7, R1, S1, K1)'],['fam','Familia'],['mer','Mercado'],['liga','Liga'],['lado','Lado'],['rol','Favorito / desfavorecido'],['cuo','Banda de cuota'],['all','Todo junto (una línea)']];
const HSUB={H1:'Over 1.5',H2:'Over 2.5',H3:'Over 3.5',H4:'BTTS',H5a:'Under 3.5',H5b:'Under 2.5',H6:'DO favorito',H7:'Hándicap'};
const MERC={over15:'Over 1.5',over25:'Over 2.5',over35:'Over 3.5',over45:'Over 4.5',under25:'Under 2.5',under35:'Under 3.5',under45:'Under 4.5',btts:'BTTS',
  do1x:'Doble oportunidad',dox2:'Doble oportunidad',hcp2_des:'Hándicap +2',hcp3_des:'Hándicap +3',over05_local:'Over 0.5 equipo',over05_visit:'Over 0.5 equipo'};
const LIGAS={D1:'Bundesliga',E0:'Premier',F1:'Ligue 1',I1:'Serie A',SP1:'LaLiga'};
const ORD={fam:['PICK','REMATE','A PUERTA','CÓRNERS K1'],cuo:['1.25–1.50','1.50–2.00','2.00–3.00','3.00 o más'],lado:['Local','Visita','—'],rol:['Favorito','Desfavorecido','—']};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const banda=c=>c<1.5?'1.25–1.50':c<2?'1.50–2.00':c<3?'2.00–3.00':'3.00 o más';
const f1=(v,d)=>(v>=0?'+':'')+v.toFixed(d==null?2:d);

// ── Registros: una fila por apuesta cerrada (PICK, REMATE, A PUERTA) y por línea K1 cerrada ──
function registros(){
  const R=[], info={}; let seq=0;
  const D=_DATA.slice().sort((a,b)=>(+a.id)-(+b.id));
  D.forEach(p=>{ info[+p.id]=p; });
  const base=(p,o)=>{ const w=o.win; const u=(o.pl!=null&&isFinite(o.pl))?+o.pl:(w?o.cuota-1:-1);
    return Object.assign({id:+p.id,seq:seq++,liga:LIGAS[p.liga]||p.liga,fecha:p.fecha,partido:p.partido,cuota:o.cuota,win:w,u,cuo:banda(o.cuota)},o); };
  D.forEach(p=>(p.apuestas||[]).forEach(a=>{
    if(a.estado!=='GANADA'&&a.estado!=='PERDIDA') return;
    const win=a.estado==='GANADA', cuota=+a.cuota; if(!(cuota>0)) return;
    if(a.tipo==='PICK'){
      const h=a.hipotesis||'—', lado=a.mercado==='do1x'?'Local':a.mercado==='dox2'?'Visita':'—';
      R.push(base(p,{fam:'PICK',sub:h+' · '+(HSUB[h]||'PICK'),mer:MERC[a.mercado]||a.etiqueta||a.mercado,lado,rol:'—',win,cuota,pl:a.pl,et:a.etiqueta}));
    } else if(a.tipo==='REMATE'||a.tipo==='PUERTA'){
      const lado=/^local/.test(a.mercado||'')?'Local':'Visita', rem=a.tipo==='REMATE';
      R.push(base(p,{fam:rem?'REMATE':'A PUERTA',sub:rem?'R1 · Remates':'S1 · A puerta',mer:rem?'Remates totales equipo':'Remates a puerta equipo',lado,
        rol:a.equipo_favorito===true?'Favorito':a.equipo_favorito===false?'Desfavorecido':'—',win,cuota,pl:a.pl,et:a.etiqueta}));
    }
  }));
  // Córners K1 (hipotética, no se apuesta): EV > 0, cuota >= 1.60, una línea por equipo y partido de mayor EV×P — igual que el resumen del tab Remates.
  try{
    const K=_remLineas('corners_equipo').filter(x=>x.ev>0&&x.cuota>=1.60);
    _remUna(K,x=>true,x=>x.ev*x.prob).sort((a,b)=>a.id-b.id).forEach(x=>{
      const p=info[x.id]; if(!p) return;
      R.push(base(p,{fam:'CÓRNERS K1',sub:'K1 · Córners (hipotética)',mer:'Córners equipo',lado:x.lado==='local'?'Local':'Visita',rol:x.fav?'Favorito':'Desfavorecido',
        win:x.win,cuota:x.cuota,pl:null,et:x.et,hip:true}));
    });
  }catch(e){ /* sin datos de córners */ }
  R.sort((a,b)=>a.id-b.id||a.seq-b.seq);
  return R;
}

function pasa(r){ return DIMS.every(([k])=>!GF[k].size||GF[k].has(r[k])); }
function colorDe(key){ if(!(key in GF.col)) GF.col[key]=PAL[Object.keys(GF.col).length%PAL.length]; return GF.col[key]; }
function nice(lo,hi,n){
  const span=(hi-lo)||1, raw=span/n, mag=Math.pow(10,Math.floor(Math.log10(raw))), f=raw/mag, st=(f<1.5?1:f<3?2:f<7?5:10)*mag;
  const a=Math.floor(lo/st)*st, b=Math.ceil(hi/st)*st, t=[]; for(let v=a;v<=b+st*0.001;v+=st) t.push(+v.toFixed(6)); return t;
}
const sortOpc=(dim,vals)=>{ const o=ORD[dim]; return o?vals.slice().sort((a,b)=>o.indexOf(a)-o.indexOf(b)):vals.slice().sort((a,b)=>String(a).localeCompare(String(b),'es',{numeric:true})); };

// ── Series: {key,color,pts:[{x,y,r,n,bets}]} ──
function series(F,met,xmode){
  const gruposMap=new Map();
  F.forEach(r=>{ const k=GF.by==='all'?'Todo junto':r[GF.by]; if(!gruposMap.has(k)) gruposMap.set(k,[]); gruposMap.get(k).push(r); });
  const ids=[...new Set(F.map(r=>r.id))].sort((a,b)=>a-b), rank=new Map(ids.map((id,i)=>[id,i+1]));
  const calc=(lst)=>{
    const out=[]; let cum=0,w=0,n=0;
    const push=(x,bets)=>{ out.push({x,y:met==='pl'?cum:met==='roi'?cum/n*100:w/n*100,n,bets,cum}); };
    if(xmode==='n'){ lst.forEach(r=>{ n++; cum+=r.u; if(r.win) w++; push(n,[r]); }); }
    else{ let i=0; while(i<lst.length){ const id=lst[i].id, b=[]; while(i<lst.length&&lst[i].id===id){ const r=lst[i]; n++; cum+=r.u; if(r.win) w++; b.push(r); i++; } push(rank.get(id),b); } }
    if(met==='pl'&&out.length) out.unshift({x:xmode==='n'?0:0,y:0,n:0,bets:[],cum:0,ini:true});
    return out;
  };
  const S=[...gruposMap.entries()].map(([key,lst])=>({key,lst,pts:calc(lst),color:colorDe(key)}));
  S.sort((a,b)=>b.lst.length-a.lst.length);
  const tot=GF.tot&&GF.by!=='all'&&xmode==='id'?{key:'TOTAL de lo filtrado',lst:F,pts:calc(F),color:'var(--text)',dash:true}:null;
  return {S,tot,ids};
}

// ── Gráfico SVG ──
function dibujar(box,S,tot,met,xmode,ids){
  const vis=S.filter(s=>!GF.hidden.has(s.key)), todas=tot?[...vis,tot]:vis;
  if(!todas.length||!todas.some(s=>s.pts.length)){ box.innerHTML='<p class="empty">Sin apuestas cerradas con estos filtros.</p>'; return; }
  const W=1000,H=440,PL=58,PR=170,PT=14,PB=36, iW=W-PL-PR, iH=H-PT-PB;
  let xmax=1, ymin=0, ymax=0;
  todas.forEach(s=>s.pts.forEach(p=>{ if(p.x>xmax) xmax=p.x; if(p.y<ymin) ymin=p.y; if(p.y>ymax) ymax=p.y; }));
  if(met==='ac'){ ymin=Math.min(ymin,30); ymax=Math.max(ymax,70); }
  if(met!=='pl'&&!(met==='roi')) {}
  const yt=nice(ymin,ymax,6), y0=yt[0], y1=yt[yt.length-1];
  const sx=x=>PL+(xmax?x/xmax:0)*iW, sy=y=>PT+iH*(1-(y-y0)/((y1-y0)||1));
  const NS='http://www.w3.org/2000/svg', mk=(t,a)=>{ const e=document.createElementNS(NS,t); for(const k in a) e.setAttribute(k,a[k]); return e; };
  const svg=mk('svg',{viewBox:'0 0 '+W+' '+H,class:'chart',style:'width:100%;height:auto;display:block'});
  const unit=met==='pl'?'u':'%';
  yt.forEach(v=>{ svg.appendChild(mk('line',{x1:PL,x2:PL+iW,y1:sy(v),y2:sy(v),stroke:'var(--border)','stroke-width':v===0&&met!=='ac'?1.4:0.6,opacity:v===0&&met!=='ac'?0.9:0.6}));
    const t=mk('text',{x:PL-6,y:sy(v)+3.5,'text-anchor':'end','font-size':11,fill:'var(--text3)'}); t.textContent=(met==='pl'&&v>0?'+':'')+v+(met==='pl'?'':'%'); svg.appendChild(t); });
  const xt=nice(0,xmax,8).filter(v=>v>=0&&v<=xmax);
  xt.forEach(v=>{ const vv=Math.round(v); if(vv<0||vv>xmax) return; const t=mk('text',{x:sx(vv),y:H-PB+16,'text-anchor':'middle','font-size':11,fill:'var(--text3)'});
    t.textContent=xmode==='n'?vv:(vv>=1&&ids[vv-1]!=null?'#'+String(ids[vv-1]).padStart(3,'0'):''); svg.appendChild(t); });
  const xl=mk('text',{x:PL+iW/2,y:H-4,'text-anchor':'middle','font-size':11,fill:'var(--text3)'}); xl.textContent=xmode==='n'?'apuesta nº (cada línea cuenta las suyas)':'partido (id del tracker)'; svg.appendChild(xl);
  const yl=mk('text',{x:12,y:PT+iH/2,'text-anchor':'middle','font-size':11,fill:'var(--text3)',transform:'rotate(-90 12 '+(PT+iH/2)+')'});
  yl.textContent=met==='pl'?'P&L acumulado (u)':met==='roi'?'ROI acumulado':'Acierto acumulado'; svg.appendChild(yl);
  if(met==='ac'){ /* referencia 50 % */ }
  const todosPts=[];
  todas.forEach(s=>{
    const pts=s.pts.map(p=>sx(p.x)+','+sy(p.y)).join(' ');
    svg.appendChild(mk('polyline',{points:pts,fill:'none',stroke:s.color,'stroke-width':s.dash?2.2:1.8,'stroke-linejoin':'round','stroke-linecap':'round',
      'stroke-dasharray':s.dash?'6,4':'',opacity:s.dash?0.85:0.95}));
    s.pts.forEach(p=>{ if(!p.ini) todosPts.push({s,p,cx:sx(p.x),cy:sy(p.y)}); });
  });
  // etiquetas al final de cada línea, separadas para que no se pisen
  const ends=todas.filter(s=>s.pts.length).map(s=>{ const p=s.pts[s.pts.length-1]; return {s,p,y:sy(p.y)}; }).sort((a,b)=>a.y-b.y);
  for(let i=1;i<ends.length;i++) if(ends[i].y-ends[i-1].y<12) ends[i].y=ends[i-1].y+12;
  ends.forEach(e=>{ const t=mk('text',{x:PL+iW+8,y:e.y+3.5,'font-size':11,fill:e.s.color,'font-weight':e.s.dash?700:600});
    const nom=e.s.key.length>20?e.s.key.slice(0,19)+'…':e.s.key;
    t.textContent=nom+' '+(met==='pl'?f1(e.p.y,1)+'u':e.p.y.toFixed(met==='roi'?0:0)+'%'); svg.appendChild(t); });
  const guia=mk('line',{y1:PT,y2:PT+iH,stroke:'var(--text3)','stroke-width':1,'stroke-dasharray':'3,3',opacity:0,'pointer-events':'none'}); svg.appendChild(guia);
  const dot=mk('circle',{r:5,fill:'none','stroke-width':2,opacity:0,'pointer-events':'none'}); svg.appendChild(dot);
  box.innerHTML=''; const wrap=document.createElement('div'); wrap.style.cssText='position:relative'; wrap.appendChild(svg);
  const tip=document.createElement('div'); tip.style.cssText='position:absolute;display:none;pointer-events:none;background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:8px 10px;font-size:12px;line-height:1.45;box-shadow:0 2px 10px rgba(0,0,0,.18);max-width:340px;z-index:5';
  wrap.appendChild(tip); box.appendChild(wrap);
  svg.addEventListener('mousemove',ev=>{
    const rc=svg.getBoundingClientRect(), k=W/rc.width, mx=(ev.clientX-rc.left)*k, my=(ev.clientY-rc.top)*k;
    let best=null,bd=1e9; todosPts.forEach(q=>{ const d=(q.cx-mx)*(q.cx-mx)+(q.cy-my)*(q.cy-my)*0.35; if(d<bd){ bd=d; best=q; } });
    if(!best||bd>2500){ tip.style.display='none'; dot.setAttribute('opacity',0); guia.setAttribute('opacity',0); return; }
    const {s,p}=best;
    dot.setAttribute('cx',best.cx); dot.setAttribute('cy',best.cy); dot.setAttribute('stroke',s.color); dot.setAttribute('opacity',1);
    guia.setAttribute('x1',best.cx); guia.setAttribute('x2',best.cx); guia.setAttribute('opacity',0.5);
    const lin=p.bets.slice(0,6).map(r=>'<div>'+(r.win?'<span class="green">✓</span>':'<span class="red">✗</span>')+' '+esc(r.et||r.mer)+' @'+r.cuota.toFixed(2)+' <span style="color:var(--text3)">('+f1(r.u)+'u)</span></div>').join('')+(p.bets.length>6?'<div style="color:var(--text3)">… y '+(p.bets.length-6)+' más</div>':'');
    const b0=p.bets[0];
    tip.innerHTML='<div style="font-weight:700;color:'+s.color+'">'+esc(s.key)+'</div><div style="color:var(--text3)">'+(xmode==='n'?'apuesta nº '+p.n:'hasta el partido #'+String(b0.id).padStart(3,'0'))+' · #'+String(b0.id).padStart(3,'0')+' '+esc(b0.partido)+' · '+esc(b0.liga)+'</div>'+lin
      +'<div style="margin-top:3px;border-top:1px solid var(--border);padding-top:3px"><b>Acumulado:</b> '+f1(p.cum,2)+'u · ROI '+(p.n?f1(p.cum/p.n*100,1)+'%':'—')+' · '+p.n+' apuestas</div>';
    tip.style.display='block';
    const tw=tip.offsetWidth, left=best.cx/k+14, wr=wrap.clientWidth; tip.style.left=(left+tw>wr?Math.max(0,best.cx/k-tw-14):left)+'px'; tip.style.top=Math.max(0,best.cy/k-20)+'px';
  });
  svg.addEventListener('mouseleave',()=>{ tip.style.display='none'; dot.setAttribute('opacity',0); guia.setAttribute('opacity',0); });
}

// ── Página ──
function chips(dim,tit,R){
  const cnt={}; R.forEach(r=>{ cnt[r[dim]]=(cnt[r[dim]]||0)+1; });
  const vals=sortOpc(dim,Object.keys(cnt)); if(vals.length<2&&!GF[dim].size) return '';
  return '<div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:4px 0"><span style="font-size:11px;font-weight:700;color:var(--text3);width:92px;text-transform:uppercase;letter-spacing:.04em">'+tit+'</span>'
    +vals.map(v=>{ const on=GF[dim].has(v); return '<span data-gf="'+dim+'" data-v="'+esc(v).replace(/"/g,'&quot;')+'" style="cursor:pointer;user-select:none;font-size:12px;padding:2px 9px;border-radius:12px;border:1px solid '+(on?'var(--accent,#378add)':'var(--border)')+';background:'+(on?'var(--accent,#378add)':'var(--surface)')+';color:'+(on?'#fff':'var(--text2)')+'">'+esc(v)+' <span style="opacity:.6;font-size:10px">'+cnt[v]+'</span></span>'; }).join('')
    +(GF[dim].size?'<a data-gfclr="'+dim+'" style="cursor:pointer;font-size:11px;color:var(--text3);margin-left:4px">quitar</a>':'')+'</div>';
}
function selH(id,lbl,opts,val){ return '<label style="font-size:12px"><b>'+lbl+'</b> <select data-gfsel="'+id+'" style="font-size:12px">'+opts.map(([k,t])=>'<option value="'+k+'"'+(k===val?' selected':'')+'>'+t+'</option>').join('')+'</select></label>'; }

function renderGraficos(){
  const out=document.getElementById('graf-out'); if(!out) return;
  const R=registros(), F=R.filter(pasa);
  const pend=_DATA.reduce((t,p)=>t+(p.apuestas||[]).filter(a=>['PICK','REMATE','PUERTA'].includes(a.tipo)&&a.estado==='PENDIENTE').length,0);
  const nReal=R.filter(r=>!r.hip).length, nHip=R.length-nReal;
  let h='<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center;margin:0 0 8px">'
    +selH('by','Una línea por',POR,GF.by)+selH('met','Mostrar',[['pl','P&L acumulado (u)'],['roi','ROI acumulado (%)'],['ac','Acierto acumulado (%)']],GF.met)
    +selH('x','Eje horizontal',[['n','Apuesta nº (apuesta por apuesta)'],['id','Partido (id)']],GF.x)
    +'<label style="font-size:12px"><input type="checkbox" data-gfchk="tot"'+(GF.tot?' checked':'')+'> línea de TOTAL <span style="color:var(--text3)">(solo con eje Partido)</span></label>'
    +'<a data-gfreset="1" style="cursor:pointer;font-size:12px;color:var(--text3)">limpiar todos los filtros</a></div>'
    +'<div style="border:1px solid var(--border);border-radius:8px;padding:6px 10px;margin:0 0 10px;background:var(--surface)">'+DIMS.map(([k,t])=>chips(k,t,R)).join('')
    +'<div style="font-size:11px;color:var(--text3);margin:4px 0 0">Sin ninguna marcada = todas. Marcar varias de una misma fila las suma; entre filas se cruzan (p. ej. Liga = Premier + Subtipo = H2).</div></div>'
    +'<div style="font-size:12px;color:var(--text3);margin:0 0 6px">'+F.length+' de '+R.length+' apuestas cerradas ('+nReal+' apostadas + '+nHip+' líneas K1 hipotéticas) · '+pend+' pendientes no cuentan · 1u por apuesta · '
    +'<b>K1 córners no se apuesta</b>: es la regla S1 aplicada a córners por equipo (EV &gt; 0, cuota ≥ 1.60, una línea por equipo y partido).</div>'
    +'<div id="graf-chart"></div><div id="graf-leg" style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0"></div><div id="graf-tab"></div>';
  out.innerHTML=h;
  const {S,tot,ids}=series(F,GF.met,GF.x);
  dibujar(document.getElementById('graf-chart'),S,tot,GF.met,GF.x,ids);
  document.getElementById('graf-leg').innerHTML=S.map(s=>{ const off=GF.hidden.has(s.key); const last=s.pts[s.pts.length-1];
    return '<span data-leg="'+esc(s.key).replace(/"/g,'&quot;')+'" title="clic: ocultar / mostrar esta línea" style="cursor:pointer;user-select:none;font-size:12px;padding:2px 9px;border-radius:12px;border:1px solid var(--border);opacity:'+(off?0.4:1)+'">'
      +'<span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:'+s.color+';margin-right:5px"></span>'+esc(s.key)+' <span style="color:var(--text3)">'+s.lst.length+' · '+(last?f1(last.cum,1)+'u':'')+'</span></span>'; }).join('');
  const colSw=s=>'<span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:'+s.color+';margin-right:6px"></span>'+esc(s.key);
  document.getElementById('graf-tab').innerHTML=_hipTabla(POR.find(p=>p[0]===GF.by)[1].replace(/ \(.*/,''),
    S.map(s=>_hipFila(colSw(s),s.lst,{})).join('')+(GF.by==='all'?'':_hipFila('TOTAL de lo filtrado',F,{b:1})))
    +'<p style="font-size:11px;color:var(--text3);margin:6px 0 0">Una apuesta = 1u. El ±90 % se calcula con las apuestas de la fila: con pocas apuestas (≲ 40) es muy ancho y las líneas son sobre todo ruido. Los K1 son hipotéticos y se miden con la misma regla que S1.</p>';
}
G.renderGraficos=renderGraficos;

// Delegación de eventos (se engancha una sola vez)
document.addEventListener('click',ev=>{
  const out=document.getElementById('graf-out'); if(!out||!out.contains(ev.target)) return;
  const c=ev.target.closest('[data-gf]'), q=ev.target.closest('[data-gfclr]'), l=ev.target.closest('[data-leg]'), r=ev.target.closest('[data-gfreset]');
  if(c){ const d=c.dataset.gf, v=c.dataset.v; if(GF[d].has(v)) GF[d].delete(v); else GF[d].add(v); GF.hidden.clear(); renderGraficos(); }
  else if(q){ GF[q.dataset.gfclr].clear(); GF.hidden.clear(); renderGraficos(); }
  else if(r){ DIMS.forEach(([k])=>GF[k].clear()); GF.hidden.clear(); renderGraficos(); }
  else if(l){ const k=l.dataset.leg; if(GF.hidden.has(k)) GF.hidden.delete(k); else GF.hidden.add(k); renderGraficos(); }
});
document.addEventListener('change',ev=>{
  const out=document.getElementById('graf-out'); if(!out||!out.contains(ev.target)) return;
  const s=ev.target.dataset.gfsel, k=ev.target.dataset.gfchk;
  if(s){ GF[s]=ev.target.value; GF.hidden.clear(); renderGraficos(); }
  else if(k){ GF.tot=ev.target.checked; renderGraficos(); }
});
})(window);
