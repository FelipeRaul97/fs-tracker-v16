// ── Exploración a fondo: todas las líneas cotizadas del d2 como filas con variables ──
// (2026-12-06, a pedido). El MISMO código arma las filas para la búsqueda de reglas
// (exploracion/explorar.py las lee con node) y para el tab «Exploración» del d2, así que
// una regla fijada se evalúa con exactamente las mismas variables con que se encontró.
// Solo medición: no cambia ninguna apuesta.
(function(G){
'use strict';
const num=x=>(x===null||x===undefined||x===''||isNaN(+x))?null:+x;
const r4=x=>x==null?null:Math.round(x*1e4)/1e4;

function _winApuesta(a){ if(a.estado==='GANADA')return true; if(a.estado==='PERDIDA')return false; return null; }

// Clase de cada pata de una combinada
function _claseKey(k){
  if(/remates_puerta/.test(k))return 'puerta';
  if(/remates/.test(k))return 'remates';
  if(/corners_equipo/.test(k))return 'cornersEq';
  if(/^corners\d/.test(k))return 'cornersTot';
  if(/^(over|under)\d\d$/.test(k))return 'total';
  if(/^over05_/.test(k))return 'o05';
  if(/^hcp/.test(k))return 'hcp';
  if(/^do/.test(k))return 'do';
  if(/^btts$/.test(k))return 'btts';
  if(/^victoria|^empate/.test(k))return '1x2';
  return 'otro';
}
function _ladoKey(k,lamL,lamV){
  if(/^local_|_local$|^victoria_local|^do1x$/.test(k))return 'local';
  if(/^visit_|_visit$|^victoria_visit|^dox2$/.test(k))return 'visit';
  if(/^hcp\d_des$/.test(k))return lamL>=lamV?'visit':'local';
  return null;
}
const GOL_GRUPO={victoria_local:'1x2',empate:'1x2',victoria_visit:'1x2',do1x:'do',dox2:'do',over15:'over',over25:'over',over35:'over',
  under25:'under',under35:'under',under45:'under',btts:'btts',over05_local:'o05',over05_visit:'o05',hcp2_des:'hcp',hcp3_des:'hcp',corners65:'cornersTot',corners75:'cornersTot'};

// Patrón legible de una selección (para «qué líneas elige» cada regla). No es variable de ninguna regla.
// pos = línea − línea promedio; línea promedio = media del modelo redondeada hacia abajo − 0.5 (media 12.3 → Over 11.5 = pos 0).
const TIPO_LBL={remates:'Remates',remates_puerta:'A puerta',corners_equipo:'Córners'};
const GOL_LBL={empate:'Empate',over15:'Over 1.5',over25:'Over 2.5',over35:'Over 3.5',over45:'Over 4.5',under25:'Under 2.5',under35:'Under 3.5',under45:'Under 4.5',btts:'BTTS',corners65:'Córners tot. 6.5',corners75:'Córners tot. 7.5'};
const _rol=(lado,fav)=>lado===fav?'fav':'desfav';
const _pos=p=>'pos '+(p==null?'?':p>0?'+'+p:p<0?'−'+(-p):'0');
const _posL=(lin,mu)=>mu==null?null:Math.round(lin-(Math.floor(mu)-0.5)); // ESCALA ÚNICA (2026-12-23), igual que _posN de index.html
const _rolL=(lado,fav)=>lado===fav?'favorito':'desfavorecido';
G._expPos=_pos; G._expPosL=_posL; G._expGolLbl=GOL_LBL; // los otros bloques del archivo usan la misma escala
function _pataTxt(k,favLado,mu,lamT){
  let m=/^(local|visit)_(remates_puerta|remates|corners_equipo)_over([\d.]+)$/.exec(k);
  if(m){ const muE=num(((mu||{})[m[1]]||{})[m[2]]); return TIPO_LBL[m[2]]+' '+_rol(m[1],favLado)+' · '+_pos(_posL(+m[3],muE)); }
  // Over / Under de goles: por su cantidad (GOL_LBL), igual en cualquier partido (2026-12-23, a pedido).
  m=/^corners(\d)5$/.exec(k); if(m){ const a=num((mu.local||{}).corners_equipo), b=num((mu.visit||{}).corners_equipo); return 'Córners total · '+_pos(a==null||b==null?null:_posL(+m[1]+0.5,a+b)); }
  m=/^over05_(local|visit)$/.exec(k); if(m)return 'Over 0.5 del '+_rolL(m[1],favLado);
  m=/^hcp(\d)_(local|visit|des)$/.exec(k); if(m)return 'HCP +'+m[1]+' del '+(m[2]==='des'?'desfavorecido':_rolL(m[2],favLado));
  if(k==='victoria_local'||k==='victoria_visit')return 'Victoria del '+_rolL(k==='victoria_local'?'local':'visit',favLado);
  if(k==='do1x'||k==='dox2')return 'DO del '+_rolL(k==='do1x'?'local':'visit',favLado);
  return GOL_LBL[k]||k;
}
const _sg0=x=>(x>0?'+':'')+x;

function expFilas(DATA){
  const rows=[];
  for(const e of DATA){
    const id=parseInt(e.id,10); if(!isFinite(id))continue;
    const lamL=num(e.lambda_final_l), lamV=num(e.lambda_final_v); if(lamL==null||lamV==null)continue;
    const favLado=lamL>=lamV?'local':'visit';
    const mu=e.mu_equipo||{}, ml=e.mu_ml||{}, m3=e.mu_m3||{};
    const sx=(e.stats_extra||{}).mu||{};
    const pasL=num(((sx.pases||{}).local||{}).mu), pasV=num(((sx.pases||{}).visit||{}).mu);
    const posL=(pasL!=null&&pasV!=null&&pasL+pasV>0)?pasL/(pasL+pasV):null;
    const puesto=e.puesto||{};
    // Cuotas de contexto (mercado) del propio partido
    const cu={};
    for(const a of (e.apuestas||[]).concat(e.watchlist||[])) if(a&&a.mercado&&a.linea==null&&num(a.cuota)) cu[a.mercado]=+a.cuota;
    const cFav=favLado==='local'?num(cu.victoria_local):num(cu.victoria_visit);
    const M={id, liga:e.liga, jornada:num(e.jornada), lamL, lamV, lamT:lamL+lamV, lamDif:Math.abs(lamL-lamV), lamMax:Math.max(lamL,lamV), lamMin:Math.min(lamL,lamV),
      favLado, cFav, cEmp:num(cu.empate), cO15:num(cu.over15), cO25:num(cu.over25), cBtts:num(cu.btts),
      remL:num((mu.local||{}).remates), remV:num((mu.visit||{}).remates), puL:num((mu.local||{}).remates_puerta), puV:num((mu.visit||{}).remates_puerta),
      coL:num((mu.local||{}).corners_equipo), coV:num((mu.visit||{}).corners_equipo), posL,
      pueL:num(puesto.local), pueV:num(puesto.visit)};
    const seen=new Set();
    const push=(o)=>{ if(seen.has(o.key))return; seen.add(o.key); if(!num(o.cuota)||+o.cuota<=1)return; rows.push(Object.assign(o,{id})); };
    // variables que dependen del lado de la selección
    const ladoF=(lado,f)=>{
      if(!lado){ f.esFav=null; return f; }
      const L=lado==='local';
      f.esLocal=L?1:0; f.esFav=lado===favLado?1:0;
      f.lamOwn=L?lamL:lamV; f.lamOpp=L?lamV:lamL;
      f.remOwn=L?M.remL:M.remV; f.remOpp=L?M.remV:M.remL;
      f.posOwn=posL==null?null:(L?posL:1-posL);
      f.pueOwn=L?M.pueL:M.pueV; f.pueOpp=L?M.pueV:M.pueL;
      return f;
    };
    const base=(cuota,prob,ev)=>{ const c=+cuota; const p=num(prob); return {cuota:c, pimp:r4(1/c), prob:p==null?null:r4(p/100), ev:num(ev), edge:p==null?null:r4(p/100-1/c)}; };
    const mk=(fam,grupo,sub,lado,key,it,win,extra,patron)=>{
      const f=Object.assign(base(it.cuota,it.prob,it.ev_pct),{lamT:M.lamT,lamDif:M.lamDif,lamMax:M.lamMax,lamMin:M.lamMin,cFav:M.cFav,cO15:M.cO15,cO25:M.cO25,cBtts:M.cBtts,jornada:M.jornada,remT:(M.remL!=null&&M.remV!=null)?M.remL+M.remV:null},extra||{});
      ladoF(lado,f);
      push({key,fam,grupo,sub,lado,liga:M.liga,cuota:+it.cuota,win,etiqueta:it.etiqueta||key,f,patron:patron||null});
    };
    // 1) apuestas + watchlist (goles, por equipo, combinadas validadas)
    const items=[];
    for(const a of (e.apuestas||[])) items.push([a,_winApuesta(a)]);
    for(const w of (e.watchlist||[])) items.push([w,w.acerto==null?null:!!w.acerto]);
    for(const [it,win] of items){
      const k=it.mercado; if(!k)continue;
      const key=k+'|'+(it.linea==null?'':it.linea);
      if(k.indexOf('+')>=0){ // combinada (COMBO o COMBINADA)
        const patas=k.split('+'); const cls=patas.map(_claseKey).sort().join('+');
        mk('comb','comb:'+cls,'val',null,key,it,win,{nPatasEq:patas.filter(p=>/remates|corners_equipo/.test(p)).length,lift:num(it.lift)},patas.map(p=>_pataTxt(p,favLado,mu,M.lamT)).sort().join(' + '));
        continue;
      }
      const mEq=/^(local|visit)_(remates_puerta|remates|corners_equipo)$/.exec(k);
      if(mEq&&it.linea!=null){
        const lado=mEq[1], tipo=mEq[2]; const L=lado==='local';
        const muE=num(((L?mu.local:mu.visit)||{})[tipo]); const muM=num(((L?ml.local:ml.visit)||{})[tipo]); const muT=num(((L?m3.local:m3.visit)||{})[tipo]);
        const lin=+it.linea;
        const promedio=muE==null?null:Math.floor(muE)-0.5;
        mk('equipo','eq:'+tipo,tipo,lado,key,it,win,{linea:lin,mu:muE,gap:muE==null?null:r4(lin-muE),gapRel:muE?r4((lin-muE)/muE):null,
          posProm:promedio==null?null:r4(lin-promedio),probML:num(it.prob_ml)==null?null:r4(it.prob_ml/100),probM3:num(it.prob_m3)==null?null:r4(it.prob_m3/100),
          evML:num(it.ev_ml),evM3:num(it.ev_m3),gapML:muM==null?null:r4(lin-muM),edgeML:num(it.prob_ml)==null?null:r4(it.prob_ml/100-1/it.cuota),
          edgeM3:num(it.prob_m3)==null?null:r4(it.prob_m3/100-1/it.cuota)},
          _rol(lado,favLado)+' ('+(L?'local':'visita')+') · '+_pos(promedio==null?null:Math.round(lin-promedio)));
        continue;
      }
      if(GOL_GRUPO[k]){ mk('goles','gol:'+GOL_GRUPO[k],k,_ladoKey(k,lamL,lamV),key,it,win,/^corners\d+$/.test(k)&&M.coL!=null&&M.coV!=null?{gapCor:r4(+k.slice(7)/10-M.coL-M.coV)}:null,_pataTxt(k,favLado,mu,M.lamT)); }
    }
    // 2) combinadas extra (no validadas) con cuota
    for(const w of (e.combinadas_extra||[])){
      if(!w.cotizada||!num(w.cuota))continue;
      const k=w.mercado; const patas=k.split('+'); const cls=patas.map(_claseKey).sort().join('+');
      mk('comb','comb:'+cls,'extra:'+(w.motivo||''),null,'CX|'+k,w,w.acerto==null?null:!!w.acerto,{nPatasEq:patas.filter(p=>/remates|corners_equipo/.test(p)).length,lift:num(w.lift)},patas.map(p=>_pataTxt(p,favLado,mu,M.lamT)).sort().join(' + '));
    }
    // 3) remates totales y a puerta totales del partido
    for(const [blk,nom] of [[e.remates_total,'remTot'],[e.puerta_total,'pueTot']]){
      if(!blk||!blk.items)continue; const muT=num(blk.mu_total);
      for(const it of blk.items){ if(!num(it.cuota))continue;
        const lin=+it.linea;
        mk('totales','tot:'+nom+':'+it.lado,nom,null,nom+'|'+it.lado+'|'+lin,it,it.acerto==null?null:!!it.acerto,{linea:lin,mu:muT,gap:muT==null?null:r4(lin-muT),gapRel:muT?r4((lin-muT)/muT):null,esOver:it.lado==='over'?1:0},
          (it.lado==='over'?'Más':'Menos')+' · '+_pos(_posL(lin,muT)));
      }
    }
    // 4) estadísticas extra de Betano
    const sxb=e.stats_extra||{};
    for(const it of (sxb.items||[])){
      if(!num(it.cuota))continue;
      const est=it.estadistica, amb=it.ambito; const lado=amb==='local'?'local':(amb==='visit'?'visit':null);
      const m=(sx[est]||{})[amb]||{}; const muS=num(m.mu); const lin=+it.linea;
      const oppAmb=amb==='local'?'visit':(amb==='visit'?'local':null);
      const muOpp=oppAmb?num(((sx[est]||{})[oppAmb]||{}).mu):null;
      mk('stats','stx:'+est+':'+(amb==='total'?'total':'equipo')+':'+it.lado,est,lado,'SX|'+est+'|'+amb+'|'+it.lado+'|'+lin,it,it.acerto==null?null:!!it.acerto,
        {linea:lin,mu:muS,gap:muS==null?null:r4(lin-muS),gapRel:muS?r4((lin-muS)/muS):null,muOppStat:muOpp,esOver:it.lado==='over'?1:0,
         posL:posL,posMax:posL==null?null:Math.max(posL,1-posL),pasT:(pasL!=null&&pasV!=null)?pasL+pasV:null,
         faltasT:num(((sx.faltas||{}).total||{}).mu),tacklesT:num(((sx.tackles||{}).total||{}).mu)},
        (it.lado==='over'?'Más':'Menos')+' '+(lado?_rol(lado,favLado):'total')+' · línea '+(muS?_sg0(Math.round((lin-muS)/muS*20)*5)+' % de la media':'?'));
    }
  }
  return rows;
}

// ── Evaluación de una regla fijada ──
// regla = {id, grupo, conds:[[var,op,val],...]} ; op: '<=' '>=' '==' ; 'liga', 'lado' y 'sub' son campos de la fila, el resto variables de row.f
function expCumple(r,row){
  if(row.grupo!==r.grupo)return false;
  for(const [v,op,val] of r.conds){
    const x=(v==='liga'||v==='lado'||v==='sub')?row[v]:row.f[v];
    if(x==null)return false;
    if(op==='<='&&!(x<=val))return false;
    if(op==='>='&&!(x>=val))return false;
    if(op==='=='&&!(x==val))return false;
  }
  return true;
}
// Estadística agrupada por partido: ROI (1u por línea) y u/partido, ±90% con error agrupado por partido
function expStats(sel){
  const by=new Map();
  for(const s of sel){ const pl=s.win?s.cuota-1:-1; const o=by.get(s.id)||{n:0,pl:0,w:0}; o.n++; o.pl+=pl; o.w+=s.win?1:0; by.set(s.id,o); }
  const g=[...by.values()]; const P=g.length; const N=sel.length;
  if(!N)return {n:0,p:0,w:0,pl:0,roi:null,roiE:null,upp:null,uppE:null,cm:null};
  const PL=g.reduce((a,b)=>a+b.pl,0), W=g.reduce((a,b)=>a+b.w,0);
  const roi=PL/N, upp=PL/P;
  let sr=0, su=0;
  for(const o of g){ sr+=Math.pow(o.pl-roi*o.n,2); su+=Math.pow(o.pl-upp,2); }
  const roiE=P>1?1.645*Math.sqrt(sr*P/(P-1))/N:null;
  const uppE=P>1?1.645*Math.sqrt(su/(P-1)/P):null;
  const cm=sel.reduce((a,s)=>a+s.cuota,0)/N;
  return {n:N,p:P,w:W,pl:PL,roi,roiE,upp,uppE,cm};
}
G.expFilas=expFilas; G.expCumple=expCumple; G.expStats=expStats;
if(typeof module!=='undefined') module.exports={expFilas,expCumple,expStats};
})(typeof window!=='undefined'?window:globalThis);

