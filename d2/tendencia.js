// Tab «Tendencia · 3 líneas» (2026-12-25, a pedido; solo d2, solo medición). La regla y la elección están en tendencia.py; aquí solo se muestra entry.tendencia.
(function(G){
const CORTE=253, N_META=100;
let PG={n:20,p:0,f:'todas'};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const g3='color:var(--text3)';
function filas(){
  return _DATA.filter(p=>p.tendencia).map(p=>{ const T=p.tendencia, et={}; T.patas.forEach(x=>et[x.k]=x);
    const patas=T.elegido!=null?T.trios[T.elegido].patas.map(k=>et[k]):[];
    return {p,T,id:+p.id,patas,real:+p.id>CORTE,cerr:!!p.resultado_partido}; });
}
const bet=(r,n)=>{ // n = nº de patas (las primeras n, por exceso); 3 = el trío con su precio
  const ls=r.patas.slice(0,n); if(!ls.length||ls.some(x=>x.acerto==null)) { if(n<3||r.T.acerto==null) return null; }
  const cuota=n===3?r.T.cuota:ls.reduce((a,x)=>a*x.cuota,1)*Math.pow(0.967,n-1), win=n===3?r.T.acerto:ls.every(x=>x.acerto);
  return {id:r.id,cuota,win,p:r.p,a:{}}; };
const bets=(R,n)=>R.filter(r=>r.cerr).map(r=>bet(r,n)).filter(Boolean);
const pata=(x,det)=>'<span style="white-space:normal">'+(x.acerto==null?'':x.acerto?'✅ ':'❌ ')+esc(x.etiqueta)+' <span style="'+g3+'">@'+x.cuota.toFixed(2)+'</span></span>'
  +(det?'<div style="font-size:11px;'+g3+'">se cumple '+x.cumple.toFixed(0)+' % · su liga '+x.liga.toFixed(0)+' %</div>':'');
const precio=T=>T.cuota==null?'—':'<b>'+T.cuota.toFixed(2)+'</b>'+(T.precio==='betano'?'':' <span style="'+g3+'" title="producto de las cuotas con el descuento medio de Betano; falta cotizar las 3 juntas">est.</span>');
const EST={juega:'En rango',cuota_baja:'Cuota baja (&lt; 1.50)',sin_3:'Sin 3 líneas',no_combinable:'Betano no las combina',fuera_de_rango:'Fuera de rango'};

function renderTendencia3(){
  const out=document.getElementById('tri-out'); if(!out) return;
  const R=filas(), J=R.filter(r=>r.T.estado==='juega'), Bj=R.filter(r=>r.T.estado==='cuota_baja');
  const ant=x=>x.filter(r=>!r.real), nue=x=>x.filter(r=>r.real), nR=bets(nue(J),3).length;
  let h='<p style="font-size:13px;margin:0 0 10px;line-height:1.55">De cada partido salen <b>las 3 líneas que más se repiten en ese cruce</b> (lo que hace el equipo y lo que concede su rival) <b>por encima de lo normal en su liga</b>, de temas distintos, jugadas juntas. '
    +'Va aparte de los COMBO: no suma a su P&amp;L y <b>no se apuesta</b>.</p>'
    +'<div style="display:flex;gap:10px;align-items:center;font-size:12px;margin:0 0 12px"><b>Prueba real: '+nR+' de '+N_META+'</b><div style="flex:0 1 260px;height:7px;border-radius:4px;background:var(--surface2);overflow:hidden"><div style="height:100%;width:'+Math.min(100,nR/N_META*100)+'%;background:var(--accent,#3b82f6)"></div></div><span style="'+g3+'">partidos en rango posteriores al #'+CORTE+'</span></div>';
  const tab=(t,f)=>'<div style="font-size:13px;font-weight:600;margin:14px 0 6px">'+t+'</div>'+_hipTabla('Qué se juega',f(J,Bj));
  const F=sel=>(j,b)=>_hipFila('<b>TENDENCIA: 3 líneas, cuota 1.50 – 2.50</b>',bets(sel(j),3),{b:1})+_hipFila('comparar: solo las 2 primeras',bets(sel(j),2),{sub:1})+_hipFila('comparar: solo la primera',bets(sel(j),1),{sub:1})+_hipFila('Cuota baja: 3 líneas a menos de 1.50 (no se juega)',bets(sel(b),3));
  h+=tab('PRUEBA REAL — partidos nuevos (desde el #254)',F(nue))+tab('Partidos con los que se armó la regla (#001 – #253) — optimista',F(ant))
    +'<p style="font-size:11px;'+g3+';margin:6px 0 0">1u por partido. Las filas «comparar» usan los mismos partidos, con cuota estimada. En los partidos anteriores al #254 la cuota de las 3 juntas también es estimada (producto × 0.967²): nunca se cotizaron.</p>';
  // por jugar
  const P=R.filter(r=>!r.cerr).sort((a,b)=>(a.p.fecha+(a.p.hora||'')).localeCompare(b.p.fecha+(b.p.hora||'')));
  h+='<div style="font-size:14px;font-weight:700;margin:22px 0 6px">Por jugar</div>';
  h+=P.length?'<div class="table-wrap"><table class="hm-table" style="width:100%;min-width:760px;table-layout:fixed"><thead><tr><th style="text-align:left;width:21%">Partido</th><th style="text-align:left">Línea 1</th><th style="text-align:left">Línea 2</th><th style="text-align:left">Línea 3</th><th class="num" style="width:9%">Cuota</th><th style="text-align:left;width:11%">Estado</th></tr></thead><tbody>'
    +P.map(r=>'<tr><td style="text-align:left"><b>'+esc(r.p.partido)+'</b><div style="font-size:11px;'+g3+'">#'+r.p.id+' · '+r.p.fecha+' '+(r.p.hora||'')+'</div></td>'+[0,1,2].map(i=>'<td style="text-align:left">'+(r.patas[i]?pata(r.patas[i],1):'—')+'</td>').join('')+'<td class="num">'+precio(r.T)+'</td><td style="text-align:left">'+EST[r.T.estado]+'</td></tr>').join('')+'</tbody></table></div>'
    :'<p style="font-size:12px;'+g3+'">No hay partidos pendientes cargados.</p>';
  // temas
  const by={}; J.concat(Bj).filter(r=>r.cerr).forEach(r=>r.patas.forEach(x=>{ if(x.acerto==null) return; const o=by[x.tema]=by[x.tema]||[[],[]]; o[r.real?0:1].push({id:r.id,cuota:x.cuota,win:x.acerto,p:r.p,a:{}}); }));
  const NT={goles:'Goles',resultado:'Doble oportunidad',corners:'Córners',remates:'Remates',puerta:'Remates a puerta',offsides:'Offsides',faltas:'Faltas',saques_meta:'Saques de meta',saques_banda:'Saques de banda',tackles:'Tackles'};
  const cel=l=>{ if(!l.length) return '<td class="num">—</td><td class="num">—</td><td class="num">—</td>'; const w=l.filter(x=>x.win).length,u=l.reduce((a,x)=>a+(x.win?x.cuota-1:-1),0),nec=l.reduce((a,x)=>a+1/x.cuota,0)/l.length;
    return '<td class="num">'+w+' de '+l.length+'</td><td class="num">'+(w/l.length*100).toFixed(0)+' % <span style="'+g3+'">/ '+(nec*100).toFixed(0)+' %</span></td><td class="num">'+_mejU(u)+'</td>'; };
  h+='<div style="font-size:14px;font-weight:700;margin:22px 0 6px">Qué líneas aciertan y cuáles rompen</div><div class="table-wrap"><table class="hm-table"><thead><tr><th style="text-align:left" rowspan="2">Tema</th><th colspan="3">Prueba real</th><th colspan="3">#001 – #253</th></tr><tr>'+'<th class="num">Aciertos</th><th class="num" title="acierto real / lo que exige la cuota">Acierto / exige</th><th class="num">P&amp;L suelta</th>'.repeat(2)+'</tr></thead><tbody>'
    +Object.keys(by).sort((a,b)=>by[b][0].length+by[b][1].length-by[a][0].length-by[a][1].length).map(k=>'<tr><td style="text-align:left">'+(NT[k]||k)+'</td>'+cel(by[k][0])+cel(by[k][1])+'</tr>').join('')+'</tbody></table></div>';
  // jugados
  let C=R.filter(r=>r.cerr&&r.T.elegido!=null).sort((a,b)=>b.id-a.id);
  C=C.filter(r=>PG.f==='todas'||(PG.f==='juega'&&r.T.estado==='juega')||(PG.f==='baja'&&r.T.estado==='cuota_baja')||(PG.f==='perd'&&!r.T.acerto));
  const np=Math.max(1,Math.ceil(C.length/PG.n)); PG.p=Math.min(PG.p,np-1);
  h+='<div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin:22px 0 6px"><span style="font-size:14px;font-weight:700">Partidos jugados</span><select id="tri-f" onchange="triPag(0,this.value)" style="font-size:12px">'
    +[['todas','Todas'],['juega','Solo en rango'],['baja','Solo cuota baja'],['perd','Solo falladas']].map(([k,t])=>'<option value="'+k+'"'+(PG.f===k?' selected':'')+'>'+t+'</option>').join('')+'</select>'
    +'<span style="font-size:12px;'+g3+'">'+C.length+' partidos</span><button onclick="triPag('+(PG.p-1)+')"'+(PG.p?'':' disabled')+' style="font-size:14px;padding:3px 11px">‹</button><span style="font-size:12px">'+(PG.p+1)+' de '+np+'</span><button onclick="triPag('+(PG.p+1)+')"'+(PG.p<np-1?'':' disabled')+' style="font-size:14px;padding:3px 11px">›</button></div>'
    +'<div class="table-wrap"><table class="hm-table" style="width:100%;min-width:760px;table-layout:fixed"><thead><tr><th style="text-align:left;width:21%">Partido</th><th style="text-align:left">Línea 1</th><th style="text-align:left">Línea 2</th><th style="text-align:left">Línea 3</th><th class="num" style="width:9%">Cuota</th><th class="num" style="width:9%">P&amp;L</th></tr></thead><tbody>'
    +C.slice(PG.p*PG.n,PG.p*PG.n+PG.n).map(r=>'<tr><td style="text-align:left"><b>'+esc(r.p.partido)+'</b> '+esc(r.p.resultado_partido)+'<div style="font-size:11px;'+g3+'">#'+r.p.id+(r.real?' · prueba real':'')+(r.T.estado==='cuota_baja'?' · cuota baja':'')+'</div></td>'
      +[0,1,2].map(i=>'<td style="text-align:left">'+pata(r.patas[i],1)+'</td>').join('')+'<td class="num">'+precio(r.T)+'</td><td class="num">'+(r.T.pl==null?'—':_mejU(r.T.pl))+'</td></tr>').join('')+'</tbody></table></div>';
  h+='<details style="margin-top:18px"><summary style="cursor:pointer;font-size:13px;font-weight:600">Cómo se eligen las líneas</summary><ul style="font-size:12px;line-height:1.6;margin:8px 0 0 18px">'
    +'<li><b>Se cumple:</b> media de 4 ventanas: equipo en sus últimos 5 de local o visita, equipo en sus últimos 8, rival en sus últimos 8 y rival en sus últimos 5 de esa condición. Tiene que ser al menos 80 %.</li>'
    +'<li><b>Tendencia:</b> cuánto supera ese porcentaje al normal de su liga en la misma línea. Se toman las 3 mayores, una por tema.</li>'
    +'<li><b>Líneas que compiten:</b> cuota 1.05 – 1.60; de cada mercado, la más baja y la siguiente.</li>'
    +'<li><b>Fuera:</b> 1X2, hándicaps, palo, pases, Under de remates y de remates a puerta totales, y «marca el visitante no favorito».</li>'
    +'<li><b>Rango:</b> si las 3 juntas pagan más de 2.50, se pasa al trío siguiente con más tendencia que entre en 1.50 – 2.50. Si pagan menos de 1.50, no se juega y queda como «cuota baja».</li>'
    +'<li><b>Decisión:</b> con '+N_META+' partidos nuevos en rango. Se sostiene si el ROI menos su ±90 % queda por encima de 0. La regla no se cambia antes.</li></ul></details>';
  out.innerHTML=h;
}
G.renderTendencia3=renderTendencia3; G.triPag=(p,f)=>{ PG.p=Math.max(0,p); if(f) PG.f=f; const y=window.scrollY; renderTendencia3(); window.scrollTo(0,y); };
})(window);
