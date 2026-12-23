// TEMA DEL TRACKER (2026-12-22, a pedido): comportamiento de presentación. No toca _DATA ni ningún cálculo.
// Editar SOLO tracker/tema.js; build_d2.py lo copia a tracker/d2/.
(function(){
  const $=(s,r)=>[...(r||document).querySelectorAll(s)];
  // La dirección recuerda la pestaña abierta (#t-exp): al recargar o compartir se vuelve a ella.
  const nav=document.querySelector('.tabs');
  nav.setAttribute('role','tablist');
  const marca=()=>$('.tab').forEach(t=>t.setAttribute('aria-selected',t.classList.contains('active')));
  $('.tab').forEach(t=>{ t.tabIndex=0; t.setAttribute('role','tab');
    t.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); t.click(); } });
    t.addEventListener('click',()=>{ marca(); history.replaceState(null,'','#t-'+t.dataset.tab); window.scrollTo({top:innerWidth<=900?Math.min(scrollY,document.getElementById('metrics').getBoundingClientRect().bottom+scrollY):0,behavior:'instant'});
      if(innerWidth<=900) nav.scrollTo({left:t.offsetLeft-nav.clientWidth/2+t.offsetWidth/2,behavior:'smooth'}); }); });
  marca();
  // Orden por columna en las tablas simples: un encabezado de una fila, sin celdas combinadas y sin ordenamiento propio.
  // 1.er clic mayor a menor (texto A→Z), 2.º al revés, 3.º orden original. La fila TOTAL queda siempre al final.
  const texto=c=>c?c.textContent.trim():'';
  const num=s=>{ const m=s.replace(/[−–]/g,'-').match(/^[^\d+\-]{0,2}([+-]?\d+(?:\.\d+)?)/); return m?parseFloat(m[1]):null; };
  const cab=t=>t.tHead&&t.tHead.rows.length===1?t.tHead.rows[0]:null;
  function apta(t){ const h=cab(t), b=t.tBodies[0]; if(!h||!b||t.tBodies.length!==1||b.rows.length<4)return false;
    if($('th[onclick]',h).length)return false; const n=h.cells.length;
    return [...h.cells].every(c=>c.colSpan===1)&&[...b.rows].every(r=>r.cells.length===n&&!r.hasAttribute('onclick')&&[...r.cells].every(c=>c.colSpan===1&&c.rowSpan===1)); }
  function prepara(){ $('table.hm-table').forEach(t=>{ if(t.dataset.ord)return; if(apta(t)){ t.dataset.ord='1'; [...cab(t).cells].forEach(c=>{ if(texto(c)){ c.classList.add('ord'); c.title=c.title||'Clic para ordenar'; } }); } }); }
  document.addEventListener('click',e=>{ const th=e.target.closest&&e.target.closest('th.ord'); if(!th)return;
    const t=th.closest('table'), b=t.tBodies[0], i=th.cellIndex, rs=[...b.rows]; if(!apta(t))return;
    rs.forEach((r,k)=>{ if(r.dataset.i0==null)r.dataset.i0=k; });
    const vals=rs.map(r=>texto(r.cells[i])).filter(v=>v&&v!=='—'), esNum=vals.filter(v=>num(v)!=null&&!/^\d{4}-\d\d/.test(v)).length>=vals.length*.6;
    const pri=esNum?-1:1, act=+(th.dataset.o||0), sig=act===0?pri:act===pri?-pri:0;
    $('th',t.tHead).forEach(x=>delete x.dataset.o); if(sig)th.dataset.o=sig;
    const fijo=r=>/total/i.test(r.className)||/^TOTAL/.test(texto(r.cells[0]));
    const cl=r=>{ const v=texto(r.cells[i]); return !v||v==='—'?null:esNum?num(v):v; };
    const mov=rs.filter(r=>!fijo(r)), fin=rs.filter(fijo).sort((x,y)=>x.dataset.i0-y.dataset.i0);
    mov.sort((x,y)=>{ if(sig){ const a=cl(x),c=cl(y); if(a==null||c==null){ if(a!==c)return a==null?1:-1; } else { const d=esNum?a-c:a.localeCompare(c,'es'); if(d)return d*sig; } } return x.dataset.i0-y.dataset.i0; });
    b.append(...mov,...fin); });
  let tm=0; new MutationObserver(()=>{ clearTimeout(tm); tm=setTimeout(prepara,120); }).observe(document.querySelector('.app'),{childList:true,subtree:true});
  prepara();
  const up=document.createElement('button'); up.id='ir-arriba'; up.type='button'; up.textContent='↑'; up.setAttribute('aria-label','Volver arriba');
  up.onclick=()=>window.scrollTo({top:0}); document.body.appendChild(up);
  addEventListener('scroll',()=>up.classList.toggle('v',scrollY>700),{passive:true});
  const m=location.hash.match(/^#t-(\w+)$/), ini=m&&document.querySelector('.tab[data-tab="'+m[1]+'"]'); if(ini&&!ini.classList.contains('active'))ini.click();
})();
