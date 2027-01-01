/* My Game graph tools. Session preferences stay out of shared games. */
const graphPrefs = new WeakMap();
function graphState() {
  const game = G();
  if (!graphPrefs.has(game)) graphPrefs.set(game, {zoom:1, breaks:new Set(), watch:new Set(), dock:'right'});
  return graphPrefs.get(game);
}
const boardScale = () => Number($('#board')?.style.zoom) || 1;
function graphPoint(e) {
  const r = $('#board').getBoundingClientRect(), z = boardScale();
  return [(e.clientX - r.left) / z, (e.clientY - r.top) / z];
}
function graphChecks(rule, level) {
  const issues = [], incoming = new Set(), used = new Set();
  for (const wire of rule.wires) {
    const [a,b] = wire.split('>'), from = pinIn(level,a), to = pinIn(level,b);
    incoming.add(b); used.add(from.n.id); used.add(to.n.id);
    if (!fits(from.p.type,to.p.type)) issues.push([to.n.id,`${from.n.title} sends ${TYPES[from.p.type].name}. ${to.n.title} needs ${TYPES[to.p.type].name}.`]);
  }
  for (const n of level.nodes.slice(1)) {
    if (!used.has(n.id)) issues.push([n.id,`${n.title} has no wires.`]);
    else for (const p of n.ins) {
      if (incoming.has(n.id+'.'+p.id)) continue;
      if (p.type === 'exec' || n.kind === 'branch' && p.id === 'c') issues.push([n.id,`${n.title}: connect ${p.label || 'the input'}.`]);
    }
  }
  return issues;
}
function graphDecorations() {
  const board = $('#board'); if (!board?.classList.contains('edit')) return;
  $$('.commentBox',board).forEach(el => el.remove());
  for (const c of D.comments || []) {
    const nodes = D.nodes.filter(n => c.ids.includes(n.id)); if (!nodes.length) continue;
    const x = Math.min(...nodes.map(n=>n.x))-12, y = Math.max(0,Math.min(...nodes.map(n=>n.y))-46);
    const right = Math.max(...nodes.map(n=>n.x+boxOf(n).offsetWidth))+12;
    const bottom = Math.max(...nodes.map(n=>n.y+boxOf(n).offsetHeight))+39;
    const el = document.createElement('div'); el.className = 'commentBox';
    Object.assign(el.style,{left:x+'px',top:y+'px',width:right-x+'px',height:bottom-y+'px'});
    const edit = document.createElement('button'); edit.textContent = c.text; edit.title = 'Edit comment or clear it to remove';
    edit.onclick = () => {
      const text = prompt('Comment (clear to remove)',c.text); if (text === null) return;
      c.text = text.trim().slice(0,100); D.comments = D.comments.filter(q=>q.text); moved(); graphDecorations();
    };
    el.append(edit); board.prepend(el);
  }
}
function bindStudio(k) {
  const state = graphState(), board = $('#board'), canvas = $('#canvas'), frame = board.closest('.frame');
  const selected = new Set(), rule = D;
  $('#findGraph').insertAdjacentHTML('afterend',`<button class="btn" id="graphCheck">Check graph</button><button class="btn" id="detailsBtn" aria-expanded="false">Details</button>`);
  frame.insertAdjacentHTML('beforeend',`<div class="graphTools"><button id="zoomOut" aria-label="Zoom out">−</button><button id="zoomReset" title="Reset zoom"></button><button id="zoomIn" aria-label="Zoom in">+</button><button id="commentBtn">Comment</button><button id="breakBtn" aria-pressed="${state.breaks.has(k)}">Breakpoint</button></div>
    <aside class="graphPanel" hidden><div class="dockBar"><strong>Details</strong><button id="dockSide">Swap side</button><button id="closeDock">Close</button></div><div id="graphReport" role="status"></div><div id="selectionInfo"></div><h4>Watch during play</h4><div id="watchList"></div><p>Shift-drag the grid to select a group. Double-click a wire to add a bend. Drag the bend to move it or double-click it to remove it.</p></aside>`);
  const panel = $('.graphPanel',frame), report = $('#graphReport');
  const dock = visible => { panel.hidden = !visible; panel.dataset.side = state.dock; $('#detailsBtn').setAttribute('aria-expanded',visible); };
  $('#detailsBtn').onclick = () => dock(panel.hidden); $('#closeDock').onclick = () => dock(false);
  $('#dockSide').onclick = () => { state.dock = state.dock === 'left' ? 'right' : 'left'; dock(true); };
  const zoom = (value,e) => {
    const r = canvas.getBoundingClientRect(), x = e ? e.clientX-r.left : canvas.clientWidth/2, y = e ? e.clientY-r.top : canvas.clientHeight/2;
    const z = Math.min(1.75,Math.max(.5,Math.round(value*100)/100)), ratio = z / boardScale();
    const left = (canvas.scrollLeft+x)*ratio-x, top = (canvas.scrollTop+y)*ratio-y;
    board.style.zoom = state.zoom = z; canvas.scrollLeft = left; canvas.scrollTop = top;
    $('#zoomReset').textContent = Math.round(z*100)+'%'; drawWires();
  };
  board.style.zoom = state.zoom; zoom(state.zoom);
  $('#zoomOut').onclick = () => zoom(state.zoom-.1); $('#zoomIn').onclick = () => zoom(state.zoom+.1); $('#zoomReset').onclick = () => zoom(1);
  canvas.addEventListener('wheel',e=>{if (e.ctrlKey || e.metaKey || e.target.closest('input,select')) return; e.preventDefault(); zoom(state.zoom-Math.sign(e.deltaY)*.1,e);},{passive:false});
  const toggleBreak = () => {
    if (state.breaks.has(k)) state.breaks.delete(k); else state.breaks.add(k);
    $('#breakBtn').setAttribute('aria-pressed',state.breaks.has(k)); boxOf(D.nodes[0]).classList.toggle('breakHere',state.breaks.has(k));
  };
  $('#breakBtn').hidden = isFn(k); $('#breakBtn').onclick = toggleBreak;
  $('#breakBtn').title = 'Pause before this event runs'; boxOf(D.nodes[0]).classList.toggle('breakHere',state.breaks.has(k));
  const watches = [['x','Player X'],['y','Player Y'],['clock','Elapsed time'],['room','Room number'],...G().cfg.vars.filter(v=>!v.each).map(v=>[v.id,v.name])];
  for (const [id,name] of watches) {
    const label = document.createElement('label'), check = document.createElement('input'); check.type='checkbox'; check.checked=state.watch.has(id);
    check.onchange=()=>{ if(check.checked) state.watch.add(id); else state.watch.delete(id); };
    label.append(check,' '+name); $('#watchList').append(label);
  }
  const inspect = () => {
    D.nodes.forEach(n=>boxOf(n).classList.toggle('inGroup',selected.has(n.id)));
    const info = $('#selectionInfo'), n = D.nodes.find(n=>selected.has(n.id));
    if (!n || selected.size !== 1) { info.textContent = n ? `${selected.size} nodes selected` : 'Select a node to inspect its pins and position.'; return; }
    const def = nodeIn(L,n.id);
    info.innerHTML = `<h4>${esc(def.title)}</h4><p>${esc(def.does || def.info || '')}</p>`;
    for (const key of ['x','y']) {
      const label = document.createElement('label'), field = document.createElement('input'); field.type='number'; field.min=EDGE; field.max=FAR; field.step=STEP; field.value=n[key];
      field.onchange=()=>{ if (field.value !== '') place(n,key==='x'? +field.value:n.x,key==='y'? +field.value:n.y); field.value=n[key]; sizeBoard(); drawWires(); moved(); };
      label.append(key.toUpperCase()+' ',field); info.append(label);
    }
    for (const p of [...def.ins,...def.outs]) {
      const row=document.createElement('div'); row.textContent=`${def.ins.includes(p)?'In':'Out'} · ${p.label} · ${TYPES[p.type].name} (${wiresOf(n.id+'.'+p.id).length})`; info.append(row);
    }
  };
  inspect();
  $('#graphCheck').onclick = () => {
    dock(true); report.replaceChildren(); const issues = graphChecks(D,L);
    report.textContent = issues.length ? `${issues.length} checks to review` : 'No type, isolated node or missing flow issues found. Play to test behaviour.';
    for (const [id,msg] of issues) {
      const b=document.createElement('button'); b.textContent=msg;
      b.onclick=()=>{ selected.clear();selected.add(id);inspect();reveal(boxOf({id})); }; report.append(b);
    }
  };
  $('#commentBtn').onclick = () => {
    if (!selected.size) { dock(true); inspect(); return; }
    const text = prompt('Describe the selected nodes')?.trim().slice(0,100); if (!text) return;
    (D.comments ||= []).push({ids:[...selected],text}); moved(); graphDecorations();
  };
  board.addEventListener('pointerdown',e=>{
    if (e.button || e.target.closest('button,input,select,.bend')) return;
    const id = e.target.closest('[data-n]')?.dataset.n;
    if (id) {
      if (e.shiftKey && selected.has(id)) selected.delete(id);
      else { if (!e.shiftKey && !selected.has(id)) selected.clear(); selected.add(id); }
      inspect(); return;
    }
    if (e.target !== board) return;
    selected.clear(); inspect(); if (!e.shiftKey) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const [x,y]=graphPoint(e), rect=document.createElement('div'); rect.className='marquee';board.append(rect);
    drag={x:e.clientX,y:e.clientY,on:false,move:m=>{
      const [u,v]=graphPoint(m), l=Math.min(x,u),t=Math.min(y,v);
      Object.assign(rect.style,{left:l+'px',top:t+'px',width:Math.abs(x-u)+'px',height:Math.abs(y-v)+'px'});
      selected.clear(); for(const n of D.nodes) if(n.x<=Math.max(x,u)&&n.y<=Math.max(y,v)&&n.x+boxOf(n).offsetWidth>=l&&n.y+boxOf(n).offsetHeight>=t) selected.add(n.id);
      inspect();
    },drop:()=>rect.remove()};
    window.addEventListener('pointerup',()=>rect.remove(),{once:true});
  },true);
  board.groupMove = n => {
    const group = D.nodes.filter(q=>q===n || selected.has(q.id)).map(q=>[q,q.x,q.y]);
    const x=n.x,y=n.y;
    return (a,b)=>{
      const delta=(d,i)=>Math.max(...group.map(row=>EDGE-row[i]),Math.min(d,...group.map(row=>FAR-row[i])));
      const dx=delta(a-x,1),dy=delta(b-y,2); group.forEach(([q,u,v])=>place(q,u+dx,v+dy));
      if (!panel.hidden) inspect();
    };
  };
  board.addEventListener('dblclick',e=>{
    const wire=e.target.closest('[data-wire]')?.dataset.wire; if(!wire || !rule.wires.includes(wire)) return;
    if(e.target.classList.contains('bend')) delete rule.bends[wire];
    else (rule.bends ||= {})[wire]=graphPoint(e).map(snapTo);
    moved();drawWires();
  });
  board.addEventListener('pointerdown',e=>{
    if (!e.target.classList.contains('bend') || e.button) return;
    const wire=e.target.parentElement.dataset.wire, old=rule.bends[wire];
    drag={x:e.clientX,y:e.clientY,on:false,move:m=>{rule.bends[wire]=graphPoint(m).map(snapTo);drawWires();},drop:m=>{if(!m)rule.bends[wire]=old;drawWires();moved();}};
  });
}