// ── Tab «Exploración» del d2 ──────────────────────────────────────────────────
(function(G){
const _pos=G._expPos, _posL=G._expPosL;
if(typeof document==='undefined')return;
const VAR_LBL={cuota:'cuota',pimp:'P implícita',prob:'P del modelo',ev:'EV del modelo',edge:'P modelo − P implícita',lamT:'λ total',lamDif:'|λL − λV|',
  lamMax:'λ del favorito',lamMin:'λ del desfavorecido',cFav:'cuota del favorito (1X2)',cO15:'cuota Over 1.5',cO25:'cuota Over 2.5',cBtts:'cuota BTTS',jornada:'jornada',
  remT:'remates esperados del partido',esLocal:'es el local',esFav:'es el favorito',lamOwn:'λ propia',lamOpp:'λ del rival',remOwn:'remates esperados propios',
  remOpp:'remates esperados del rival',posOwn:'posesión esperada propia',pueOwn:'puesto propio',pueOpp:'puesto del rival',linea:'línea',mu:'media esperada',
  gap:'línea − media',gapRel:'(línea − media) ÷ media',posProm:'línea − línea promedio',probML:'P de M2',probM3:'P de M3',evML:'EV de M2',evM3:'EV de M3',
  gapML:'línea − media de M2',edgeML:'P M2 − P implícita',edgeM3:'P M3 − P implícita',nPatasEq:'patas por equipo',lift:'lift',esOver:'es «Más»',
  muOppStat:'media del rival en esa estadística',posL:'posesión esperada del local',posMax:'posesión esperada del dominador',pasT:'pases esperados del partido',
  faltasT:'faltas esperadas del partido',tacklesT:'tackles esperados del partido',sub:'tipo',lado:'lado',liga:'liga'};
const PCT=new Set(['pimp','prob','probML','probM3','posOwn','posL','posMax']), PP=new Set(['edge','edgeML','edgeM3']), EVV=new Set(['ev','evML','evM3']), SN=new Set(['esLocal','esFav','esOver']);
const SUB_LBL={'val':'validada','extra:goles':'extra de goles','extra:espejo':'extra espejo','extra:fuera_de_banda':'extra fuera de banda'};
const fv=(v,x)=>{
  if(SN.has(v))return x==1?'sí':'no';
  if(v==='sub')return SUB_LBL[x]||x; if(v==='lado')return x==='local'?'local':'visitante'; if(v==='liga')return x;
  if(PCT.has(v))return (x*100).toFixed(1)+' %'; if(PP.has(v))return (x>=0?'+':'')+(x*100).toFixed(1)+' pp'; if(EVV.has(v))return (x>=0?'+':'')+(+x).toFixed(1)+' %';
  return (Math.round(x*100)/100).toString();
};
const condTxt=c=>c.conds.length?c.conds.map(([v,op,x])=>(VAR_LBL[v]||v)+' '+(op==='=='?'=':(op==='<='?'≤':'≥'))+' '+fv(v,x)).join(' · '):'(todas las líneas del mercado)';
const CLS={total:'total de goles',o05:'Over 0.5 equipo',hcp:'hándicap',do:'doble oportunidad',btts:'BTTS',puerta:'a puerta equipo',remates:'remates equipo',cornersEq:'córners equipo',cornersTot:'córners totales','1x2':'1X2',otro:'otro'};
const EST={faltas:'Faltas',offsides:'Offsides',saques_meta:'Saques de meta',saques_banda:'Saques de banda',tackles:'Tackles',pases:'Pases',palo:'Palo'};
const GL={'gol:1x2':'1X2','gol:do':'Doble oportunidad','gol:over':'Over de goles (1.5 / 2.5 / 3.5)','gol:under':'Under de goles (2.5 / 3.5 / 4.5)','gol:btts':'BTTS',
  'gol:o05':'Over 0.5 de un equipo','gol:hcp':'Hándicap +2 / +3 del desfavorecido','gol:cornersTot':'Córners totales 6.5 / 7.5',
  'eq:remates':'Remates por equipo · Más','eq:remates_puerta':'Remates a puerta por equipo · Más','eq:corners_equipo':'Córners por equipo · Más',
  'tot:remTot:over':'Remates totales del partido · Más','tot:remTot:under':'Remates totales del partido · Menos','tot:pueTot:over':'A puerta totales del partido · Más','tot:pueTot:under':'A puerta totales del partido · Menos'};
const grupoTxt=g=>{ if(GL[g])return GL[g]; const p=g.split(':');
  if(p[0]==='comb')return 'Combinada: '+p[1].split('+').map(x=>CLS[x]||x).join(' + ');
  if(p[0]==='stx')return EST[p[1]]+' · '+(p[2]==='total'?'Total':'por equipo')+' · '+(p[3]==='over'?'Más':'Menos'); return g; };
const FAM={gol:'Goles (1X2, DO, Over/Under, BTTS, hándicap, córners totales)',eq:'Por equipo (remates, a puerta, córners)',tot:'Totales del partido (remates y a puerta)',comb:'Combinadas',stx:'Estadísticas de Betano'};
const sg=x=>x==null?'—':(x>=0?'+':'')+x.toFixed(2);
const pc=(x,e)=>x==null?'—':((x>=0?'+':'')+(x*100).toFixed(1)+' %'+(e!=null&&isFinite(e)?' <span style="color:var(--text3)">±'+(e*100).toFixed(0)+'</span>':''));
const col=x=>x==null?'':(x>0?'color:var(--green,#2e9e5b)':'color:var(--red,#d0453b)');

const EXP_DESC=70, EXP_CONF=100;   // 2026-12-06, a pedido: con 70 partidos solo se descarta; con 100, veredicto
// Desglose de lo que elige una regla: patrón de la selección (pata, favorito o no, posición de la línea) en ANTES y en PRUEBA REAL
// ── PRESENTACIÓN DE LAS TABLAS DEL TAB (2026-12-22, a pedido): texto a la izquierda, números a la derecha en columna, mismo ancho en las tablas de graduar. No cambia cifras.
const EXP_CSS='<style>'
  +'#exp-out .hm-table th,#exp-out .hm-table td{padding:7px 9px;vertical-align:middle;line-height:1.4}'
  +'#exp-out .hm-table th{white-space:normal;font-size:12.5px;line-height:1.25;vertical-align:middle}'
  +'#exp-out .hm-table .c-t{text-align:left}'
  +'#exp-out .hm-table .c-n{text-align:center;font-variant-numeric:tabular-nums;white-space:nowrap}'
  +'#exp-out .hm-table th.c-n{white-space:normal}'
  +'#exp-out .hm-table td:first-child{font-weight:500}'
  +'#exp-out .exp-w{overflow-x:auto}'
  +'#exp-out .exp-fix{table-layout:fixed;min-width:1080px}'
  +'#exp-out .exp-fix td{overflow-wrap:break-word}'
  +'#exp-out .exp-fix .c-n span,#exp-out #exp-cand-t>table td.c-n>span{display:block;font-size:11.5px}'
  +'#exp-out .exp-fix td.c-n>span.in{display:inline;font-size:inherit}'
  +'#exp-out .hm-table tr.exp-grp td{background:var(--surface2);font-weight:600;font-size:12.5px;text-align:left;padding:6px 9px;color:var(--text)}'
  +'#exp-out #exp-cand-t>table{white-space:normal!important}'
  +'#exp-out #exp-cand-t>table>tbody>tr>td{vertical-align:top}#exp-out #exp-cand-t>table>tbody>tr>td:nth-child(3){min-width:130px}'
  +'#exp-out #exp-cand-t>table{overflow:visible}#exp-out #exp-cand-t>table>tbody>tr>td:last-child{white-space:nowrap}#exp-out #exp-cand-t>table>tbody>tr:first-child>th:first-child{background:var(--surface2)}'
  +'#exp-out .hm-table td[colspan]{text-align:left}#exp-out .exp-fix th{letter-spacing:.02em}'
  +'#exp-out #exp-cand-t>table>tbody>tr:not(.sub2)>:first-child{position:sticky;left:0;z-index:1}'
  +'#exp-out #exp-cand-t>table>tbody>tr>td:first-child{background:var(--surface)}'
  +'</style>';
function _expAlinear(root){ // clasifica cada columna (texto / número) mirando sus celdas; tiene en cuenta celdas combinadas
  if(!root||!root.querySelectorAll)return;
  const txt=td=>[...td.childNodes].filter(n=>n.nodeName!=='DETAILS').map(n=>n.textContent).join('').trim();
  for(const t of root.querySelectorAll('table.hm-table')){
    const pa=t.parentElement; if(!/overflow/.test(pa.getAttribute('style')||'')&&!pa.classList.contains('exp-w')){ const w=document.createElement('div'); w.className='exp-w'; pa.insertBefore(w,t); w.appendChild(t); }
    const oc=[], cols=new Map();
    [...t.rows].forEach((tr,i)=>{ let c=0; for(const x of tr.cells){ while(oc[i]&&oc[i][c])c++; for(let a=0;a<x.rowSpan;a++)for(let b=0;b<x.colSpan;b++)(oc[i+a]=oc[i+a]||[])[c+b]=1;
      if(x.colSpan===1){ if(!cols.has(c))cols.set(c,[]); cols.get(c).push(x); } c+=x.colSpan; } });
    for(const L of cols.values()){ let n=0,m=0; for(const x of L){ if(x.nodeName==='TH')continue; const v=txt(x); if(!v||/^—( (≥|mín).*)?$/.test(v))continue; m++; if(/^[+\-−#]?\d/.test(v)&&!/[a-záéíóúñ]{4,}/i.test(v))n++; }
      const vac=!m&&L.some(x=>x.nodeName==='TD'&&/^—( (≥|mín).*)?$/.test(txt(x))), k=(m?n/m>=0.6:vac)?'c-n':'c-t'; for(const x of L){ x.classList.remove('c-n','c-t'); x.classList.add(k); } } } }
function expDetalle(el,cid){
  if(!el.open)return; const box=el.querySelector('div'); if(box.dataset.ok)return;
  const M=G.EXP_META, c=G.EXP_CAND.find(x=>x.id===cid); const rows=(G._expRows||expFilas(_DATA)).filter(r=>r.win!=null&&expCumple(c,r));
  const m=new Map();
  for(const r of rows){ const k=r.patron||r.etiqueta; const o=m.get(k)||{a:[],b:[]}; (r.id<=M.corte_id?o.a:o.b).push(r); m.set(k,o); }
  const L=[...m.entries()].sort((x,y)=>(y[1].a.length+y[1].b.length)-(x[1].a.length+x[1].b.length));
  const cel=(sel)=>{ if(!sel.length)return '<td>—</td><td></td><td></td><td></td>'; const s=expStats(sel);
    return '<td>'+s.n+' <span style="color:var(--text3)">('+s.p+' p)</span></td><td>'+(100*s.w/s.n).toFixed(0)+' %</td><td>'+s.cm.toFixed(2)+'</td><td style="'+col(s.pl)+'">'+sg(s.pl)+' <span style="color:var(--text3)">('+(s.roi>=0?'+':'')+(100*s.roi).toFixed(0)+' %)</span></td>'; };
  let h='<div style="font-size:10.5px;color:var(--text3);margin:4px 0">fav / desfav = equipo de mayor / menor λ final. <b>pos</b> = línea − línea promedio (media del modelo redondeada hacia abajo − 0.5: media 12.3 → Over 11.5 es pos 0; −1 = una línea más baja). La misma escala vale para totales (media del partido); los goles van por su cantidad; en estadísticas, línea en % de la media.</div>'
    +'<table class="hm-table" style="font-size:10.5px;white-space:nowrap"><tr><th>selección</th><th colspan="4">ANTES (#001–#'+M.corte_id+')</th><th colspan="4">PRUEBA REAL</th></tr>'
    +'<tr><th></th><th>líneas</th><th>acierto</th><th>cuota</th><th>P&L (ROI)</th><th>líneas</th><th>acierto</th><th>cuota</th><th>P&L (ROI)</th></tr>';
  for(const [k,o] of L.slice(0,25)) h+='<tr><td>'+k+'</td>'+cel(o.a)+cel(o.b)+'</tr>';
  if(L.length>25){ const ra=[],rb=[]; for(const [,o] of L.slice(25)){ra.push(...o.a);rb.push(...o.b);} h+='<tr><td style="color:var(--text3)">resto ('+(L.length-25)+' tipos)</td>'+cel(ra)+cel(rb)+'</tr>'; }
  box.innerHTML=h+'</table>'; _expAlinear(box); box.dataset.ok=1;
}
G.expDetalle=expDetalle;

// Orden por clic en el encabezado (2026-12-07, a pedido): 1er clic mayor→menor (texto: A→Z), 2º al revés, 3º vuelve al orden normal.
let _expSort={k:null,d:0};
const EXP_SORT_TXT={id:1,niv:1,merc:1,cond:1,est:1};
const EXP_SORT={id:x=>parseInt(String(x.c.id).replace(/\D/g,''),10),niv:x=>x.c.nivel,merc:x=>grupoTxt(x.c.grupo),cond:x=>condTxt(x.c).replace(/<[^>]*>/g,''),
  lin:x=>x.c.tot.n,plb:x=>x.c.bus.pl,roib:x=>x.c.bus.roi,plc:x=>x.c.comp.pl,roic:x=>x.c.comp.roi,plt:x=>x.c.tot.pl,roit:x=>x.c.tot.roi,
  p:x=>x.s.p,n:x=>x.s.n,ac:x=>x.s.n?x.s.w/x.s.n:null,cm:x=>x.s.cm||null,pl:x=>x.s.n?x.s.pl:null,roi:x=>x.s.roi,upp:x=>x.s.upp,est:x=>x.est};
function expOrden(k){ const d0=EXP_SORT_TXT[k]?1:-1;
  if(_expSort.k!==k) _expSort={k,d:d0}; else if(_expSort.d===d0) _expSort.d=-d0; else _expSort={k:null,d:0};
  _expPg.p=0; _expKeep(renderExploracion); }
function _expOrdenar(lista){ const k=_expSort.k; if(!k||!EXP_SORT[k]) return; const f=EXP_SORT[k], d=_expSort.d;
  const nul=v=>v==null||(typeof v==='number'&&!isFinite(v));
  lista.sort((a,b)=>{ const va=f(a), vb=f(b), na=nul(va), nb=nul(vb);
    if(na||nb) return na===nb?0:(na?1:-1);   // sin dato siempre al final
    const c=(typeof va==='number'&&typeof vb==='number')?va-vb:String(va).localeCompare(String(vb),'es',{numeric:true});
    return d*c; }); }
function _expTh(lbl,k,st,at){ const on=_expSort.k===k;
  return '<th'+(at||'')+' style="cursor:pointer;user-select:none;'+(st||'')+'" onclick="expOrden(&quot;'+k+'&quot;)" title="Clic: ordenar (mayor a menor → menor a mayor → orden normal)">'+lbl
    +' <span style="font-size:10px;'+(on?'color:var(--accent,#378add)':'color:var(--text3);opacity:.6')+'">'+(on?(_expSort.d<0?'▼':'▲'):'↕')+'</span></th>'; }
// Paginación de la tabla de candidatas (2026-12-13, a pedido: las tablas eran muy largas)
let _expPg={n:20,p:0};
function _expPg0(){ _expPg.p=0; }
function _expKeep(fn){ const y=window.scrollY; fn(); window.scrollTo(0,y); }
function expPag(n,p){ if(n!=null)_expPg.n=n; if(p!=null)_expPg.p=Math.max(0,p); _expKeep(renderExploracion); }
function _expSec(id,tit,html,open){ if(!html)return ''; return '<details id="'+id+'" class="exp-sec"'+(open?' open':'')+' style="margin:16px 0 0;border-top:1px solid var(--border);padding-top:8px"><summary style="cursor:pointer;font-size:13px;font-weight:700;padding:4px 0">'+tit+'</summary>'+html+'</details>'; }
function _expEtq(r){ const m=/^SX\|([^|]+)\|([^|]+)\|([^|]+)\|(.+)$/.exec(r.key||''); if(!m)return r.etiqueta;
  const amb={total:'Total',local:'Local',visit:'Visita'}[m[2]]||m[2]; return amb+' '+(EST[m[1]]||m[1])+' '+(m[3]==='over'?'Más de':'Menos de')+' '+m[4]; }
// ── LÍNEAS A GRADUAR (2026-12-22, a pedido): tipo de apuesta → mercado → condición → UNA línea ──
// TABLA DINÁMICA: se recalcula entera desde data.js, recorriendo los partidos en orden de id. No guarda estado ni lleva titulares a mano.
//  · Candidatas de un mercado = sus reglas E (fijas) × sus líneas (_grLinea). Se miden con PRUEBA REAL (id > EXP_META.corte_id), una apuesta por partido.
//  · EN ESPERA → A GRADUAR: la de mayor probabilidad entre las que llegan a GRAD_N0 partidos y a la meta de su cuota (GRAD_META_IN). Su prueba cuenta SOLO los partidos posteriores a su entrada.
//  · CRUCE: al entrar una titular se fija la segunda regla que mejor la acompaña; la reemplaza si cumple el mismo umbral y le gana en los mismos partidos nuevos.
// Un mercado sin condición no se gradúa. No cambiar umbrales ni líneas tras ver partidos nuevos. Solo medición: nada se apuesta.
const GRAD_CORTE_ID=253, GRAD_N0=15, GRAD_N=30, GRAD_NO=0.20, GRAD_TAU=0.08, GRAD_NX=8;
const GRAD_TIPOS=['PICK','COMBO','REMATE','A PUERTA','CÓRNERS','ESTADÍSTICAS'];
const _GR_GOL={'gol:1x2':'Victoria / empate (1X2)','gol:do':'Doble oportunidad','gol:over':'Over de goles','gol:under':'Under de goles','gol:btts':'BTTS','gol:o05':'Over 0.5 de un equipo','gol:hcp':'Hándicap del desfavorecido'};
const _GR_LEG={btts:'BTTS',total:'total de goles',do:'DO',o05:'Over 0.5 equipo',hcp:'hándicap',puerta:'a puerta',remates:'remates',cornersEq:'córners equipo'};
const _GR_STX={faltas:'Faltas',offsides:'Offsides',palo:'Palo',pases:'Pases',saques_banda:'Saques de banda',saques_meta:'Saques de meta',tackles:'Tackles'};
function _grMerc(g){ const a=g.split(':');
  if(_GR_GOL[g])return {tipo:'PICK',merc:_GR_GOL[g],cupo:(g==='gol:over'||g==='gol:under')?'gol:totales':g};
  if(g==='gol:cornersTot')return {tipo:'CÓRNERS',merc:'Total · Más',cupo:g};
  if(a[0]==='comb')return {tipo:'COMBO',merc:a[1].split('+').map(x=>_GR_LEG[x]||x).join(' + '),cupo:'combo'};
  if(a[0]==='eq')return {tipo:{remates:'REMATE',remates_puerta:'A PUERTA',corners_equipo:'CÓRNERS'}[a[1]],merc:'Por equipo · Más',cupo:g};
  if(a[0]==='tot')return {tipo:a[1]==='remTot'?'REMATE':'A PUERTA',merc:'Total · '+(a[2]==='over'?'Más':'Menos'),cupo:'tot:'+a[1]};
  return {tipo:'ESTADÍSTICAS',merc:(_GR_STX[a[1]]||a[1])+' · '+(a[2]==='total'?'total':'por equipo')+' · '+(a[3]==='over'?'Más':'Menos'),cupo:a.slice(0,3).join(':')}; }
const _grSg=n=>n>0?'+'+n:n<0?'−'+(-n):'0';
// EN POSICIÓN (2026-12-23, a pedido): ninguna línea se nombra por su cantidad ni por local / visita, salvo Over / Under de goles, que son la misma apuesta en cualquier partido.
//  · pos = línea − línea promedio (media redondeada hacia abajo − 0.5), la MISMA escala en todo el dashboard: por equipo, con la media del equipo;
//    en totales (remates, a puerta, córners), con la media del partido.
//  · combinadas: cada pata con la misma regla (patrón de _pataTxt). El hándicap ya es relativo al favorito; BTTS no tiene línea.
//  Ventana |línea − media| ≤ 4.
// Línea(s) a las que pertenece una fila: [{k,txt,d}]; d = distancia (se toma la publicada más cercana de cada partido).
function _grLinea(r){ const f=r.f, a=r.grupo.split(':'), rol=f.esFav==null?'':(f.esFav===1?'fav':'desfav');
  if(a[0]==='eq'){ if(f.posProm==null||!rol)return []; const n=Math.round(f.posProm); return Math.abs(n)>4?[]:[{k:rol+n,txt:rol+' · '+_pos(n),d:0}]; }
  if(a[0]==='tot'){ if(f.gap==null)return []; const n=Math.round(f.gap); return Math.abs(n)>4?[]:[{k:'m'+n,txt:_pos(_posL(f.linea,f.mu)),d:0}]; }
  if(r.grupo==='gol:cornersTot'){ if(f.gapCor==null)return []; const t=(r.patron||'').split(' · ')[1]; return t?[{k:t,txt:t,d:0}]:[]; }
  if(a[0]==='stx'){ if(f.gapRel==null||(a[2]==='equipo'&&!rol))return []; const eq=a[2]==='equipo'?rol+' · ':''; return [-20,-10,0,10,20].map(t=>({k:eq+t,txt:eq+'la más cercana a '+_grSg(t)+' % de la media',d:Math.abs(f.gapRel-t/100)})); }
  if(a[0]==='comb'){ const t=r.patron; return t&&!/pos \?/.test(t)?[{k:t,txt:t,d:0}]:[]; }
  if(r.cuota<1.25&&_GR_GOL[r.grupo])return []; if(r.cuota>2&&_GR_GOL[r.grupo])return []; // PICK del d2: cuota 1.25–2.00
  if(r.grupo==='gol:over'||r.grupo==='gol:under')return [{k:r.sub,txt:G._expGolLbl[r.sub]||r.sub,d:0}];
  if(r.grupo==='gol:1x2'&&rol&&r.sub!=='empate')return [{k:rol,txt:'Victoria del '+(rol==='fav'?'favorito':'desfavorecido'),d:0}];
  if((r.grupo==='gol:do'||r.grupo==='gol:o05')&&rol)return [{k:rol,txt:(r.grupo==='gol:do'?'DO del ':'Over 0.5 del ')+(rol==='fav'?'favorito':'desfavorecido'),d:0}];
  return [{k:r.sub,txt:{hcp2_des:'HCP +2 del desfavorecido',hcp3_des:'HCP +3 del desfavorecido',empate:'Empate'}[r.sub]||_expEtq(r),d:0}]; }
// Metas según la cuota media de la línea (2026-12-23): una línea mala (ROI -5 %) entra por suerte 10 de cada 100 veces (15-60 partidos)
// y se gradúa 5 de cada 100 (30-100 partidos nuevos), sea cual sea su cuota. Antes: 80 % y 90 % fijos. No cambiarlas tras ver partidos nuevos.
const GRAD_META_C=[1.15,1.25,1.40,1.50,1.60,1.70,1.85,2.00,2.20,2.50,3.00],
      GRAD_META_IN=[.96,.94,.89,.87,.84,.82,.80,.78,.76,.73,.69], GRAD_META_SI=[.97,.95,.93,.92,.90,.89,.87,.85,.83,.81,.77];
function gradMeta(sel,M){ // sel: partidos de PRUEBA REAL de la línea (solo se usa su cuota); interpola entre cuotas
  if(!sel.length)return M[0]; const X=GRAD_META_C, c=sel.reduce((a,r)=>a+(+r.cuota),0)/sel.length; if(c<=X[0])return M[0];
  for(let i=1;i<X.length;i++)if(c<=X[i])return M[i-1]+(M[i]-M[i-1])*(c-X[i-1])/(X[i]-X[i-1]); return M[M.length-1]; }
function gradProb(sel){ // P(ventaja > 0): ROI medio encogido hacia 0 (tau 8 pp). sel: filas {win,cuota}, una por partido
  const n=sel.length; if(n<5)return null; let a=0,b=0,cm=0; for(const r of sel){ const x=r.win?r.cuota-1:-1; a+=x; b+=x*x; cm+=r.cuota; }
  const m=a/n, sd=Math.sqrt(Math.max(0,(b-n*m*m)/(n-1))); cm/=n;
  const se=Math.max(sd,0.6*Math.sqrt(Math.max(cm-1,0.02)))/Math.sqrt(n), w=1/(1/(GRAD_TAU*GRAD_TAU)+1/(se*se)), z=w*m/(se*se)/Math.sqrt(w);
  const t=1/(1+0.2316419*Math.abs(z)), q=Math.exp(-z*z/2)*0.3989422804*t*(0.319381530+t*(-0.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
  return z>=0?1-q:q; }
const _grRoi=s=>s.length?s.reduce((a,r)=>a+(r.win?r.cuota-1:-1),0)/s.length:null;
function gradMercados(rows){ // [{grupo,tipo,merc,cupo,cands:[{c,k,txt,sel}]}]
  const M=new Map(); for(const r of rows){ if(!M.has(r.grupo))M.set(r.grupo,[]); M.get(r.grupo).push(r); }
  const out=[]; for(const [grupo,R] of M){ const L=R.map(r=>({r,l:_grLinea(r)})).filter(x=>x.l.length), cands=[];
    for(const c of (G.EXP_CAND||[]).filter(x=>x.grupo===grupo)){ const m=new Map();
      for(const {r,l} of L){ if(!expCumple(c,r))continue; for(const q of l){ let o=m.get(q.k); if(!o)m.set(q.k,o={txt:q.txt,by:new Map()}); const v=o.by.get(r.id); if(!v||q.d<v.d)o.by.set(r.id,{d:q.d,r}); } }
      for(const [k,o] of m)cands.push({c,k,txt:o.txt,sel:[...o.by.values()].map(v=>v.r).sort((a,b)=>a.id-b.id)}); }
    out.push(Object.assign({grupo,cands,vig:grupo==='gol:1x2'},_grMerc(grupo))); }
  return out; }
function gradCorre(m,ini,ids){ // recorre los partidos cerrados en orden y devuelve {tit,cruce,hist}
  const C0=G.EXP_META.corte_id, tr=(sel,a,b)=>sel.filter(r=>r.win!=null&&r.id>a&&r.id<=b), ex=new Set(), hist=[]; let tit=null, cru=null;
  if(m.vig)return {tit,cru,hist};
  for(const t of [ini,...ids.filter(x=>x>ini)]){
    if(tit){ const s=tr(tit.sel,tit.desde,t), p=gradProb(s);
      if(cru){ const x=tr(cru.sel,cru.desde,t), px=gradProb(x); if(x.length>=GRAD_N0&&px>=gradMeta(tr(cru.sel,C0,t),GRAD_META_IN)&&_grRoi(x)>0&&_grRoi(x)>_grRoi(s)){ hist.push({que:'la reemplaza su cruce',en:t,x:tit}); tit=cru; cru=null; continue; } }
      if(s.length>=GRAD_N&&p>=gradMeta(tr(tit.sel,C0,t),GRAD_META_SI)&&!tit.grad)tit.grad=t;
      if(s.length>=GRAD_N&&p<=GRAD_NO){ hist.push({que:'descartada',en:t,x:tit}); ex.add(tit.c.id+tit.k); tit=null; cru=null; } }
    if(!tit){ let B=null; for(const q of m.cands){ if(ex.has(q.c.id+q.k))continue; const s=tr(q.sel,C0,t); if(s.length<GRAD_N0)continue; const p=gradProb(s); if(p>=gradMeta(s,GRAD_META_IN)&&_grRoi(s)>0&&(!B||p>B.p))B={q,p}; }
      if(B){ tit=Object.assign({desde:t,pIn:B.p},B.q); let X=null; const base=tr(tit.sel,C0,t);
        for(const c2 of (G.EXP_CAND||[])){ if(c2.grupo!==m.grupo||c2.id===tit.c.id)continue; const o=m.cands.find(q=>q.c.id===c2.id&&q.k===tit.k); if(!o||!(_grRoi(tr(o.sel,C0,t))>0))continue;
          const sel=tit.sel.filter(r=>expCumple(c2,r)), s=tr(sel,C0,t); if(s.length<GRAD_NX||s.length===base.length||!(_grRoi(s)>_grRoi(base)))continue; const p=gradProb(s); if(!X||p>X.pIn)X={c:tit.c,c2,k:tit.k,txt:tit.txt,sel,desde:t,pIn:p}; }
        cru=X; } } }
  return {tit,cru,hist}; }
function gradTodo(rows,ini){ const ids=[...new Set(rows.filter(r=>r.win!=null).map(r=>r.id))].sort((a,b)=>a-b); return gradMercados(rows).map(m=>Object.assign(m,gradCorre(m,ini==null?GRAD_CORTE_ID:ini,ids))); }
function gradCupo(ms){ // apuestas {m,r} posteriores a la entrada, una por cupo y partido (manda la de mayor probabilidad al entrar)
  const t=new Map(), L=[]; for(const m of ms.filter(x=>x.tit).sort((a,b)=>b.tit.pIn-a.tit.pIn))for(const r of m.tit.sel){ if(r.id<=m.tit.desde)continue; const k=r.id+'|'+m.cupo, o={m,r,cede:t.get(k)||null}; if(!o.cede)t.set(k,m); L.push(o); } return L; }
function _gradRender(rows){
  const ck=rows.length+'|'+rows.filter(r=>r.win!=null).length; if(!G._grC||G._grC.k!==ck)G._grC={k:ck,ms:gradTodo(rows)}; const ms=G._grC.ms, C0=G.EXP_META.corte_id, SA='background:var(--surface2);', SP='background:rgba(47,91,224,.09);', BL='border-left:2px solid var(--border3);';
  const cerr=(sel,a,b)=>sel.filter(r=>r.win!=null&&r.id>a&&r.id<=b), pr=p=>p==null?'—':(100*p).toFixed(0)+' %';
  const cond=x=>'<b>'+x.c.id+(x.c2?' + '+x.c2.id:'')+'</b>: '+condTxt(x.c)+(x.c2?' · <b>y</b> '+condTxt(x.c2):'');
  const par=s=>{ const e=expStats(s); return s.length?e.w+'/'+e.n+' <span style="'+col(e.roi)+'">'+pc(e.roi)+'</span>':'—'; };
  const parPl=(s,una)=>{ const e=expStats(s); return s.length?e.w+'/'+e.n+' <span style="'+(una?'white-space:nowrap;':'')+col(e.pl)+'"><span style="display:inline;white-space:nowrap">'+pc(e.roi)+' ·</span> <span style="display:inline;white-space:nowrap">'+sg(e.pl)+'u</span></span>':'—'; }; // aciertos, ROI y P&L
  const minN=s=>s.length?(100*s.length/s.reduce((a,r)=>a+(+r.cuota),0)).toFixed(0)+' %':'—'; // acierto mínimo para no perder = 1 ÷ cuota media
  const ac=(e,c)=>(e.n?e.w+'/'+e.n+' <span class="in" style="color:var(--text3)">('+(100*e.w/e.n).toFixed(0)+' %)</span>':'—')+' <span style="white-space:nowrap;color:var(--text3)">mín. '+minN(c)+'</span>'; // aciertos (% de acierto) y mínimo
  const nue=x=>{ const s=cerr(x.sel,x.desde,1e9), e=expStats(s), p=gradProb(s); return '<td style="'+SP+BL+'">'+s.length+'<span class="in" style="color:var(--text3)">/'+GRAD_N+'</span></td><td style="'+SP+'">'+ac(e,s.length?s:cerr(x.sel,C0,1e9))+'</td><td style="'+SP+col(e.n?e.pl:null)+'">'+sg(e.n?e.pl:null)+'</td><td style="'+SP+col(e.roi)+'">'+pc(e.roi,e.roiE)+'</td><td style="'+SP+'">'+pr(p)+' <span style="white-space:nowrap;color:var(--text3)">≥ '+pr(gradMeta(cerr(x.sel,C0,1e9),GRAD_META_SI))+'</span></td>'; };
  const est=x=>{ const s=cerr(x.sel,x.desde,1e9), p=gradProb(s), n=s.length; if(x.grad)return ['GRADUADA (#'+x.grad+')','var(--green,#2e9e5b)']; if(n>=GRAD_N0&&p>=gradMeta(cerr(x.sel,C0,1e9),GRAD_META_IN)&&_grRoi(s)>0)return ['PROVISIONAL','var(--accent,#378add)']; return [n>=GRAD_N?'sigue en prueba':'en curso','var(--text3)']; };
  const cab='<th style="'+SA+BL+'">antes de entrar</th><th style="'+SP+BL+'">partidos</th><th style="'+SP+'">aciertos</th><th style="'+SP+'">P&L</th><th style="'+SP+'">ROI ±90 %</th><th style="'+SP+'">seguridad</th>';
  const T=ms.filter(m=>m.tit), W=ms.filter(m=>!m.tit&&m.cands.length), Z=ms.filter(m=>!m.cands.length);
  const tabla=(cabeza,fil,w)=>'<div style="overflow-x:auto"><table class="hm-table exp-fix" style="font-size:13px"><colgroup>'+w.map(x=>'<col style="width:'+x+'%">').join('')+'</colgroup><tr>'+cabeza+'</tr>'+fil+'</table></div>';
  const W1=[12,15.5,11,5,11.5,6,9.5,5.5,7.5,7.5,9], W3=[13.5,23,14,6.5,10,6,7,7.5,12.5];
  const porTipo=(L,fila,vacio,nc=11)=>GRAD_TIPOS.map(t=>{ const q=L.filter(m=>m.tipo===t); if(!q.length)return vacio?'<tr class="exp-grp"><td colspan="'+nc+'">'+t+' <span style="font-weight:400;color:var(--text3)">— '+vacio+'</span></td></tr>':''; return '<tr class="exp-grp"><td colspan="'+nc+'">'+t+'</td></tr>'+q.map(m=>'<tr>'+fila(m)+'</tr>').join(''); }).join('');
  let h='<div style="font-size:13px;font-weight:700;margin:22px 0 4px">Líneas a graduar — tipo de apuesta → mercado → condición → una sola línea</div>'
    +'<p style="font-size:12px;color:var(--text3);margin:0 0 6px">La tabla se recalcula sola al cerrar cada partido. Un mercado sube desde <b>En espera</b> cuando una condición junta '+GRAD_N0+' partidos en PRUEBA REAL (id &gt; '+C0+') con la <b>seguridad que pide su cuota</b>, y desde ahí cuenta <b>solo los partidos posteriores a su entrada</b>. <b>PROVISIONAL</b> = ≥ '+GRAD_N0+' nuevos y la meta de entrada; <b>GRADUADA</b> = ≥ '+GRAD_N+' y la meta de graduar; con ≥ '+GRAD_N+' y ≤ '+GRAD_NO*100+' % se <b>descarta</b> y el mercado vuelve a buscar. «Antes de entrar» es optimista: con eso se eligió. Solo medición.</p>'
    +'<details><summary style="cursor:pointer;font-size:12px;color:var(--accent,#378add)">Qué es la seguridad y cuánta pide cada cuota</summary><p style="font-size:12px;color:var(--text3);margin:4px 0"><b>Seguridad</b> = qué tan probable es que la línea gane dinero de verdad y no por suerte; no es el % de aciertos. <b>mín.</b> = acierto mínimo para no perder (1 ÷ cuota media). <b>Línea</b>: van por posición, no por cantidad (salvo los goles), para comparar lo mismo en cualquier partido. fav / desfav = equipo con mayor / menor λ final. <b>pos 0</b> = línea promedio: lo esperado redondeado hacia abajo − 0.5; −1 es una línea más baja y +1 una más alta. Vale igual para un equipo (12.3 remates esperados → Over 11.5), para los totales (27.8 → 26.5). Los goles van por su cantidad (Over 2.5), que es la misma apuesta en cualquier partido. En las estadísticas de Betano la línea va en % de la media, porque sus escalas son muy distintas (4 offsides, 900 pases). La cantidad exacta de cada partido sale en «Lo que saldría en los partidos pendientes». Una línea mala (−5 % de ROI) entra por suerte 10 de cada 100 veces y se gradúa 5 de cada 100, sea cual sea su cuota. Entre dos cuotas se interpola; se usa la cuota media de la línea en PRUEBA REAL. En los cuadros 1 y 2, el número con ≥ bajo «seguridad» es la meta de graduar.</p><div style="overflow-x:auto"><table class="hm-table" style="font-size:12.5px"><tr><th>cuota</th>'+GRAD_META_C.map((c,i)=>'<th>'+(i?'':'≤ ')+c.toFixed(2)+(i===GRAD_META_C.length-1?' o más':'')+'</th>').join('')+'</tr><tr><td>entrar</td>'+GRAD_META_IN.map(x=>'<td>'+pr(x)+'</td>').join('')+'</tr><tr><td>graduar</td>'+GRAD_META_SI.map(x=>'<td>'+pr(x)+'</td>').join('')+'</tr></table></div></details>'
    +'<div style="font-size:12.5px;font-weight:700;margin:8px 0 4px">1. A graduar ('+T.length+' mercados)</div>'
    +tabla('<th>mercado</th><th>condición para jugar</th><th>línea única</th><th>entró</th>'+cab+'<th style="'+BL+'">estado</th>',
      porTipo(T,m=>{ const x=m.tit, e=est(x); return '<td>'+m.merc+'</td><td style="white-space:normal">'+cond(x)+'</td><td style="white-space:normal"><b>'+x.txt+'</b></td><td>#'+x.desde+'</td><td style="'+SA+BL+'">'+parPl(cerr(x.sel,C0,x.desde),1)+'</td>'+nue(x)+'<td style="'+BL+'color:'+e[1]+';font-weight:600;font-size:11.5px;white-space:normal">'+e[0]+'</td>'; },'ningún mercado llegó todavía: ver En espera'),W1);
  const L=gradCupo(ms), J=expStats(L.filter(o=>!o.cede&&o.r.win!=null).map(o=>o.r));
  h+='<div style="font-size:12px;margin:6px 0"><b>Todas juntas en partidos nuevos</b> (un COMBO por partido y nunca Más y Menos del mismo mercado): '+(J.n?J.p+' partidos · '+J.n+' apuestas · '+J.w+' aciertos · <span style="'+col(J.pl)+'">'+sg(J.pl)+'u</span> · '+pc(J.roi,J.roiE):'todavía sin partidos cerrados')+'</div>';
  const pen=L.filter(o=>o.r.win==null).sort((a,b)=>a.r.id-b.r.id);
  if(pen.length){ const nom=new Map(_DATA.map(e=>[parseInt(e.id,10),e.partido])); h+='<details open><summary style="cursor:pointer;font-size:12px;font-weight:600">Lo que saldría en los partidos pendientes ('+pen.length+')</summary><div style="max-height:260px;overflow:auto"><table class="hm-table" style="font-size:13px"><tr><th>partido</th><th>tipo</th><th>línea</th><th>cuota</th><th></th></tr>'+pen.map(o=>'<tr'+(o.cede?' style="opacity:.55"':'')+'><td>#'+o.r.id+' '+(nom.get(o.r.id)||'')+'</td><td>'+o.m.tipo+'</td><td>'+_expEtq(o.r)+'</td><td>'+(+o.r.cuota).toFixed(2)+'</td><td>'+(o.cede?'cede ante '+o.cede.merc:'')+'</td></tr>').join('')+'</table></div></details>'; }
  const H=ms.flatMap(m=>m.hist.map(x=>({m,x}))); if(H.length)h+='<details><summary style="cursor:pointer;font-size:12px">Salieron de la tabla ('+H.length+')</summary>'+H.map(({m,x})=>'<div style="font-size:13px">'+m.tipo+' · '+m.merc+' · '+x.x.c.id+' · '+x.x.txt+': '+x.que+' en #'+x.en+' ('+par(cerr(x.x.sel,x.x.desde,x.en))+')</div>').join('')+'</details>';
  const K=T.filter(m=>m.cru);
  let k='<p style="font-size:12px;color:var(--text3);margin:4px 0">La misma línea de la titular, exigiendo además una segunda condición. Solo se vigila: no se juega aparte. Reemplaza a la titular si junta '+GRAD_N0+' partidos nuevos con la meta de entrada de su cuota y rinde más que ella en ese mismo tramo.</p>'
    +tabla('<th>mercado</th><th>condición cruzada</th><th>línea</th><th>desde</th>'+cab+'<th style="'+BL+'">titular en ese tramo</th>',porTipo(K,m=>{ const x=m.cru; return '<td>'+m.merc+'</td><td style="white-space:normal">'+cond(x)+'</td><td style="white-space:normal"><b>'+x.txt+'</b></td><td>#'+x.desde+'</td><td style="'+SA+BL+'">'+parPl(cerr(x.sel,C0,x.desde),1)+'</td>'+nue(x)+'<td style="'+BL+'white-space:normal">'+parPl(cerr(m.tit.sel,x.desde,1e9))+'</td>'; }),W1);
  h+='<div id="exp-cruz"></div>'+_expSec('exp-cruz-s','2. Condiciones cruzadas en vigilancia ('+K.length+')',K.length?k:'<p style="font-size:12px;color:var(--text3)">Ningún cruce junta '+GRAD_NX+' partidos mejorando a su titular.</p>',true);
  const lid=m=>m.cands.map(q=>{ const s=cerr(q.sel,C0,1e9); return {q,s,p:gradProb(s)}; }).filter(o=>o.s.length&&_grRoi(o.s)>0).sort((a,b)=>(b.p==null?-1:b.p)-(a.p==null?-1:a.p)||b.s.length-a.s.length||_grRoi(b.s)-_grRoi(a.s));
  const w='<p style="font-size:12px;color:var(--text3);margin:4px 0">La condición y línea que va primera en cada mercado, con los partidos de PRUEBA REAL. Solo aparecen las que tienen ROI positivo, ordenadas por seguridad (qué tan probable es que ganen de verdad y no por suerte: combina ROI, cuota y partidos: un ROI enorme con 2 o 3 partidos no pasa primero); con menos de 5 partidos todavía no hay seguridad. «Mín.» es el acierto mínimo para no perder. Sube sola al llegar a '+GRAD_N0+' partidos y a la meta de su cuota.</p>'
    +tabla('<th>mercado</th><th>la que va primera</th><th>línea</th><th>partidos</th><th>aciertos</th><th>P&L</th><th>ROI</th><th>seguridad</th><th>qué le falta</th>',porTipo(W,m=>{ const o=lid(m); if(!o.length)return '<td>'+m.merc+'</td><td colspan="8" style="color:var(--text3)">ninguna de sus condiciones gana hasta ahora</td>'; const a=o[0], n=a.s.length, e=expStats(a.s), f=[]; if(n<GRAD_N0)f.push((GRAD_N0-n)+(GRAD_N0-n===1?' partido':' partidos')); const mt=gradMeta(a.s,GRAD_META_IN); if(!(a.p>=mt))f.push('seguridad ≥ '+(a.p!=null&&pr(a.p)===pr(mt)?(100*mt).toFixed(1)+' % (tiene '+(100*a.p).toFixed(1)+' %)':pr(mt)));
      return '<td>'+m.merc+'</td><td style="white-space:normal">'+cond(a.q)+(o.length>1?'<details><summary style="cursor:pointer;font-size:11px;color:var(--accent,#378add)">ver las '+Math.min(5,o.length-1)+' siguientes</summary>'+o.slice(1,6).map(b=>'<div style="font-size:11px">'+b.q.c.id+' · '+b.q.txt+': '+b.s.length+' p · '+par(b.s)+' · '+sg(expStats(b.s).pl)+'u · '+pr(b.p)+'</div>').join('')+'</details>':'')+'</td><td style="white-space:normal"><b>'+a.q.txt+'</b></td><td>'+n+'/'+GRAD_N0+'</td><td>'+ac(e,a.s)+'</td><td style="'+col(e.pl)+'">'+sg(e.pl)+'</td><td style="'+col(e.roi)+'">'+pc(e.roi)+'</td><td>'+pr(a.p)+'</td><td>'+(m.vig?'solo vigilancia: el 1X2 nunca es PICK':f.join(' y '))+'</td>'; },'',9),W3)
    +(Z.length?'<p style="font-size:12px;color:var(--text3)">Sin ninguna condición encontrada en la exploración (no pueden subir): '+Z.map(m=>m.merc).sort().join('; ')+'.</p>':'');
  h+='<div id="exp-esp"></div>'+_expSec('exp-esp-s','3. En espera ('+W.length+' mercados)',w,true);
  return h; }
G._gradTodo=gradTodo; G._gradProb=gradProb; G._gradMeta=gradMeta; G._gradCupo=gradCupo; G._gradRender=_gradRender;
function renderExploracion(){
  const out=document.getElementById('exp-out'); if(!out)return;
  if(!G.EXP_CAND||!G.EXP_META){out.innerHTML='<p>No se cargó exp_candidatas.js.</p>';return;}
  const M=G.EXP_META, C=G.EXP_CAND, META=EXP_CONF;
  const rows=expFilas(_DATA); G._expRows=rows;
  const real=rows.filter(r=>r.id>M.corte_id&&r.win!=null), pend=rows.filter(r=>r.id>M.corte_id&&r.win==null);
  const nReal=new Set(real.map(r=>r.id)).size;
  const fFam=(document.getElementById('exp-fam')||{}).value||'todas', fNiv=(document.getElementById('exp-niv')||{}).value||'todos',
        fOrd=(document.getElementById('exp-ord')||{}).value||'tcomp', fCon=!!(document.getElementById('exp-con')||{}).checked;
  const res=C.map(c=>{ const sel=real.filter(r=>expCumple(c,r)); const s=expStats(sel);
    let est='en curso', ec='var(--text3)';
    if(s.p>=EXP_CONF){ if(s.roi-s.roiE>0&&s.upp-s.uppE>0){est='SE SOSTIENE';ec='var(--green,#2e9e5b)';} else if(s.roi+s.roiE<0){est='DESCARTADA';ec='var(--red,#d0453b)';} else est='sin concluir'; }
    else if(s.p>=EXP_DESC&&s.roi+s.roiE<0){est='DESCARTADA';ec='var(--red,#d0453b)';}
    return {c,s,sel,est,ec}; });
  // conjunto (cada línea una sola vez)
  const juntas=(f)=>{ const m=new Map(); for(const x of res) if(f(x.c)) for(const r of x.sel) m.set(r.id+'|'+r.key,r); return expStats([...m.values()]); };
  const jT=juntas(()=>true), jA=juntas(c=>c.nivel==='A'), jB=juntas(c=>c.nivel==='B'), jC=juntas(c=>c.nivel==='C');
  const cnt=k=>res.filter(x=>x.est===k).length;
  const nul=M.nulos, nC=nul.map(x=>x[0]), nA=nul.map(x=>x[1]), nCC=nul.map(x=>x[3]), avg=a=>a.reduce((p,q)=>p+q,0)/a.length;
  let lista=res.filter(x=>(fFam==='todas'||x.c.grupo.split(':')[0]===fFam)&&(fNiv==='todos'||x.c.nivel===fNiv)&&(!fCon||x.s.p>0));
  const key={tcomp:x=>-x.c.tcomp,upp:x=>-(x.s.upp==null?-99:x.s.upp),p:x=>-x.s.p,id:x=>x.c.id}[fOrd];
  lista.sort((a,b)=>{const ka=key(a),kb=key(b);return ka<kb?-1:ka>kb?1:0;});
  _expOrdenar(lista);
  const filaJ=(nom,s)=>'<tr><td>'+nom+'</td><td>'+s.p+'</td><td>'+s.n+'</td><td>'+(s.n?(100*s.w/s.n).toFixed(0)+' %':'—')+'</td><td>'+(s.cm?s.cm.toFixed(2):'—')+'</td><td style="'+col(s.pl)+'">'+sg(s.n?s.pl:null)+'</td><td style="'+col(s.roi)+'">'+pc(s.roi,s.roiE)+'</td><td style="'+col(s.upp)+'">'+(s.upp==null?'—':sg(s.upp)+(s.uppE!=null?' <span style="color:var(--text3)">±'+s.uppE.toFixed(2)+'</span>':''))+'</td></tr>';
  let h='';
  h+='<div id="exp-nav" style="font-size:12px;margin:0 0 8px;display:flex;gap:12px;flex-wrap:wrap"><b>Ir a:</b><a href="#exp-cand">Candidatas</a><a href="#exp-grad">Líneas a graduar</a><a href="#exp-cruz">Cruzadas</a><a href="#exp-esp">En espera</a><a href="#exp-jugar">Partidos a jugar</a><a href="#exp-sm">SM-E</a><a href="#exp-tk">TK-N</a><a href="#exp-ctx">CTX</a><a href="#exp-estilo">Estilo</a></div>';
  h+='<details style="margin:0 0 10px"><summary style="cursor:pointer;font-size:12px;font-weight:600">Cómo se armó y ¿cuánto de esto es azar? (ver)</summary><p style="font-size:12px;color:var(--text3);margin:6px 0 8px">Todas las líneas que se cotizaron en el d2 (goles, por equipo, totales, combinadas validadas y extra, estadísticas de Betano; '+rows.filter(r=>r.id<=M.corte_id&&r.win!=null).length.toLocaleString('es-ES')+' líneas resueltas de los partidos #001–#'+M.corte_id+') se cruzaron con '
    +'~45 variables (cuota, P implícita, P y EV del modelo, de M2 y de M3, λ, medias esperadas, línea − media, posición de la línea, favorito, local, puesto, posesión y remates esperados, cuotas de contexto del partido, liga, jornada). '
    +'Una regla = un mercado + hasta 2 condiciones con umbrales en cuantiles. El criterio es <b>ROI y P&L realizados</b> (1u por línea), no EV. Por mercado, los partidos se partieron por orden: el 60 % más antiguo para <b>buscar</b> y el 40 % más nuevo para <b>comprobar</b>; '
    +'quedó toda regla con ROI y u/partido positivos en las dos partes (búsqueda con t ≥ 1 y ≥ 8 partidos; comprobación con ≥ 4), quitando las casi repetidas. <b>Nivel A</b> = además la comprobación sola tiene t ≥ 1.645. <b>Nivel C</b> = las de ROI y P&L más altos en <b>todos</b> los partidos cerrados aunque no hayan pasado la comprobación por separado (t ≥ 1.5 sobre la muestra completa, ≥ 12 partidos; hasta 3 por mercado): lo más probable es que sean azar, y justamente por eso se dejan para que las contraste la PRUEBA REAL.</p>';
  h+='<div style="border:1px solid var(--border);border-radius:8px;padding:10px 12px;margin:0 0 12px;font-size:12px"><b>¿Cuánto de esto es azar?</b> Reglas probadas: <b>'+M.reglas_probadas.toLocaleString('es-ES')+'</b>. Con resultados simulados sin ninguna ventaja (mismos partidos, mismas cuotas, mismo acierto medio por mercado, 10 veces) el mismo procedimiento da '
    +'<b>'+Math.min(...nC)+'–'+Math.max(...nC)+'</b> candidatas (media '+avg(nC).toFixed(0)+'); con los datos reales salieron <b>'+M.real[0]+'</b>. De nivel A el azar da <b>'+Math.min(...nA)+'–'+Math.max(...nA)+'</b> (media '+avg(nA).toFixed(0)+') y los datos reales <b>'+M.real[1]+'</b>; de nivel C el azar da <b>'+Math.min(...nCC)+'–'+Math.max(...nCC)+'</b> (media '+avg(nCC).toFixed(0)+') y los datos reales <b>'+M.real[3]+'</b>. '
    +'Es decir: <b>casi todas pueden ser azar</b>; hay algo más de lo esperable en A y en C (señal de que alguna podría ser real), pero no se puede saber cuáles. Por eso nada se apuesta: <b>la PRUEBA REAL decide</b> (partidos con id &gt; '+M.corte_id+'; con <b>'+EXP_DESC+' partidos</b> con selección por regla solo se puede <b>descartar</b> («DESCARTADA» = ROI + ±90 % &lt; 0); con <b>'+EXP_CONF+'</b> se da el veredicto («SE SOSTIENE» = ROI − ±90 % &gt; 0 y u/partido − ±90 % &gt; 0). '
    +'Con 30–50 partidos el ±90 % ronda ±20–26 % y solo confirmaría ventajas enormes; con 100, ±14 %. <b>Comparaciones múltiples:</b> aunque ninguna regla tuviera ventaja, hasta ~5 % de las que lleguen a '+EXP_CONF+' partidos saldrían «SE SOSTIENE» por azar; una sola sostenida no prueba nada, cuenta si son bastantes más que esas o si siguen en pie con más partidos. '
    +'Reglas <b>fijadas el '+M.fecha+'</b>: no se cambian ni se agregan después de ver partidos nuevos (se generan con <code>exploracion/explorar.py</code>).</div></details>';
  h+='<div style="display:flex;align-items:center;gap:10px;font-size:12px;margin:0 0 8px"><div style="flex:0 0 200px;height:8px;border-radius:4px;background:var(--surface2);overflow:hidden"><div style="width:'+Math.min(100,nReal/META*100)+'%;height:100%;background:var(--accent,#378add)"></div></div><span><b>'+nReal+'</b> partidos cerrados posteriores al #'+M.corte_id+' · '
    +'SE SOSTIENE '+cnt('SE SOSTIENE')+' (esperables por azar ≈ '+Math.round(0.05*res.filter(x=>x.s.p>=EXP_CONF).length)+')' +' · DESCARTADA '+cnt('DESCARTADA')+' · sin concluir '+cnt('sin concluir')+' · en curso '+cnt('en curso')+'</span></div>';
  h+='<div style="font-size:12px;font-weight:600;margin:10px 0 4px">PRUEBA REAL — todas las candidatas juntas (cada línea cuenta una vez aunque la elijan varias)</div>';
  h+='<table class="hm-table" style="font-size:12px"><tr><th></th><th>partidos</th><th>líneas</th><th>acierto</th><th>cuota media</th><th>P&L</th><th>ROI ±90 %</th><th>u/partido ±90 %</th></tr>'+filaJ('Todas',jT)+filaJ('Nivel A',jA)+filaJ('Nivel B',jB)+filaJ('Nivel C',jC)+'</table>';
  h+='<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;font-size:12px;margin:14px 0 6px"><label><b>Familia</b> <select id="exp-fam" onchange="_expPg0();renderExploracion()" style="font-size:12px"><option value="todas">Todas</option>'+Object.entries(FAM).map(([k,v])=>'<option value="'+k+'"'+(k===fFam?' selected':'')+'>'+v+'</option>').join('')+'</select></label>'
    +'<label><b>Nivel</b> <select id="exp-niv" onchange="_expPg0();renderExploracion()" style="font-size:12px">'+[['todos','A, B y C'],['A','A'],['B','B'],['C','C']].map(([k,v])=>'<option value="'+k+'"'+(k===fNiv?' selected':'')+'>'+v+'</option>').join('')+'</select></label>'
    +'<label><b>Orden</b> <select id="exp-ord" onchange="_expResetOrden();_expPg0();renderExploracion()" style="font-size:12px">'+[['tcomp','fuerza en la comprobación'],['upp','PRUEBA REAL: u/partido'],['p','PRUEBA REAL: partidos'],['id','id']].map(([k,v])=>'<option value="'+k+'"'+(k===fOrd?' selected':'')+'>'+v+'</option>').join('')+'</select></label>'
    +'<label><input type="checkbox" id="exp-con" onchange="_expPg0();renderExploracion()"'+(fCon?' checked':'')+'> solo con partidos en PRUEBA REAL</label><span style="color:var(--text3)">'+lista.length+' de '+C.length+' candidatas</span></div>';
  const NPG=_expPg.n>=9999?lista.length||1:_expPg.n, NP=Math.max(1,Math.ceil(lista.length/NPG)); if(_expPg.p>=NP)_expPg.p=NP-1;
  const i0=_expPg.p*NPG, pagLista=lista.slice(i0,i0+NPG);
  const ctlPag='<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12px;margin:6px 0"><span style="color:var(--text3)">'+(lista.length?(i0+1)+'–'+(i0+pagLista.length)+' de '+lista.length:'0 candidatas')+'</span>'
    +'<button onclick="expPag(null,'+(_expPg.p-1)+')"'+(_expPg.p<=0?' disabled':'')+' style="font-size:12px">◀</button><span>pág. '+(_expPg.p+1)+'/'+NP+'</span><button onclick="expPag(null,'+(_expPg.p+1)+')"'+(_expPg.p>=NP-1?' disabled':'')+' style="font-size:12px">▶</button>'
    +'<label>por página <select onchange="expPag(+this.value,0)" style="font-size:12px">'+[10,20,50,100,9999].map(v=>'<option value="'+v+'"'+(v===_expPg.n?' selected':'')+'>'+(v===9999?'todas':v)+'</option>').join('')+'</select></label></div>';
  h+='<div id="exp-cand"></div>'+ctlPag;
  // ANTES (gris) y PRUEBA REAL (azul) separados por color de fondo y un borde grueso al empezar cada bloque
  const SA='background:var(--surface2);', SP='background:rgba(47,91,224,.09);', BL='border-left:2px solid var(--border3);';
  const plc=(v,ex)=>'<td style="'+ex+col(v)+'">'+sg(v)+'</td>';
  h+='<div id="exp-cand-t" style="overflow-x:auto"><table class="hm-table" style="font-size:13px;white-space:nowrap"><tr>'+_expTh('id','id','',' rowspan="2"')+_expTh('niv.','niv','',' rowspan="2"')+_expTh('mercado','merc','',' rowspan="2"')+_expTh('condiciones','cond','white-space:normal;min-width:240px',' rowspan="2"')
    +'<th colspan="7" style="text-align:center;'+SA+BL+'">ANTES · partidos #001–#'+M.corte_id+' (donde se encontró la regla)</th><th colspan="7" style="text-align:center;'+SP+BL+'">PRUEBA REAL · partidos con id &gt; '+M.corte_id+'</th>'+_expTh('estado','est',BL,' rowspan="2"')+'</tr>'
    +'<tr class="sub2">'+_expTh('líneas / part.','lin',SA+BL)+_expTh('P&L búsq.','plb',SA)+_expTh('ROI búsq.','roib',SA)+_expTh('P&L comprob.','plc',SA)+_expTh('ROI comprob.','roic',SA)+_expTh('P&L total','plt',SA)+_expTh('ROI total','roit',SA)
    +_expTh('part.','p',SP+BL)+_expTh('líneas','n',SP)+_expTh('acierto','ac',SP)+_expTh('cuota','cm',SP)+_expTh('P&L','pl',SP)+_expTh('ROI ±90 %','roi',SP)+_expTh('u/part. ±90 %','upp',SP)+'</tr>';
  for(const x of pagLista){ const c=x.c,s=x.s;
    h+='<tr><td>'+c.id+'</td><td>'+c.nivel+'</td><td>'+grupoTxt(c.grupo)+'</td><td style="white-space:normal">'+condTxt(c)+'<details ontoggle="expDetalle(this,&quot;'+c.id+'&quot;)"><summary style="cursor:pointer;font-size:11px;color:var(--accent,#378add)">qué líneas elige</summary><div></div></details></td>'
      +'<td style="'+SA+BL+'">'+c.tot.n+' / '+c.tot.p+'</td>'
      +plc(c.bus.pl,SA)+'<td style="'+SA+col(c.bus.roi)+'">'+pc(c.bus.roi)+' <span style="color:var(--text3)">('+c.bus.p+' p)</span></td>'
      +plc(c.comp.pl,SA)+'<td style="'+SA+col(c.comp.roi)+'">'+pc(c.comp.roi)+' <span style="color:var(--text3)">('+c.comp.p+' p)</span></td>'
      +'<td style="'+SA+col(c.tot.pl)+';font-weight:600">'+sg(c.tot.pl)+'</td><td style="'+SA+col(c.tot.roi)+'">'+pc(c.tot.roi,c.tot.roiE)+'</td>'
      +'<td style="'+SP+BL+'">'+s.p+'<span style="color:var(--text3)">/'+EXP_DESC+'·'+EXP_CONF+'</span></td><td style="'+SP+'">'+s.n+'</td><td style="'+SP+'">'+(s.n?(100*s.w/s.n).toFixed(0)+' %':'—')+'</td><td style="'+SP+'">'+(s.cm?s.cm.toFixed(2):'—')+'</td>'
      +'<td style="'+SP+col(s.n?s.pl:null)+';font-weight:600">'+sg(s.n?s.pl:null)+'</td><td style="'+SP+col(s.roi)+'">'+pc(s.roi,s.roiE)+'</td><td style="'+SP+col(s.upp)+'">'+(s.upp==null?'—':sg(s.upp)+(s.uppE!=null?' <span style="color:var(--text3)">±'+s.uppE.toFixed(2)+'</span>':''))+'</td>'
      +'<td style="'+BL+'color:'+x.ec+';font-weight:600">'+x.est+'</td></tr>'; }
  h+='</table></div>'+ctlPag;
  h+='<div id="exp-grad"></div>'+_gradRender(rows);
  // PARTIDOS A JUGAR (2026-12-13, a pedido): tabla visible bajo la primera tabla con las apuestas que habrían hecho las candidatas en cada partido analizado y aún sin resultado.
  // Cuando el partido se cierra (tiene resultado_partido) sale de esta tabla y pasa a contar en la PRUEBA REAL de arriba. Solo medición: 1u por línea, cada línea una sola vez.
  h+='<div id="exp-jugar"></div>';
  const fPn=(document.getElementById('exp-pnv')||{}).value||'todos';
  const NV={A:1,B:2,C:3}, nvOk=n=>fPn==='todos'||(fPn==='AB'?n!=='C':n===fPn);
  const abiertos=_DATA.filter(e=>{ const id=parseInt(e.id,10); return isFinite(id)&&id>M.corte_id&&!e.resultado_partido; }).sort((a,b)=>parseInt(a.id,10)-parseInt(b.id,10));
  const cNv=new Map(C.map(c=>[c.id,c.nivel]));
  h+='<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:22px 0 4px"><span style="font-size:13px;font-weight:700">Partidos a jugar — apuestas que habrían hecho las candidatas ('+abiertos.length+' partido'+(abiertos.length===1?'':'s')+' sin resultado)</span>'
    +'<label style="font-size:12px"><b>Niveles</b> <select id="exp-pnv" onchange="renderExploracion()" style="font-size:12px">'+[['todos','A, B y C'],['AB','A y B'],['A','solo A'],['B','solo B'],['C','solo C']].map(([k,v])=>'<option value="'+k+'"'+(k===fPn?' selected':'')+'>'+v+'</option>').join('')+'</select></label></div>';
  h+='<p style="font-size:12px;color:var(--text3);margin:0 0 6px">Cada línea cotizada del partido que cumple alguna regla fijada (columna «reglas»; entre paréntesis su nivel). Se cuenta una vez aunque la elijan varias, 1u por línea. Al cerrar el partido sale de esta tabla y entra en la PRUEBA REAL de arriba. Nada de esto se apuesta.</p>';
  if(!abiertos.length) h+='<p style="font-size:12px;color:var(--text3);border:1px dashed var(--border);border-radius:8px;padding:10px 12px">No hay partidos pendientes: todos los analizados ya tienen resultado. Aparecen aquí al cargar el próximo análisis.</p>';
  let tLin=0;
  for(const e of abiertos){ const id=parseInt(e.id,10); const rs=rows.filter(r=>r.id===id);
    const m=new Map(); for(const c of C){ if(!nvOk(c.nivel))continue; for(const r of rs) if(expCumple(c,r)){ const o=m.get(r.key)||{r,ids:[]}; o.ids.push(c.id); m.set(r.key,o); } }
    const L=[...m.values()].sort((a,b)=>{ const na=Math.min(...a.ids.map(i=>NV[cNv.get(i)])), nb=Math.min(...b.ids.map(i=>NV[cNv.get(i)])); return na-nb||b.ids.length-a.ids.length||a.r.etiqueta.localeCompare(b.r.etiqueta); });
    tLin+=L.length;
    h+='<details'+(e===abiertos[0]?' open':'')+' style="margin:10px 0"><summary style="cursor:pointer;font-size:12.5px"><b>#'+id+' '+e.partido+'</b> <span style="color:var(--text3)">'+(e.liga||'')+' · '+(e.fecha||'')+' '+(e.hora||'')+' · '+L.length+' línea'+(L.length===1?'':'s')+' de '+rs.length+' cotizadas</span></summary>';
    if(!L.length){ h+='<div style="font-size:13px;color:var(--text3)">ninguna regla elige líneas de este partido</div></details>'; continue; }
    const THs='position:sticky;top:0;background:var(--surface,#fff);z-index:1';
    h+='<div style="overflow:auto;max-height:300px"><table class="hm-table" style="font-size:13px"><tr><th style="'+THs+'">línea</th><th style="'+THs+'">cuota</th><th style="'+THs+'">nivel</th><th style="'+THs+'">reglas</th></tr>';
    for(const o of L){ const nv=['A','B','C'][Math.min(...o.ids.map(i=>NV[cNv.get(i)]))-1];
      h+='<tr><td style="white-space:normal">'+_expEtq(o.r)+'</td><td>'+(+o.r.cuota).toFixed(2)+'</td><td style="font-weight:600">'+nv+'</td><td style="white-space:normal;color:var(--text2)">'+o.ids.length+' · '+o.ids.map(i=>i+' <span style="color:var(--text3)">('+cNv.get(i)+')</span>').join(', ')+'</td></tr>'; }
    h+='</table></div></details>';
  }
  if(abiertos.length) h+='<div style="font-size:12px;margin:8px 0 0"><b>Total a jugar:</b> '+tLin+' líneas en '+abiertos.length+' partido'+(abiertos.length===1?'':'s')+' (1u cada una = '+tLin+'u en juego)</div>';
  h+=_expSec('exp-sm','Candidata SM-E — saques de meta con estilo',_smRender(M),false);
  h+=_expSec('exp-tk','Candidata TK-N — tackles con el nivel reciente',_tkRender(),false);
  h+=_expSec('exp-ctx','Filtros de contexto CTX',G._ctxRender?G._ctxRender():'',false);
  // estilo y estadísticas
  const hMain=h; h='';
  const E=G.EXP_ESTILO||{};
  const VE={pos:'posesión propia',posR:'posesión del rival',rem:'remates propios',remR:'remates que concede el rival',xg:'xG propio',xgR:'xG que concede el rival',loc:'local'};
  h+='<div style="font-size:12px;font-weight:600;margin:18px 0 4px">¿Importa el estilo (equipo ofensivo, dominante) en las estadísticas? — 653 partidos de SofaScore, fuera de muestra</div>';
  h+='<p style="font-size:12px;color:var(--text3);margin:0 0 6px">Para cada equipo y partido: la media del modelo vigente (tasa propia × tasa del rival, últimos 12) y el estilo previo al partido (promedios de los últimos 12). Se ajusta en el 60 % más antiguo y se mide en el 40 % más nuevo cuánto baja el error (deviance) al agregar el estilo. Efecto = cambio de la estadística por un desvío típico de la variable, con las demás fijas. Sin cuotas: dice si se predice mejor, no si se gana dinero.</p>';
  h+='<table class="hm-table" style="font-size:12px"><tr><th>estadística</th><th>equipo-partido (prueba)</th><th>mejora al agregar estilo</th><th>efectos más grandes</th></tr>';
  for(const [k,o] of Object.entries(E)){ const ef=Object.entries(o.efectos).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,3).map(([v,x])=>(VE[v]||v)+' '+(x>=0?'+':'')+x+' %').join(' · ');
    h+='<tr><td>'+(EST[k]||k)+'</td><td>'+o.n+' ('+o.prueba+')</td><td style="'+col(o.mejora_estilo)+';font-weight:600">'+(o.mejora_estilo>=0?'+':'')+o.mejora_estilo.toFixed(2)+' %</td><td>'+ef+'</td></tr>'; }
  h+='</table>';
  h=hMain+_expSec('exp-estilo','¿Importa el estilo (equipo ofensivo, dominante) en las estadísticas? — 653 partidos de SofaScore',h,false);
  out.innerHTML=EXP_CSS+h; _expAlinear(out);
}

// ── Candidata SM-E: saques de meta con la media ajustada por estilo (2026-12-06, a pedido; reglas FIJADAS antes de ver su resultado) ──
const SM_CORTE_ID=163, SM_DESC=70, SM_N=100;
const num=x=>(x===null||x===undefined||x===''||isNaN(+x))?null:+x;
function _smLineas(est){
  const L=[];
  for(const e of _DATA){ const sx=e.stats_extra; if(!sx||!sx.items)continue; const id=parseInt(e.id,10);
    for(const it of sx.items){ if(it.estadistica!==(est||'saques_meta')||it.prob_estilo==null||!it.cuota)continue;
      const E_=est||'saques_meta', mu=num((((sx.mu||{})[E_]||{})[it.ambito]||{}).mu), mue=num(((((sx.estilo||{})[E_])||{})[it.ambito]||{}).mu);
      L.push({id,key:it.ambito+'|'+it.lado+'|'+it.linea,amb:it.ambito,lado:it.lado,linea:it.linea,cuota:+it.cuota,p:it.prob/100,pe:it.prob_estilo/100,ev:it.ev_pct,eve:it.ev_estilo,win:it.acerto==null?null:!!it.acerto,mu,mue}); } }
  return L;
}
// Desglose «qué líneas elige» (2026-12-06, a pedido): ámbito (Total, o equipo favorito / desfavorecido por λ final), lado y
// línea − media del modelo vigente (redondeada a la unidad). Solo descriptivo.
function _smPat(x,idx){
  const e=idx.get(x.id); let amb='Total';
  if(x.amb!=='total'&&e){ const ll=+e.lambda_final_l, lv=+e.lambda_final_v, fav=x.amb==='local'?ll>=lv:lv>ll; amb=(fav?'fav':'desfav')+' ('+(x.amb==='local'?'local':'visita')+')'; }
    return amb+' · '+(x.lado==='over'?'Más':'Menos')+' · '+_pos(_posL(+x.linea,x.mu));
}
function _smDesglose(key,corte,reglas,Lc,tit){
  if(typeof _desHtml!=='function')return '';
  return _desHtml(key,corte,reglas.map(([n,f])=>[n.replace(/&gt;/g,'>'),f(Lc)]),{pat:_smPat,titulo:'Qué líneas elige cada regla (ámbito, lado y distancia de la línea a la media)',
    nota:'<b>Total</b> = línea del partido; en las de equipo, fav / desfav = equipo de mayor / menor λ final. <b>pos</b> = línea − línea promedio (media del modelo vigente para ese ámbito redondeada hacia abajo − 0.5; la media '+tit+' queda casi siempre a 0–1 unidad de la vigente; se agrupa por la vigente para no partir los grupos). En un «Más», negativo = más fácil; en un «Menos», positivo = más fácil.'});
}
// una línea por partido y ámbito (total, local, visita): la de mayor EV×P entre las que cumplen
function _smElegir(L,cond,ev,p){ const m=new Map(); for(const x of L){ if(!cond(x))continue; const k=x.id+'|'+x.amb, sc=x[ev]*x[p], o=m.get(k); if(!o||sc>o.sc||(sc===o.sc&&x[p]>o.x[p]))m.set(k,{x,sc}); } return [...m.values()].map(o=>o.x); }
function _smRender(M){
  const L=_smLineas(), Lc=L.filter(x=>x.win!=null);
  const reglas=[
    ['SM-E1 · principal: EV con estilo &gt; 0 (una línea por partido y ámbito, mayor EV×P con estilo)',L=>_smElegir(L,x=>x.eve>0,'eve','pe')],
    ['SM-E2 · solo lo que agrega el estilo: EV con estilo &gt; 0 y EV vigente ≤ 0',L=>_smElegir(L,x=>x.eve>0&&x.ev<=0,'eve','pe')],
    ['referencia · modelo vigente: EV &gt; 0 (misma forma de elegir)',L=>_smElegir(L,x=>x.ev>0,'ev','p')],
    ['control · todas las líneas «Más»',L=>L.filter(x=>x.lado==='over')],
    ['control · todas las líneas «Menos»',L=>L.filter(x=>x.lado==='under')]];
  const fila=(nom,s)=>'<tr><td style="white-space:normal">'+nom+'</td><td>'+s.p+'</td><td>'+s.n+'</td><td>'+(s.n?(100*s.w/s.n).toFixed(0)+' %':'—')+'</td><td>'+(s.cm?s.cm.toFixed(2):'—')+'</td><td style="'+col(s.n?s.pl:null)+'">'+sg(s.n?s.pl:null)+'</td><td style="'+col(s.roi)+'">'+pc(s.roi,s.roiE)+'</td><td style="'+col(s.upp)+'">'+(s.upp==null?'—':sg(s.upp)+(s.uppE!=null?' <span style="color:var(--text3)">±'+s.uppE.toFixed(2)+'</span>':''))+'</td></tr>';
  const cab='<tr><th>regla</th><th>partidos</th><th>líneas</th><th>acierto</th><th>cuota</th><th>P&L</th><th>ROI ±90 %</th><th>u/partido ±90 %</th></tr>';
  const tabla=real=>{ const sub=Lc.filter(x=>real?x.id>SM_CORTE_ID:x.id<=SM_CORTE_ID); return '<table class="hm-table" style="font-size:12px">'+cab+reglas.map(([n,f])=>fila(n,expStats(f(sub)))).join('')+'</table>'; };
  // calibración: solo el lado «Más» (el «Menos» es su complemento)
  const cal=real=>{ const O=Lc.filter(x=>x.lado==='over'&&(real?x.id>SM_CORTE_ID:x.id<=SM_CORTE_ID)); if(!O.length)return '<p style="font-size:12px;color:var(--text3)">Sin líneas cerradas todavía.</p>';
    const y=x=>x.win?1:0, cl=q=>Math.min(0.999,Math.max(0.001,q));
    const fuentes=[['modelo vigente',x=>x.p],['con estilo',x=>x.pe],['cuota (1/cuota ÷ 1.06)',x=>1/x.cuota/1.06]];
    return '<table class="hm-table" style="font-size:12px"><tr><th>probabilidad de «Más»</th><th>líneas</th><th>P media</th><th>acierto real</th><th>Brier ×100</th><th>log-loss</th></tr>'
      +fuentes.map(([n,f])=>{ const N=O.length, pm=O.reduce((a,x)=>a+f(x),0)/N, ac=O.reduce((a,x)=>a+y(x),0)/N, br=O.reduce((a,x)=>a+Math.pow(f(x)-y(x),2),0)/N, ll=-O.reduce((a,x)=>a+(y(x)?Math.log(cl(f(x))):Math.log(1-cl(f(x)))),0)/N;
        return '<tr><td>'+n+'</td><td>'+N+'</td><td>'+(100*pm).toFixed(1)+' %</td><td>'+(100*ac).toFixed(1)+' %</td><td>'+(100*br).toFixed(2)+'</td><td>'+ll.toFixed(4)+'</td></tr>'; }).join('')+'</table>'; };
  const nReal=new Set(Lc.filter(x=>x.id>SM_CORTE_ID).map(x=>x.id)).size;
  const E=(G.EXP_ESTILO||{}).saques_meta;
  let h='<div style="font-size:13px;font-weight:700;margin:22px 0 4px">Candidata SM-E — saques de meta con la media ajustada por estilo</div>';
  h+='<p style="font-size:12px;color:var(--text3);margin:0 0 6px">El modelo vigente de saques de meta solo mira cuántos saques hace el equipo y cuántos provoca el rival en sus últimos 12 partidos; no sabe quién es local ni quién domina. '
    +'La versión con estilo multiplica esa media por un factor fijo según la posesión, los remates y el xG previos de los dos equipos y según quién es local (coeficientes ajustados el 2026-12-06 con 806 equipo-partido de SofaScore; fuera de muestra bajó el error '+(E?E.mejora_estilo.toFixed(1):'~8')+' % y mejoró en 4 de 5 bloques de tiempo y en 4 de 5 ligas). '
    +'Regla de lectura del factor: el local y el equipo con más xG hacen menos saques de meta (el rival remata menos). La media con estilo se guarda aparte (<code>stats_extra.estilo</code>, <code>prob_estilo</code> / <code>ev_estilo</code> en cada línea): <b>no cambia ninguna probabilidad ni apuesta</b>. '
    +'Los partidos #001–#'+SM_CORTE_ID+' se rellenaron con datos anteriores a cada partido (la media vigente recalculada coincide con la guardada en los 60), pero los coeficientes se ajustaron con datos que incluyen esos partidos: esa fila es optimista. '
    +'<b>Reglas fijadas antes de ver su resultado con cuotas</b>; prueba real = id &gt; '+SM_CORTE_ID+', con '+SM_DESC+' partidos con líneas de saques de meta (Betano no siempre las publica) solo se puede descartar (ROI + ±90 % &lt; 0); con '+SM_N+', veredicto. Se sostiene si SM-E1 cumple ROI − ±90 % &gt; 0 y u/partido − ±90 % &gt; 0 y le gana a la referencia vigente.</p>';
  h+='<div style="display:flex;align-items:center;gap:10px;font-size:12px;margin:0 0 8px"><div style="flex:0 0 200px;height:8px;border-radius:4px;background:var(--surface2);overflow:hidden"><div style="width:'+Math.min(100,nReal/SM_N*100)+'%;height:100%;background:var(--accent,#378add)"></div></div><span><b>'+nReal+'</b> de '+SM_N+' partidos con saques de meta cerrados posteriores al #'+SM_CORTE_ID+'</span></div>';
  h+='<div style="font-size:12px;font-weight:600;margin:8px 0 4px">PRUEBA REAL (id &gt; '+SM_CORTE_ID+')</div>'+tabla(true)+cal(true);
  h+='<div style="font-size:12px;font-weight:600;margin:12px 0 4px">Partidos #001–#'+SM_CORTE_ID+' (optimista)</div>'+tabla(false)+cal(false);
  h+=_smDesglose('sme',SM_CORTE_ID,reglas,Lc,'con estilo');
  return h;
}
// ── Candidata TK-N: tackles con la media corregida por el NIVEL reciente de la liga (2026-12-06, a pedido; reglas FIJADAS) ──
// prob_estilo / ev_estilo de las líneas de tackles = media vigente × (media de los últimos 100 equipo-partido de la liga ÷ base de 400).
const TK_CORTE_ID=163, TK_DESC=70, TK_N=100;
function _tkRender(){
  const L=_smLineas('tackles'), Lc=L.filter(x=>x.win!=null);
  const reglas=[
    ['TK-N1 · principal: EV con nivel &gt; 0 (una línea por partido y ámbito, mayor EV×P con nivel)',L=>_smElegir(L,x=>x.eve>0,'eve','pe')],
    ['TK-N2 · solo lo que agrega el nivel: EV con nivel &gt; 0 y EV vigente ≤ 0',L=>_smElegir(L,x=>x.eve>0&&x.ev<=0,'eve','pe')],
    ['TK-N3 · solo «Más» del total: EV con nivel &gt; 0 (una línea por partido)',L=>_smElegir(L,x=>x.amb==='total'&&x.lado==='over'&&x.eve>0,'eve','pe')],
    ['referencia · modelo vigente: EV &gt; 0 (misma forma de elegir)',L=>_smElegir(L,x=>x.ev>0,'ev','p')],
    ['control · todas las líneas «Más»',L=>L.filter(x=>x.lado==='over')],
    ['control · una línea «Más» por partido y ámbito, la de cuota más cercana a 1.90',L=>{ const m=new Map(); for(const x of L){ if(x.lado!=='over')continue; const k=x.id+'|'+x.amb, d=Math.abs(x.cuota-1.9), o=m.get(k); if(!o||d<o.d)m.set(k,{x,d}); } return [...m.values()].map(o=>o.x); }],
    ['control · todas las líneas «Menos»',L=>L.filter(x=>x.lado==='under')]];
  const fila=(nom,s)=>'<tr><td style="white-space:normal">'+nom+'</td><td>'+s.p+'</td><td>'+s.n+'</td><td>'+(s.n?(100*s.w/s.n).toFixed(0)+' %':'—')+'</td><td>'+(s.cm?s.cm.toFixed(2):'—')+'</td><td style="'+col(s.n?s.pl:null)+'">'+sg(s.n?s.pl:null)+'</td><td style="'+col(s.roi)+'">'+pc(s.roi,s.roiE)+'</td><td style="'+col(s.upp)+'">'+(s.upp==null?'—':sg(s.upp)+(s.uppE!=null?' <span style="color:var(--text3)">±'+s.uppE.toFixed(2)+'</span>':''))+'</td></tr>';
  const cab='<tr><th>regla</th><th>partidos</th><th>líneas</th><th>acierto</th><th>cuota</th><th>P&L</th><th>ROI ±90 %</th><th>u/partido ±90 %</th></tr>';
  const tabla=real=>{ const sub=Lc.filter(x=>real?x.id>TK_CORTE_ID:x.id<=TK_CORTE_ID); return '<table class="hm-table" style="font-size:12px">'+cab+reglas.map(([n,f])=>fila(n,expStats(f(sub)))).join('')+'</table>'; };
  const cal=real=>{ const O=Lc.filter(x=>x.lado==='over'&&(real?x.id>TK_CORTE_ID:x.id<=TK_CORTE_ID)); if(!O.length)return '<p style="font-size:12px;color:var(--text3)">Sin líneas cerradas todavía.</p>';
    const y=x=>x.win?1:0, cl=q=>Math.min(0.999,Math.max(0.001,q));
    const fuentes=[['modelo vigente',x=>x.p],['con nivel de la liga',x=>x.pe],['cuota (1/cuota ÷ 1.06)',x=>1/x.cuota/1.06]];
    return '<table class="hm-table" style="font-size:12px"><tr><th>probabilidad de «Más»</th><th>líneas</th><th>P media</th><th>acierto real</th><th>Brier ×100</th><th>log-loss</th></tr>'
      +fuentes.map(([n,f])=>{ const N=O.length, pm=O.reduce((a,x)=>a+f(x),0)/N, ac=O.reduce((a,x)=>a+y(x),0)/N, br=O.reduce((a,x)=>a+Math.pow(f(x)-y(x),2),0)/N, ll=-O.reduce((a,x)=>a+(y(x)?Math.log(cl(f(x))):Math.log(1-cl(f(x)))),0)/N;
        return '<tr><td>'+n+'</td><td>'+N+'</td><td>'+(100*pm).toFixed(1)+' %</td><td>'+(100*ac).toFixed(1)+' %</td><td>'+(100*br).toFixed(2)+'</td><td>'+ll.toFixed(4)+'</td></tr>'; }).join('')+'</table>'; };
  const nReal=new Set(Lc.filter(x=>x.id>TK_CORTE_ID).map(x=>x.id)).size;
  let h='<div style="font-size:13px;font-weight:700;margin:22px 0 4px">Candidata TK-N — tackles con la media corregida por el nivel reciente de la liga</div>';
  h+='<p style="font-size:12px;color:var(--text3);margin:0 0 6px">El modelo vigente usa como nivel de la liga la media de sus últimos 400 equipo-partido (casi toda la temporada). Los tackles vienen subiendo y esa base va atrasada: en los partidos más recientes el real superó a la media del modelo en ~0.9 tackles por equipo. '
    +'La corrección multiplica la media por (media de los últimos <b>100</b> equipo-partido de la liga ÷ base); N se eligió con el 60 % más antiguo de 806 equipo-partido de SofaScore y en el 40 % más nuevo bajó el error 1.5 % (deviance), con 4 de 6 bloques de tiempo y 3 de 5 ligas a favor: <b>mejora chica e irregular</b>. '
    +'Con las cuotas del d2 (#001–#'+TK_CORTE_ID+', 52 partidos) predijo mejor que la cuota (tabla de probabilidad abajo), pero en ese tramo casi todo «Más» ganó: la casa también iba atrasada, así que el modelo puede no estar aportando nada que no dé apostar «Más» a ciegas. Por eso las reglas se comparan con esos controles. '
    +'Se guarda aparte (<code>stats_extra.estilo.tackles</code>, <code>prob_estilo</code> / <code>ev_estilo</code>): <b>no cambia ninguna probabilidad ni apuesta</b>. N y k fijados el 2026-12-06 (<code>exploracion/tackles_nivel.py</code>). '
    +'<b>Las reglas se escribieron después de mirar #001–#'+TK_CORTE_ID+'</b> (esa fila es optimista); prueba real = id &gt; '+TK_CORTE_ID+', con '+TK_DESC+' partidos con líneas de tackles solo se puede descartar (ROI + ±90 % &lt; 0); con '+TK_N+', veredicto. Se sostiene si TK-N1 cumple ROI − ±90 % &gt; 0 y u/partido − ±90 % &gt; 0, le gana a la referencia vigente <b>y al control «una línea Más por partido»</b>, y la P con nivel sigue con menor Brier que la cuota.</p>';
  h+='<div style="display:flex;align-items:center;gap:10px;font-size:12px;margin:0 0 8px"><div style="flex:0 0 200px;height:8px;border-radius:4px;background:var(--surface2);overflow:hidden"><div style="width:'+Math.min(100,nReal/TK_N*100)+'%;height:100%;background:var(--accent,#378add)"></div></div><span><b>'+nReal+'</b> de '+TK_N+' partidos con tackles cerrados posteriores al #'+TK_CORTE_ID+'</span></div>';
  h+='<div style="font-size:12px;font-weight:600;margin:8px 0 4px">PRUEBA REAL (id &gt; '+TK_CORTE_ID+')</div>'+tabla(true)+cal(true);
  h+='<div style="font-size:12px;font-weight:600;margin:12px 0 4px">Partidos #001–#'+TK_CORTE_ID+' (optimista)</div>'+tabla(false)+cal(false);
  h+=_smDesglose('tkn',TK_CORTE_ID,reglas,Lc,'con nivel de la liga');
  return h;
}
G.renderExploracion=renderExploracion; G.gradMercados=gradMercados; G.expCondTxt=condTxt; G.expPag=expPag; G._expPg0=_expPg0; G.expOrden=expOrden; G._expResetOrden=()=>{_expSort={k:null,d:0};};
})(typeof window!=='undefined'?window:globalThis);

// ── Filtros de contexto: ¿las otras cuotas del partido promueven o evitan lo que ya se juega? (2026-12-09, a pedido; solo medición) ──
// Salen de un barrido de 59 variables de contexto sobre todo lo cotizado del d2 (out/cuotas_contexto_build.py y _buscar.py,
// out/INFORME_cuotas_contexto_d2.md): un filtro = una condición; pasa si dentro gana (o pierde) más que fuera en el 60 % antiguo y en el
// 40 % nuevo de los partidos #001–#166. Globalmente lo encontrado NO se distingue del azar (264 filtros frente a 229–385 con el contexto
// barajado); estas tres son las que tocan apuestas que se juegan. Umbrales FIJOS: no se cambian tras ver partidos nuevos.
//   CTX-R · REMATE R1 · evitar con P(favorito) ≥ 0.6219 (1X2 sin margen; favorito = mayor λ final)
//   CTX-C · COMBO · evitar con cuota del empate ≤ 4.452
//   CTX-H6 · PICK H6 (DO del favorito) · promover con cuota de victoria del favorito ≥ 2.37
(function(G){
'use strict';
const CTX_CORTE_ID=166, CTX_DESC=70, CTX_N=100;
function ctxCuotas(p){
  const cu={};
  [...(p.apuestas||[]),...(p.watchlist||[])].forEach(w=>{ const m=w.mercado||''; if(w.cuota&&w.tipo!=='COMBINADA'&&w.tipo!=='POR_EQUIPO'&&m.indexOf('+')<0&&!(m in cu)) cu[m]=+w.cuota; });
  return cu;
}
const CTX_FILTROS=[
  {id:'CTX-R',tipo:'evita',apuesta:'REMATE R1',txt:'P(favorito) ≥ 62 % (1X2 sin margen; cuota del favorito ≈ ≤ 1.44)',
   sel:a=>a.tipo==='REMATE', val:(cu,favL)=>{ const l=cu.victoria_local,x=cu.empate,v=cu.victoria_visit; if(!l||!x||!v) return null; const ov=1/l+1/x+1/v; return (1/(favL?l:v))/ov; }, dentro:v=>v>=0.6219},
  {id:'CTX-C',tipo:'evita',apuesta:'COMBO',txt:'cuota del empate ≤ 4.45 (partido parejo)',
   sel:a=>a.tipo==='COMBO', val:cu=>cu.empate||null, dentro:v=>v<=4.452},
  {id:'CTX-H6',tipo:'promueve',apuesta:'PICK H6 · DO del favorito',txt:'cuota de victoria del favorito ≥ 2.37 (favorito débil)',
   sel:a=>a.tipo==='PICK'&&a.hipotesis==='H6', val:(cu,favL)=>(favL?cu.victoria_local:cu.victoria_visit)||null, dentro:v=>v>=2.37}];
function ctxFilas(DATA){
  const out=[];
  (DATA||[]).forEach(p=>{
    if(p.lambda_final_l==null||p.lambda_final_v==null) return;
    const cu=ctxCuotas(p), favL=+p.lambda_final_l>=+p.lambda_final_v, id=parseInt(p.id,10);
    (p.apuestas||[]).forEach(a=>{
      CTX_FILTROS.forEach(f=>{
        if(!f.sel(a)) return; const v=f.val(cu,favL); if(v==null) return;
        const win=a.estado==='GANADA'?true:(a.estado==='PERDIDA'?false:null);
        out.push({f:f.id,id,partido:p.partido,fecha:p.fecha,hora:p.hora,etiqueta:a.etiqueta,cuota:+a.cuota,win,valor:v,dentro:f.dentro(v)});
      });
    });
  });
  return out;
}
G.ctxFilas=ctxFilas; G.CTX_FILTROS=CTX_FILTROS;
if(typeof document==='undefined') return;
const sg=x=>x==null?'—':(x>=0?'+':'')+x.toFixed(2);
const pc=(x,e)=>x==null?'—':((x>=0?'+':'')+(x*100).toFixed(1)+' %'+(e!=null&&isFinite(e)?' <span style="color:var(--text3)">±'+(e*100).toFixed(0)+'</span>':''));
const col=x=>x==null?'':(x>0?'color:var(--green,#2e9e5b)':'color:var(--red,#d0453b)');
function veredicto(f,sIn,sOut){
  if(sIn.p<CTX_DESC) return '<span style="color:var(--text3)">faltan '+(CTX_DESC-sIn.p)+' partidos dentro para poder descartar</span>';
  const ok=f.tipo==='evita'?(sIn.roi+sIn.roiE<0&&sIn.roi<sOut.roi):(sIn.roi-sIn.roiE>0&&sIn.upp-sIn.uppE>0&&sIn.roi>sOut.roi);
  const desc=f.tipo==='evita'?(sIn.roi-sIn.roiE>0):(sIn.roi+sIn.roiE<0);
  if(desc) return '<b style="color:var(--red,#d0453b)">DESCARTADA</b>';
  if(sIn.p<CTX_N) return '<span style="color:var(--text3)">sin veredicto hasta '+CTX_N+' partidos dentro</span>';
  return ok?'<b style="color:var(--green,#2e9e5b)">SE SOSTIENE</b>':'<b>NO SE SOSTIENE</b>';
}
G._ctxRender=function(){
  const F=ctxFilas(typeof _DATA!=='undefined'?_DATA:G._DATA), C=F.filter(x=>x.win!=null);
  const cab='<tr><th>filtro</th><th>muestra</th><th>lado</th><th>partidos</th><th>acierto</th><th>cuota</th><th>P&amp;L</th><th>ROI ±90 %</th><th>u/partido ±90 %</th></tr>';
  const fila=(f,mu,lado,s,b)=>'<tr'+(b?' style="background:var(--surface2);font-weight:600"':'')+'><td style="white-space:normal">'+f+'</td><td>'+mu+'</td><td>'+lado+'</td><td>'+s.p+'</td><td>'+(s.n?(100*s.w/s.n).toFixed(0)+' %':'—')+'</td><td>'+(s.cm?s.cm.toFixed(2):'—')+'</td><td style="'+col(s.n?s.pl:null)+'">'+sg(s.n?s.pl:null)+'</td><td style="'+col(s.roi)+'">'+pc(s.roi,s.roiE)+'</td><td style="'+col(s.upp)+'">'+(s.upp==null?'—':sg(s.upp)+(s.uppE!=null?' <span style="color:var(--text3)">±'+s.uppE.toFixed(2)+'</span>':''))+'</td></tr>';
  let filas='', prog='';
  CTX_FILTROS.forEach(f=>{
    const L=C.filter(x=>x.f===f.id), pre=L.filter(x=>x.id<=CTX_CORTE_ID), nue=L.filter(x=>x.id>CTX_CORTE_ID);
    const st=G.expStats, iR=st(nue.filter(x=>x.dentro)), oR=st(nue.filter(x=>!x.dentro));
    const nom='<b>'+f.id+'</b> · '+f.apuesta+' · <b>'+f.tipo+'</b> si '+f.txt;
    filas+=fila(nom,'PRUEBA REAL (#'+String(CTX_CORTE_ID+1).padStart(3,'0')+'+)','dentro',iR,true)+fila('','PRUEBA REAL','fuera',oR)
      +fila('','#001–#'+CTX_CORTE_ID+' (optimista)','dentro',st(pre.filter(x=>x.dentro)))+fila('','#001–#'+CTX_CORTE_ID+' (optimista)','fuera',st(pre.filter(x=>!x.dentro)))
      +'<tr><td colspan="9" style="font-size:13px;padding-bottom:10px">Veredicto: '+veredicto(f,iR,oR)+'</td></tr>';
    prog+='<div style="display:flex;align-items:center;gap:10px;font-size:12px;margin:0 0 4px"><div style="flex:0 0 160px;height:8px;border-radius:4px;background:var(--surface2);overflow:hidden"><div style="width:'+Math.min(100,iR.p/CTX_N*100)+'%;height:100%;background:var(--accent,#378add)"></div></div><span>'+f.id+': <b>'+iR.p+'</b> de '+CTX_N+' partidos dentro del filtro</span></div>';
  });
  const pend=F.filter(x=>x.win==null&&x.dentro);
  let h='<div style="font-size:13px;font-weight:700;margin:22px 0 4px">Filtros de contexto — ¿las otras cuotas del partido promueven o evitan lo que ya se juega?</div>';
  h+='<p style="font-size:12px;color:var(--text3);margin:0 0 6px">Barrido del 2026-12-09 sobre las 22.456 líneas con resultado del d2: cada línea con las 59 cuotas y estimaciones de la casa de su partido (1X2, DO, Over/Under, BTTS, hándicap, córners, remates/a puerta/córners esperados, líneas de faltas, tackles…). '
    +'Filtro = una condición; pasa si dentro del filtro el mercado gana (o pierde) más que fuera en el 60 % antiguo <b>y</b> en el 40 % nuevo de #001–#'+CTX_CORTE_ID+'. '
    +'<b>Globalmente no se distingue del azar</b>: pasaron 264 filtros y, con el contexto barajado entre partidos, pasan 229–385. Estas tres son las que tocan apuestas que se juegan; ninguna se pudo contrastar fuera del d2 (en el d1 de sep–nov falta el 1X2). '
    +'Solo medición: no cambian ninguna apuesta. Umbrales fijos; prueba real = id &gt; '+CTX_CORTE_ID+'. Con '+CTX_DESC+' partidos dentro del filtro solo se descarta; con '+CTX_N+', veredicto. '
    +'«Evita» se sostiene si dentro ROI + ±90 % &lt; 0 y rinde menos que fuera; «promueve», si dentro ROI − ±90 % &gt; 0, u/partido − ±90 % &gt; 0 y rinde más que fuera.</p>';
  h+=prog+'<table class="hm-table" style="font-size:12px;margin-top:6px">'+cab+filas+'</table>';
  if(pend.length) h+='<p style="font-size:12px;margin:8px 0 0">Pendientes dentro de un filtro: '+pend.map(x=>'#'+String(x.id).padStart(3,'0')+' '+x.partido+' · '+x.etiqueta+' @'+x.cuota+' ('+x.f+')').join(' · ')+'</p>';
  return h;
};
})(typeof window!=='undefined'?window:globalThis);
