'use strict';
(() => {
  const $ = s => document.querySelector(s);
  const chart=$('#category-chart');
  const data={small:{star:[88.97,85.13,29.55,48.59,66.32,72.07],base:[8.06,63.21,3.72,12.13,59.23,55.08]},large:{star:[90.11,80.82,51.30,40.34,66.77,73.77],base:[9.46,72.14,6.13,39.21,66.77,72.20]}};
  const labels=['Lighting','Sensor noise','Background','Camera viewpoint','Robot initial state','Object layout'];
  function renderChart(size){
    const fragment=document.createDocumentFragment();
    labels.forEach((name,i)=>{
      const group=document.createElement('div');group.className='chart-category';
      const title=document.createElement('h4');title.textContent=name;group.append(title);
      for(const key of ['star','base']){
        const line=document.createElement('div');line.className='bar-line '+key;const value=data[size][key][i];
        line.setAttribute('role','img');line.setAttribute('aria-label',`${name}: ${key==='star'?'STAR':'MINERVA'} ${size==='small'?'0.5M':'5M'}, ${value.toFixed(2)} percent success`);
        const track=document.createElement('div');track.className='bar-track';const fill=document.createElement('div');fill.className='bar-fill';fill.style.width=value+'%';track.append(fill);
        const number=document.createElement('span');number.className='bar-number';number.textContent=value.toFixed(2);line.append(track,number);group.append(line);
      }
      fragment.append(group);
    });
    chart.replaceChildren(fragment);
    document.querySelectorAll('[data-size]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.size===size)));
  }
  document.querySelectorAll('[data-size]').forEach(b=>b.addEventListener('click',()=>renderChart(b.dataset.size)));renderChart('small');
  const cases={
  "layout": [
    "Object layout",
    "A basket and a carton are added as distractors around the workspace.",
    "01_layout"
  ],
  "viewpoint": [
    "Camera viewpoint",
    "The external camera is physically moved and rotated. The wrist camera keeps its setup.",
    "02_viewpoint"
  ],
  "robot": [
    "Robot initial state",
    "The first joint’s preparation target is offset by +5° from the reference start.",
    "03_robot"
  ],
  "lighting": [
    "Lighting",
    "Room lighting is physically reduced. The cameras keep their nominal automatic exposure.",
    "04_lighting"
  ],
  "texture": [
    "Background texture",
    "The work mat is replaced, changing the appearance and texture of the workspace.",
    "05_texture"
  ],
  "noise": [
    "Sensor noise",
    "Independent Gaussian noise (σ = 10/255) is added online to both 256² camera images before every policy call. The clip shows the noisy policy inputs.",
    "06_noise"
  ],
  "baseline": [
    "Reference",
    "The nominal bowl-placement setup with no added perturbation. Each other condition changes one factor from here.",
    "00_baseline"
  ],
  "left": [
    "Target shift, 2 cm left",
    "The bowl starts about 2 cm to the left of its reference position.",
    "07_left"
  ],
  "occlusion": [
    "Physical occlusion",
    "A fixed cardboard-and-paper occluder partly blocks the scene while the bowl is picked up and placed.",
    "08_occlusion"
  ],
  "exposure78": [
    "Low camera exposure",
    "Both cameras use a manual 7.8 ms exposure. Scene lighting stays at the reference level.",
    "09_exposure78"
  ],
  "blur2": [
    "Low native resolution",
    "Both cameras capture at low native resolution (160 × 90 external, 424 × 240 wrist), followed by the same preprocessing.",
    "10_blur2"
  ]
};
  let selected='layout';
  function setCondition(id){
    if(!cases[id])return;selected=id;const [title,copy,file]=cases[id];
    $('#condition-title').textContent=title;$('#condition-copy').textContent=copy;$('#condition-image').src='./assets/'+file+'.webp';$('#condition-image').alt=title+': aligned external and wrist views at the initial, grasp, transport and placement stages.';
    const zoom=$('#condition-zoom');zoom.dataset.zoom='./assets/'+file+'.webp';zoom.dataset.caption=title+': aligned external and wrist-camera sequences.';zoom.setAttribute('aria-label','Expand '+title.toLowerCase()+' sequence');
    document.querySelectorAll('[data-condition]').forEach(b=>{const active=b.dataset.condition===id;b.setAttribute('aria-selected',String(active));b.tabIndex=active||(!document.getElementById('tab-'+id)&&b.dataset.condition==='layout')?0:-1;});
    document.querySelectorAll('[data-extra]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.extra===id)));
    const panel=$('#condition-panel');panel.removeAttribute('aria-labelledby');
    if($('#tab-'+id)){panel.setAttribute('aria-labelledby','tab-'+id);panel.removeAttribute('aria-label');}else panel.setAttribute('aria-label',title+' sequence');
  }
  document.querySelectorAll('[data-condition]').forEach(b=>b.addEventListener('click',()=>setCondition(b.dataset.condition)));
  document.querySelectorAll('[data-extra]').forEach(b=>b.addEventListener('click',()=>{setCondition(b.dataset.extra);$('#condition-panel').scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});}));
  $('.condition-tabs').addEventListener('keydown',event=>{
    const tabs=[...document.querySelectorAll('[data-condition]')];let i=tabs.indexOf(document.activeElement);if(i<0)return;
    if(event.key==='ArrowRight')i=(i+1)%tabs.length;else if(event.key==='ArrowLeft')i=(i-1+tabs.length)%tabs.length;else if(event.key==='Home')i=0;else if(event.key==='End')i=tabs.length-1;else return;
    event.preventDefault();tabs[i].focus();setCondition(tabs[i].dataset.condition);
  });
  function jumpTo(id){
    document.dispatchEvent(new CustomEvent('star:watch-condition',{detail:{id}}));
    $('#film').scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
  }
  $('#watch-condition').addEventListener('click',()=>jumpTo(selected));
  const dialog=$('#figure-dialog');let previousFocus;
  function openFigure(button){previousFocus=button;$('#dialog-title').textContent=button.dataset.title||'Figure';$('#dialog-image').src=button.dataset.zoom;$('#dialog-image').alt=button.dataset.caption||'Research figure';$('#dialog-caption').textContent=button.dataset.caption||'';if(dialog.showModal)dialog.showModal();else window.open(button.dataset.zoom,'_blank','noopener');}
  document.querySelectorAll('[data-zoom]').forEach(b=>b.addEventListener('click',()=>openFigure(b)));
  $('#close-dialog').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>previousFocus?.focus());dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
  $('#copy-summary')?.addEventListener('click', async () => {
    const text = $('#summary-text').textContent.trim(), st = $('#copy-status');
    try { await navigator.clipboard.writeText(text); st.textContent = 'Copied.'; }
    catch { const r = document.createRange(); r.selectNodeContents($('#summary-text')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); st.textContent = 'Selected, press Ctrl/⌘ + C.'; }
    setTimeout(() => { st.textContent = ''; }, 3000);
  });

})();
