// Tab «Ideal» (2026-12-25, a pedido; solo d2, solo medición): seguimiento por partido SOLO con los 8 mercados que eligió el usuario.
// No define reglas nuevas: llama a las mismas funciones que las tarjetas del tab Remates y de Exploración, así que las cifras deben coincidir con ellas.
//  · REMATE    D1-E con veto de M2 (_d1vSep.si)            · A PUERTA  con M3, solo local (_m3lSep.b, cuota ≥ 2.50)      · CÓRNERS  K1 solo favorito con M2 (_k1fSep.fav)
//  · ESTADÍSTICAS  E217, E210, E235 y E255 con su línea FIJA (la de «Líneas a graduar» del 2026-12-25). Si esa tabla cambia de línea o de condición, aquí no cambia.
// Prueba real: id > CORTE. No agregar ni quitar mercados según cómo vayan los partidos nuevos, salvo que el usuario lo pida.
(function(G){
'use strict';
const CORTE=253;
const EST=[['E217','10','Faltas · total · Menos'],['E210','desfav · 20','Faltas · por equipo · Menos'],['E235','fav · -20','Offsides · por equipo · Menos'],['E255','0','Saques de banda · total · Más']];
// A PUERTA · TOTAL (E072, pos −1): agregado el 2026-12-25 a pedido, antes de cerrar ningún partido de la prueba. Los nombres «por equipo» / «total» se usan SOLO en este tab.
const TOT=[['E072','m-2','pos −1','remates a puerta del partido · Más']];
const MK=[['r','REMATES · POR EQUIPO','D1-E con veto de M2'],['p','A PUERTA · POR EQUIPO','M3, solo local, cuota ≥ 2.50'],['E072','A PUERTA · TOTAL','Más, pos −1 (E072)'],['k','CÓRNERS','K1 solo del favorito, con M2'],...EST.map(e=>[e[0],'ESTADÍSTICAS',e[2]+' ('+e[0]+')'])];
const LIG=[['E0','Premier League'],['SP1','LaLiga'],['I1','Serie A'],['D1','Bundesliga'],['F1','Ligue 1']];
const PG={n:20,p:0,f:'todos',l:'todas',o:new Set()}, g3='color:var(--text3)';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const NOM={faltas:'Faltas',offsides:'Offsides',saques_banda:'Saques de banda',saques_meta:'Saques de meta',tackles:'Tackles'};

function apuestas(){ // [{id,p,mk,txt,cuota,win}]; win=null si el partido no se ha cerrado
  const P=new Map(_DATA.map(p=>[+p.id,p])), out=[];
  // Por jugar: las mismas líneas con un acierto ficticio, solo para que las funciones de elección (que nunca lo miran) las acepten.
  const pend=_DATA.filter(p=>!p.resultado_partido&&p.mu_ml&&p.mu_m3&&p.mu_equipo).map(p=>Object.assign({},p,{watchlist:(p.watchlist||[]).map(w=>Object.assign({},w,{acerto:false}))}));
  [[_m2Entradas(),1],[pend,0]].forEach(([E,cerr])=>{ const L=_m2Lineas(E);
    [['r',_d1vSep(L).si],['p',_m3lSep(L).b],['k',_k1fSep(L).fav]].forEach(([mk,S])=>S.forEach(x=>out.push({id:x.id,p:P.get(x.id),mk,txt:x.et,cuota:x.cuota,win:cerr?x.win:null}))); });
  const M=gradMercados(expFilas(_DATA));
  TOT.forEach(([c,k])=>M.forEach(m=>m.cands.filter(q=>q.c.id===c&&q.k===k).forEach(q=>q.sel.forEach(r=>{ const p=P.get(r.id); if(r.win==null&&p.resultado_partido) return;
    out.push({id:r.id,p,mk:c,txt:'Remates a puerta del partido Over '+r.f.linea,cuota:+r.cuota,win:r.win==null?null:!!r.win}); }))));
  EST.forEach(([c,k])=>M.forEach(m=>m.cands.filter(q=>q.c.id===c&&q.k===k).forEach(q=>q.sel.forEach(r=>{
    const p=P.get(r.id), [,est,amb,lado,lin]=r.key.split('|'), eq=p.partido.split(' vs '); if(r.win==null&&p.resultado_partido) return;
    out.push({id:r.id,p,mk:c,txt:(amb==='total'?'':eq[amb==='local'?0:1]+' ')+(amb==='total'?NOM[est]+' del partido':NOM[est])+' '+(lado==='over'?'Over':'Under')+' '+lin,cuota:+r.cuota,win:r.win==null?null:!!r.win}); }))));
  const o=MK.map(m=>m[0]); return out.map(x=>Object.assign(x,{a:{}})).sort((a,b)=>a.id-b.id||o.indexOf(a.mk)-o.indexOf(b.mk));
}
// Dato real de la línea (remates, a puerta, córners o estadística). Sin stats_reales oficiales se usa stats_provisional y lleva «*».
function real(x){
  const p=x.p, s=p.stats_reales||p.stats_provisional, pr=!p.stats_reales; let v=null, q=false;
  if(x.win==null) return null;
  const loc=x.txt.startsWith(p.partido.split(' vs ')[0]+' ')?'local':'visit';
  const n=o=>o==null?null:+o, tot=(a,b)=>a==null||b==null?null:+a + +b;
  if(x.mk==='E072'){ v=s?tot(s.local_ST,s.visit_ST):null; q=pr; }
  else if(x.mk==='r'||x.mk==='p'||x.mk==='k'){ v=s?n(s[loc+'_'+{r:'S',p:'ST',k:'C'}[x.mk]]):null; q=pr; }
  else { const R=((p.stats_extra||{}).real||{})[{E217:'faltas',E210:'faltas',E235:'offsides',E255:'saques_banda'}[x.mk]]; v=!R?null:x.mk==='E210'||x.mk==='E235'?n(R[loc]):tot(R.local,R.visit); }
  return v==null?null:{v,q};
}
const pl=x=>x.win==null?null:x.win?x.cuota-1:-1, suma=l=>l.reduce((a,x)=>a+(pl(x)||0),0), u2=v=>'<span class="'+_mejCl(v)+'">'+_mejSg(v,2)+'u</span>';
const cab='<colgroup><col style="width:17%"><col><col style="width:11%"><col style="width:13%"><col style="width:11%"><col style="width:13%"></colgroup><thead><tr><th style="text-align:left">Mercado</th><th style="text-align:left">Línea</th><th class="num">Cuota</th><th class="num">Resultado</th><th class="num" title="Lo que pasó en el partido. Con * es provisional: falta el dato oficial.">Dato real</th><th class="num">P&amp;L</th></tr></thead>';
const tipo=mk=>MK.find(m=>m[0]===mk);
function bloque(p,l,ac){
  const g=l.filter(x=>x.win).length, j=l.filter(x=>x.win!=null).length;
  return '<tr style="background:var(--surface2)"><td colspan="3" style="text-align:left;white-space:normal"><b>'+esc(p.partido)+'</b>'+(p.resultado_partido?' <b>'+esc(p.resultado_partido)+'</b>':'')+' <span style="font-size:11px;'+g3+'">#'+p.id+' · '+p.liga+' · '+p.fecha+' '+(p.hora||'')+(+p.id>CORTE?' · prueba real':'')+'</span></td>'
    +(p.resultado_partido?'<td class="num"><b>'+(l.length?g+' de '+j:'—')+'</b></td><td></td><td class="num"><b>'+(l.length?u2(suma(l)):'—')+'</b><div style="font-size:11px;'+g3+'">acum. '+_mejSg(ac,1)+'u</div></td>':'<td class="num" style="'+g3+'">por jugar</td><td></td><td class="num">—</td>')+'</tr>'
    +(l.length?l.map(x=>'<tr><td style="text-align:left;white-space:normal" title="'+esc(tipo(x.mk)[2])+'">'+tipo(x.mk)[1]+'</td><td style="text-align:left;white-space:normal">'+esc(x.txt)+'</td><td class="num">'+x.cuota.toFixed(2)+'</td><td class="num">'+(x.win==null?'<span style="'+g3+'">pendiente</span>':x.win?'✅ ganada':'❌ perdida')+'</td><td class="num" data-real>'+(r=>r?'<b>'+r.v+'</b>'+(r.q?'*':''):'—')(real(x))+'</td><td class="num">'+(x.win==null?'—':u2(pl(x)))+'</td></tr>').join('')
      :'<tr><td colspan="6" style="text-align:left;'+g3+'">Ningún mercado cumple su condición: no se juega.</td></tr>');
}
const tabla=f=>'<div class="table-wrap"><table class="hm-table" style="width:100%;min-width:620px;table-layout:fixed">'+cab+'<tbody>'+f+'</tbody></table></div>';

function renderIdeal(){
  const out=document.getElementById('ideal-out'); if(!out) return;
  const DL=PG.l==='todas'?_DATA:_DATA.filter(p=>p.liga===PG.l), A=apuestas().filter(x=>PG.l==='todas'||x.p.liga===PG.l), C=A.filter(x=>x.win!=null), nue=C.filter(x=>x.id>CORTE), ant=C.filter(x=>x.id<=CORTE);
  const por=new Map(); A.forEach(x=>{ if(!por.has(x.id)) por.set(x.id,[]); por.get(x.id).push(x); });
  const tt=(t,s)=>'<div style="font-size:14px;font-weight:700;margin:22px 0 '+(s?2:6)+'px">'+t+'</div>'+(s?'<p style="font-size:12px;'+g3+';margin:0 0 6px">'+s+'</p>':'');
  const res=(l)=>_hipTabla('Mercado',_hipFila('<b>TODOS</b>',l,{b:1})+MK.map(m=>_hipFila('<b>'+m[1]+'</b> · '+m[2],l.filter(x=>x.mk===m[0]))).join(''));
  // Por liga: cada fila se abre con un clic y muestra sus mercados. sec: 'n' (prueba real) o 'a' (anteriores). Las filas con onclick quedan fuera del orden por columna de tema.js.
  const pol=(l,sec)=>'<div style="margin:14px 0 6px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b style="font-size:13px">Por liga</b><span style="font-size:12px;'+g3+'">toca una liga para ver sus mercados</span><button onclick="idealLiga(\''+sec+'\')" style="font-size:12px;padding:3px 10px">Abrir / cerrar todas</button></div>'
    +_hipTabla('Liga / mercado',LIG.map(([k,t])=>{ const q=l.filter(x=>x.p.liga===k), id=sec+k, ab=PG.o.has(id);
      return _hipFila('<span data-fl="'+id+'" style="display:inline-block;width:16px">'+(ab?'▾':'▸')+'</span><b>'+t+'</b>',q,{b:1}).replace('<tr style="','<tr onclick="idealLiga(\''+sec+'\',\''+k+'\')" style="cursor:pointer;')
        +MK.map(m=>_hipFila('<b>'+m[1]+'</b> · '+m[2],q.filter(x=>x.mk===m[0]),{sub:1}).replace('<tr style="','<tr data-lg="'+id+'" style="'+(ab?'':'display:none;'))).join(''); }).join('')).replace(' table-wrap-scroll',''), nl=PG.l==='todas'?'':' · '+LIG.find(x=>x[0]===PG.l)[1];
  let h='<p style="font-size:13px;margin:0 0 4px;line-height:1.55">Qué pasa si en cada partido se juegan <b>solo estos 8 mercados</b>, 1u por apuesta y como máximo una por mercado. Se actualiza solo al cargar, al cambiar las cuotas 40 minutos antes y al cerrar cada partido. Solo medición: no se apuesta y no cambia el tab Apuestas.</p>'
    +'<div style="margin:12px 0 0;font-size:13px"><b>Liga</b> <select id="ideal-liga" onchange="idealPag(0,null,this.value)" style="font-size:13px;margin-left:6px">'+[['todas','Todas las ligas'],...LIG].map(([k,t])=>'<option value="'+k+'"'+(PG.l===k?' selected':'')+'>'+t+'</option>').join('')+'</select> <span style="font-size:12px;'+g3+'">cambia todo el tab</span></div>';
  h+=tt('Prueba real — partidos nuevos (desde el #'+(CORTE+1)+')'+nl)+res(nue)+(nl?'':pol(nue,'n'));
  h+=tt('Partidos anteriores (#001 – #'+CORTE+') — optimista'+nl,'Los 8 mercados se eligieron mirando estos mismos partidos, así que aquí tienen que salir bien. Las estadísticas de Betano solo tienen cuotas desde el #107.')+res(ant)+(nl?'':pol(ant,'a'));
  const pd=DL.filter(p=>!p.resultado_partido).sort((a,b)=>(a.fecha+(a.hora||'')).localeCompare(b.fecha+(b.hora||'')));
  h+=tt('Por jugar')+(pd.length?tabla(pd.map(p=>bloque(p,por.get(+p.id)||[])).join('')):'<p style="font-size:12px;'+g3+'">No hay partidos pendientes'+(nl?' de esta liga':' cargados')+'.</p>');
  let ac=0; const J=DL.filter(p=>p.resultado_partido).sort((a,b)=>a.id-b.id).map(p=>{ const l=por.get(+p.id)||[]; if(+p.id===CORTE+1) ac=0; ac+=suma(l); return {p,l,ac}; }).reverse();
  const V=J.filter(o=>PG.f==='todos'?o.l.length:PG.f==='real'?+o.p.id>CORTE:o.l.some(x=>x.mk===PG.f)), np=Math.max(1,Math.ceil(V.length/PG.n)); PG.p=Math.min(PG.p,np-1);
  const bt=(d,t,off)=>'<button onclick="idealPag('+(PG.p+d)+')"'+(off?' disabled':'')+' style="font-size:14px;padding:3px 11px">'+t+'</button>';
  h+='<div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin:22px 0 6px"><span style="font-size:14px;font-weight:700">Partidos jugados</span><select onchange="idealPag(0,this.value)" style="font-size:12px">'
    +[['todos','Todos los que tuvieron apuesta'],['real','Solo prueba real'],...MK.map(m=>[m[0],'Con '+m[1]+' · '+m[2]])].map(([k,t])=>'<option value="'+k+'"'+(PG.f===k?' selected':'')+'>'+t+'</option>').join('')+'</select>'
    +'<span style="font-size:12px;'+g3+'">'+V.length+' partidos</span>'+bt(-1,'‹',!PG.p)+'<span style="font-size:12px">'+(PG.p+1)+' de '+np+'</span>'+bt(1,'›',PG.p>=np-1)+'</div>'
    +'<p style="font-size:11px;'+g3+';margin:0 0 6px">«acum.» suma todos los mercados desde el #001 y vuelve a 0 en el #'+(CORTE+1)+', donde empieza la prueba real. «Dato real» es lo que pasó en el partido; con * es provisional, hasta que llegue el dato oficial.</p>'
    +(V.length?tabla(V.slice(PG.p*PG.n,PG.p*PG.n+PG.n).map(o=>bloque(o.p,o.l,o.ac)).join('')):'<p style="font-size:12px;'+g3+'">Todavía no hay partidos cerrados aquí.</p>');
  h+='<details style="margin-top:18px"><summary style="cursor:pointer;font-size:13px;font-weight:600">Cuándo se juega cada mercado</summary><ul style="font-size:12px;line-height:1.6;margin:8px 0 0 18px">'
    +'<li><b>REMATES · POR EQUIPO:</b> remates totales del local, línea con EV del engine mayor que 0 y mayor EV × P. No se juega si M2 le da a esa línea un EV de −20 % o menos.</li>'
    +'<li><b>A PUERTA · POR EQUIPO:</b> remates a puerta del local, cuota ≥ 2.50, EV de M3 mayor que 0 y mayor EV × P.</li>'
    +TOT.map(([c,k,t,n])=>'<li><b>A PUERTA · TOTAL:</b> '+n+', '+c+', '+expCondTxt((G.EXP_CAND||[]).find(x=>x.id===c))+'. Línea: '+t+', una por debajo de la línea promedio del partido.</li>').join('')
    +'<li><b>CÓRNERS:</b> córners del favorito (mayor λ final), cuota ≥ 1.60, EV de M2 mayor que 0 y mayor EV × P.</li>'
    +EST.map(([c,k,t])=>{ const r=(G.EXP_CAND||[]).find(x=>x.id===c), a=k.split(' · '); return '<li><b>'+t+':</b> '+c+', '+expCondTxt(r)+'. Línea: '+(a[1]?(a[0]==='fav'?'del favorito, ':'del desfavorecido, '):'')+'la más cercana a '+_mejSg(+a[a.length-1],0).replace('-','−').replace('+0','0')+' % de la media.</li>'; }).join('')+'</ul></details>';
  out.innerHTML=h;
}
G.renderIdeal=renderIdeal; G._idealApuestas=apuestas; G._idealReal=real;
G.idealLiga=(sec,k)=>{ const ids=(k?[k]:LIG.map(x=>x[0])).map(x=>sec+x), abrir=!ids.every(i=>PG.o.has(i));
  ids.forEach(i=>{ if(abrir) PG.o.add(i); else PG.o.delete(i); document.querySelectorAll('#ideal-out tr[data-lg="'+i+'"]').forEach(t=>{ t.style.display=abrir?'':'none'; }); const f=document.querySelector('#ideal-out [data-fl="'+i+'"]'); if(f) f.textContent=abrir?'▾':'▸'; }); };
G.idealPag=(p,f,l)=>{ PG.p=Math.max(0,p); if(f) PG.f=f; if(l) PG.l=l; const y=window.scrollY; renderIdeal(); window.scrollTo(0,y); };
})(window);
