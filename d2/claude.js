// Tab «P% de Claude» (2026-12-30, a pedido; solo d2, solo medición). La regla y las P% están en claude_p.py (entry.claude); cuota y acierto salen del watchlist.
(function(G){
const N_META=100, g3='color:var(--text3)', MG=1.06;
const MERC=[['remates','Remates'],['remates_puerta','Remates al arco'],['corners_equipo','Córners']], NM=Object.fromEntries(MERC);
const MOT={dt:'DT nuevo',rotacion:'Rotación',bajas:'Bajas',arquero:'Arquero suplente',estilo:'Choque de estilos',motivacion:'Qué se juega',clima:'Clima',arbitro:'Árbitro',otro:'Otro'};
const REAL={remates:'S',remates_puerta:'ST',corners_equipo:'C'};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const EV=(x,f)=>x[f||'final']*x.cuota-1, evT=x=>'<span class="'+_mejCl(EV(x))+'">'+_mejSg(EV(x)*100,1)+' %</span>';
const vale=p=>p.claude&&p.claude.a_ciegas!==false;
function lineas(p){ // une claude.lineas con la cuota, la P del engine y el acierto del watchlist
  const W={}; (p.watchlist||[]).concat(p.apuestas||[]).forEach(w=>{ const k=w.mercado+'_over'+w.linea; if(w.linea!=null&&w.cuota&&!W[k]) W[k]=w; });
  const L=p.claude.lineas, out={};
  Object.keys(L).forEach(k=>{ const w=W[k]; if(!w) return; const m=k.match(/^(local|visit)_(remates_puerta|remates|corners_equipo)_over/); if(!m) return;
    const win=w.acerto!=null?w.acerto:w.estado==='GANADA'?true:w.estado==='PERDIDA'?false:null;
    out[k]={k,id:+p.id,p,lado:m[1],merc:m[2],linea:+w.linea,et:w.etiqueta,cuota:+w.cuota,win,a:w,
      ciego:L[k][0]/100,mezcla:L[k][1]/100,final:L[k][2]/100,engine:+w.prob/100,m2:w.prob_ml!=null?+w.prob_ml/100:null,casa:Math.min(0.995,1/w.cuota/MG)}; });
  return out;
}
// media y ±90% con un dato por partido (las líneas de un mismo partido se parecen entre sí)
function porPartido(L,f){ const by={}; L.forEach(x=>{ (by[x.id]=by[x.id]||[]).push(f(x)); });
  const v=Object.values(by).map(a=>a.reduce((s,z)=>s+z,0)/a.length), n=v.length; if(!n) return null;
  const m=v.reduce((a,b)=>a+b,0)/n, sd=n>1?Math.sqrt(v.reduce((a,b)=>a+(b-m)*(b-m),0)/(n-1)):0; return {n,m,e:n>1?1.645*sd/Math.sqrt(n):null}; }
const pm=(o,d)=>o?(o.m>=0?'+':'')+o.m.toFixed(d)+(o.e!=null?' <span style="'+g3+'">±'+o.e.toFixed(d)+'</span>':''):'—';
const tit=(t,s)=>'<div style="font-size:14px;font-weight:700;margin:22px 0 4px">'+t+'</div>'+(s?'<p style="font-size:12px;'+g3+';margin:0 0 6px;line-height:1.5">'+s+'</p>':'');
const tabla=(cab,filas)=>'<div class="table-wrap"><table class="hm-table" style="width:100%"><thead><tr>'+cab.map((c,i)=>'<th'+(i?' class="num"':' style="text-align:left"')+'>'+c+'</th>').join('')+'</tr></thead><tbody>'+filas+'</tbody></table></div>';
const fila=(c,b)=>'<tr'+(b?' style="background:var(--surface2);font-weight:600"':'')+'>'+c.map((x,i)=>'<td'+(i?' class="num"':' style="text-align:left"')+'>'+x+'</td>').join('')+'</tr>';

function porJugar(P){
  if(!P.length) return '<p style="font-size:12px;'+g3+'">No hay partidos pendientes con P% de Claude.</p>';
  return P.map(p=>{ const c=p.claude, L=lineas(p), el=c.elegidas.final.map(k=>L[k]).filter(Boolean), aj=(c.ajuste&&c.ajuste.items)||[];
    return '<div style="border:1px solid var(--border);border-radius:8px;padding:10px 12px;margin:0 0 10px"><b>'+esc(p.partido)+'</b> <span style="font-size:11px;'+g3+'">#'+p.id+' · '+p.fecha+' '+(p.hora||'')+(vale(p)?'':' · no cuenta: se estimó después del engine')+'</span>'
      +(el.length?tabla(['Elegida','Cuota','Claude','Mezcla','Engine','Cuota sin margen','EV'],el.map(x=>fila([esc(x.et),x.cuota.toFixed(2),'<b>'+(x.final*100).toFixed(0)+' %</b>',(x.mezcla*100).toFixed(0)+' %',(x.engine*100).toFixed(0)+' %',(x.casa*100).toFixed(0)+' %',evT(x)])).join('')):'<p style="font-size:12px;margin:6px 0">Ninguna línea con cuota desde 1.60.</p>')
      +'<div style="font-size:12px;margin-top:6px;line-height:1.5"><b>A ciegas:</b> '+esc(c.ciego.motivo)+'</div><div style="font-size:12px;line-height:1.5"><b>Ajuste:</b> '
      +(!c.ajuste?'pendiente':aj.length?aj.map(a=>esc(NM[a.k.replace(/^(local|visit)_/,'')])+' '+(a.k.startsWith('local')?'local':'visita')+' '+(a.pct>0?'+':'')+a.pct+' % — '+(MOT[a.motivo]||a.motivo)+': '+esc(a.texto)).join('; '):'ninguno, queda la mezcla')+'</div></div>'; }).join('');
}

function renderClaude(){
  const out=document.getElementById('claude-out'); if(!out) return;
  const T=_DATA.filter(p=>p.claude), C=T.filter(p=>p.resultado_partido&&vale(p)), P=T.filter(p=>!p.resultado_partido).sort((a,b)=>(a.fecha+(a.hora||'')).localeCompare(b.fecha+(b.hora||'')));
  const LL=new Map(C.map(p=>[p,lineas(p)])), all=C.flatMap(p=>Object.values(LL.get(p))).filter(x=>x.win!=null), n=new Set(all.map(x=>x.id)).size;
  let h='<p style="font-size:13px;margin:0 0 10px;line-height:1.55">Antes de ver el engine y las cuotas, Claude estima cuántos remates, remates al arco y córners hará cada equipo. Después parte de una <b>mezcla fija</b> (mitad cuota, mitad engine) y la mueve <b>solo si tiene un motivo concreto</b>. '
    +'La pregunta es si ese ajuste acierta más que la mezcla sola. <b>No se apuesta</b> y no suma al P&amp;L.</p>'
    +'<div style="display:flex;gap:10px;align-items:center;font-size:12px;margin:0 0 12px"><b>'+n+' de '+N_META+' partidos cerrados</b><div style="flex:0 1 260px;height:7px;border-radius:4px;background:var(--surface2);overflow:hidden"><div style="height:100%;width:'+Math.min(100,n/N_META*100)+'%;background:var(--accent,#3b82f6)"></div></div></div>';
  h+=tit('Por jugar')+porJugar(P);
  if(!n) h+=tit('Resultados')+'<p style="font-size:12px;'+g3+'">Todavía no hay partidos cerrados con P% de Claude. Aquí saldrá quién acierta más y cuánto habrían dado las líneas elegidas.</p>';
  else {
    const FU=[['final','Claude (final)'],['ciego','Claude a ciegas'],['mezcla','Mezcla fija (control)'],['engine','Engine'],['m2','M2'],['casa','Cuota sin margen']];
    const A=all.filter(x=>x.m2!=null), br=(x,f)=>(x[f]-(x.win?1:0))**2*100;
    h+=tit('¿Quién acierta más?','Error de la P% en todas las líneas cotizadas, un dato por partido: <b>más bajo es mejor</b>. La última columna compara con la mezcla: negativo = acierta más que ella.')
      +tabla(['Fuente'].concat(MERC.map(m=>m[1]),['Todo','Contra la mezcla ±90%']),FU.map(([f,t])=>fila([t].concat(MERC.map(m=>{ const o=porPartido(A.filter(x=>x.merc===m[0]),x=>br(x,f)); return o?o.m.toFixed(1):'—'; }),
        [A.length?porPartido(A,x=>br(x,f)).m.toFixed(1):'—',f==='mezcla'?'—':pm(porPartido(A,x=>br(x,f)-br(x,'mezcla')),2)]),f==='final')).join(''));
    // medias a ciegas contra lo real
    const M=[]; C.forEach(p=>{ const s=p.stats_reales; if(!s||!p.mu_equipo) return; ['local','visit'].forEach(l=>MERC.forEach(([m])=>{ const r=s[l+'_'+REAL[m]]; if(r==null) return;
      M.push({id:+p.id,m,r,ciego:p.claude.ciego.mu[l][m],base:p.claude.ciego.base[l][m],engine:p.mu_equipo[l]&&p.mu_equipo[l][m],m2:p.mu_ml&&p.mu_ml[l]&&p.mu_ml[l][m]}); })); });
    const M2=M.filter(x=>x.engine!=null&&x.m2!=null);
    if(M2.length) h+=tit('¿Cuánto se equivoca cada uno en las cantidades?','Diferencia media entre lo esperado y lo real, por equipo. «Punto de partida» es la cuenta simple de la que sale Claude, sin su criterio.')
      +tabla(['Fuente'].concat(MERC.map(m=>m[1])),[['ciego','Claude a ciegas'],['base','Punto de partida'],['engine','Engine'],['m2','M2']].map(([f,t])=>fila([t].concat(MERC.map(([m])=>{ const o=porPartido(M2.filter(x=>x.m===m),x=>Math.abs(x[f]-x.r)); return o?o.m.toFixed(2):'—'; })),f==='ciego')).join(''));
    // elegidas
    const el=(f,m)=>C.flatMap(p=>p.claude.elegidas[f].map(k=>LL.get(p)[k])).filter(x=>x&&x.win!=null&&(!m||x.merc===m));
    const ap=t=>C.flatMap(p=>(p.apuestas||[]).filter(a=>a.tipo===t&&(a.estado==='GANADA'||a.estado==='PERDIDA')).map(a=>({id:+p.id,cuota:+a.cuota,win:a.estado==='GANADA',a,p})));
    const REF={remates:['R1 vigente',ap('REMATE')],remates_puerta:['S1 vigente',ap('PUERTA')],corners_equipo:['K1 con el engine',_m2Elegir(_m2Lineas(C),'corners_equipo','e')]};
    h+=tit('Líneas elegidas','Una línea por equipo y mercado (hasta 6 por partido), con cuota desde 1.60 y <b>sin exigir EV</b>. R1, S1 y K1 también eligen por equipo, pero exigen EV &gt; 0; se comparan en los mismos partidos.')
      +_hipTabla('Selección',_hipFila('<b>Claude (final)</b>',el('final'),{b:1})+_hipFila('Control: mezcla fija',el('mezcla'))+_hipFila('Claude a ciegas',el('ciego'),{sub:1})
      +MERC.map(([m,t])=>_hipFila('<b>'+t+'</b> · Claude',el('final',m))+_hipFila('mezcla fija',el('mezcla',m),{sub:1})+_hipFila(REF[m][0],REF[m][1],{sub:1})).join(''));
    // lado: favorito = mayor λ final (empate: local), como en el resto del tablero
    const fav=x=>((+x.p.lambda_final_l>=+x.p.lambda_final_v)===(x.lado==='local')), LD=[['Favorito',fav],['No favorito',x=>!fav(x)],['Local',x=>x.lado==='local'],['Visita',x=>x.lado==='visit']], e6=el('final');
    h+=tit('¿En qué equipo acierta?','Las mismas líneas elegidas, separadas por equipo. Favorito = el de mayor λ final.')
      +_hipTabla('Equipo',LD.map(([t,f])=>_hipFila('<b>'+t+'</b>',e6.filter(f),{b:1})+MERC.map(([m,n])=>_hipFila(n,e6.filter(x=>x.merc===m&&f(x)),{sub:1})).join('')).join(''));
    // EV
    const Q=all.filter(x=>x.cuota>=1.60), ef=el('final'), BE=[['EV mayor de +10 %',.10,9],['EV de +5 a +10 %',.05,.10],['EV de 0 a +5 %',0,.05],['EV de −5 a 0 %',-.05,0],['EV de −10 a −5 %',-.10,-.05],['EV menor de −10 %',-9,-.10]];
    h+=tit('¿El EV separa las buenas de las malas?','EV con la P% final de Claude. Si sirve, las filas de arriba deben rendir más que las de abajo.')
      +_hipTabla('Elegidas',_hipFila('<b>Con EV &gt; 0</b>',ef.filter(x=>EV(x)>0),{b:1})+_hipFila('<b>Con EV ≤ 0</b>',ef.filter(x=>EV(x)<=0),{b:1})+MERC.map(([m,t])=>_hipFila(t+' · EV &gt; 0',ef.filter(x=>x.merc===m&&EV(x)>0),{sub:1})+_hipFila(t+' · EV ≤ 0',ef.filter(x=>x.merc===m&&EV(x)<=0),{sub:1})).join(''))
      +'<div style="height:10px"></div>'+_hipTabla('Todas las líneas con cuota desde 1.60',BE.map(([t,a,b])=>_hipFila(t,Q.filter(x=>EV(x)>a&&EV(x)<=b))).join(''));
    // motivos
    const mo={}; let na=0; C.forEach(p=>((p.claude.ajuste&&p.claude.ajuste.items)||[]).forEach(a=>{ const ls=Object.values(LL.get(p)).filter(x=>x.win!=null&&x.lado+'_'+x.merc===a.k); if(!ls.length) return; na++;
      const d=ls.reduce((s,x)=>s+br(x,'final')-br(x,'mezcla'),0)/ls.length; (mo[a.motivo]=mo[a.motivo]||[]).push({id:+p.id,d}); }));
    h+=tit('¿Qué motivos sirven?','Cada ajuste cuenta como uno. «Mejoró» = la P% ajustada quedó más cerca del resultado que la mezcla.')
      +(na?tabla(['Motivo','Ajustes','Mejoró','Error contra la mezcla ±90%'],Object.keys(mo).sort((a,b)=>mo[b].length-mo[a].length).map(k=>{ const v=mo[k],b=v.filter(x=>x.d<0).length; return fila([MOT[k]||k,v.length,b+' ('+(b/v.length*100).toFixed(0)+' %)',pm(porPartido(v,x=>x.d),2)]); }).join('')):'<p style="font-size:12px;'+g3+'">Todavía sin ajustes en partidos cerrados.</p>');
    // partidos
    h+=tit('Partidos jugados')+tabla(['Partido','Línea elegida','Cuota','P% Claude','EV','P&amp;L'],C.slice().sort((a,b)=>b.id-a.id).map(p=>{ const e=p.claude.elegidas.final.map(k=>LL.get(p)[k]).filter(Boolean), nom='<b>'+esc(p.partido)+'</b> '+esc(p.resultado_partido)+' <span style="font-size:11px;'+g3+'">#'+p.id+'</span>';
      return e.length?e.map((x,i)=>fila([i?'':nom,(x.win==null?'':x.win?'✅ ':'❌ ')+esc(x.et),x.cuota.toFixed(2),(x.final*100).toFixed(0)+' %',evT(x),x.win==null?'—':_mejU(x.win?x.cuota-1:-1)])).join(''):fila([nom,'ninguna','—','—','—','—']); }).join(''));
  }
  const inv=T.filter(p=>!vale(p)).length;
  h+='<details style="margin-top:18px"><summary style="cursor:pointer;font-size:13px;font-weight:600">Reglas</summary><ul style="font-size:12px;line-height:1.6;margin:8px 0 0 18px">'
    +'<li><b>A ciegas:</b> se guarda con su hora antes del engine y no se puede reescribir. Si llega después, el partido no cuenta'+(inv?' ('+inv+' hasta ahora)':'')+'.</li>'
    +'<li><b>Mezcla fija:</b> mitad cuota sin margen (se supone 6 %) y mitad engine. Es el control.</li>'
    +'<li><b>Ajuste:</b> mueve la cantidad esperada como máximo ±10 %, con motivo escrito. Se cierra al empezar el partido.</li>'
    +'<li><b>Elección:</b> cuota desde 1.60, una línea por equipo y mercado (hasta 6 por partido), sin filtro de EV. Si alguna tiene EV &gt; 0, la de mayor EV × P%; si ninguna, la de mayor EV.</li>'
    +'<li><b>Cuotas:</b> las de 40 minutos antes del saque, cuando se capturan.</li>'
    +'<li><b>Decisión:</b> con '+N_META+' partidos. El criterio de Claude sirve si su error contra la mezcla, con su ±90 %, queda por debajo de 0. La regla no se cambia antes.</li></ul></details>';
  out.innerHTML=h;
}
G.renderClaude=renderClaude;
})(window);
