'use strict';
// A publication search should match accented and hyphenated names in either spelling.
function words(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim(); }
function emberger(mm, high, low) {
  const q = 2000 * mm / ((high+273.15)**2 - (low+273.15)**2);
  const zone = [20,40,60,100,140].filter(limit => q >= limit).length;
  return {q,zone,label:['Saharan / perarid','Arid','Semi-arid','Sub-humid','Humid','Perhumid'][zone]};
}
// Hypothetical example. Input order is November through October.
function balance(capacity, pct) {
  let store=capacity;
  const rain=[35,46,62,47,38,26,12,2,0,1,7,23];
  const demand=[63,42,38,47,74,108,149,181,203,187,136,91];
  const temp=[16,12,10,12,15,19,23,26,29,30,27,21];
  return ['Nov','Dec','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct'].map((month,i)=>{
    const mm = rain[i]*pct/100;
    const available=mm+store;
    const grow = temp[i]>5 && available>demand[i]*.5;
    store=Math.max(0,Math.min(capacity,available-demand[i]));
    return {month,rain:mm,demand:demand[i],store,temp:temp[i],grow};
  });
}
if(typeof module!=='undefined' && module.exports) module.exports={words,emberger,balance};
if(typeof document!=='undefined') {
  document.documentElement.classList.remove('no-js');
  const get=(s,root=document)=>root.querySelector(s);
  const many=(s,root=document)=>[...root.querySelectorAll(s)];
  // Browsers need the explicit filename for offline copies opened from disk.
  if(location.protocol==='file:'){
    many('a[href]').forEach(a=>{
      const href=a.getAttribute('href');
      if(/^\.\.?\/(?:#.*)?$/.test(href)) a.setAttribute('href',href.replace('/','/index.html'));
    });
  }
  const menu=get('.burger'),nav=get('#primary');
  if(menu&&nav){
    function toggle(open) {menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open);}
    menu.addEventListener('click',()=>toggle(!nav.classList.contains('open')));
    nav.addEventListener('click',()=>toggle(false));
    document.addEventListener('click',e=>{if(!e.target.closest('.mast'))toggle(false)});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus();}});
    window.matchMedia('(min-width:801px)').addEventListener('change',()=>toggle(false));
  }
  const dialog=get('#large');
  if(dialog){
    const panels=many('.compare');
    function display(value) {
      panels.forEach(box=>{
        const bar=get('input',box);
        bar.value=value;
        bar.setAttribute('aria-valuetext',value+' percent of 2020 and '+(100-value)+' percent of 2023');
        box.style.setProperty('--pct',value+'%');
        get('.early',box).hidden=value<25;
        get('.late',box).hidden=value>75;
      });
    }
    for (const box of panels) {
      const bar=get('input',box);
      bar.addEventListener('input',e=>display(+e.target.value));
      function move(e){const r=bar.getBoundingClientRect();display(Math.max(0,Math.min(100,Math.round((e.clientX-r.left)*100/r.width))));}
      bar.addEventListener('pointerdown',e=>{
        if(e.button!==0)return;
        e.preventDefault();bar.focus({preventScroll:true});bar.setPointerCapture(e.pointerId);move(e);
      });
      bar.addEventListener('pointermove',e=>{if(bar.hasPointerCapture(e.pointerId))move(e)});
      bar.addEventListener('pointerup',e=>{if(bar.hasPointerCapture(e.pointerId))bar.releasePointerCapture(e.pointerId)});
    }
    get('.expand').addEventListener('click',()=>{dialog.showModal();get('.full input').focus({preventScroll:true});});
    get('.close',dialog).addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
    display(55);
  }
  const search=get('#publication-search');
  if(search){
    let active='All';
    const rows=many('.paper').map(r=>({el:r,text:words(r.dataset.index),kind:r.dataset.kind}));
    const filters=many('[data-filter]');
    function render() {
      const parts=words(search.value).split(' ').filter(Boolean);
      let shown=0;
      rows.forEach(({el,text,kind})=>{
        const visible=(active==='All'||kind===active)&&parts.every(w=>text.includes(w));
        el.hidden=!visible;
        if(visible)shown++;
      });
      filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===active)));
      get('#result-count').textContent=shown+' of '+rows.length+' records';
      get('#empty').hidden=!!shown;
      get('#clear').hidden=active==='All'&&!search.value;
    }
    search.addEventListener('input',render);
    filters.forEach(b=>b.addEventListener('click',()=>{active=b.dataset.filter;render()}));
    get('#clear').addEventListener('click',()=>{search.value='';active='All';render();search.focus()});
    render();
  }
  const model=get('#climate, #season');
  if(model) {
    const sliders=many('.slider',model);
    function run() {
      sliders.forEach(s=>{get('#'+s.id+'-val').textContent=s.value+' '+s.dataset.unit;});
      if(model.id==='climate') {
        const {q,zone,label}=emberger(...sliders.map(x=>+x.value));
        get('#zone').textContent=label;
        get('#qresult').textContent='Emberger Q₂ = '+q.toFixed(2);
        many('.spectrum i').forEach((el,i)=>el.classList.toggle('active',zone===i));
      }else{
        const year=balance(...sliders.map(x=>+x.value));
        const active=year.filter(m=>m.grow);
        get('#months').textContent=active.length+' growing month'+(active.length===1?'':'s');
        get('.months').innerHTML=year.map(m=>'<span class="'+(m.grow?'wet':'')+'" title="'+m.month+' · '+(m.grow?'qualifies':'too dry')+'">'+m.month[0]+'</span>').join('');
        get('#month-text').textContent=active.length?'Qualifying months include '+active.map(m=>m.month).join(', ')+'.':'No month meets the moisture requirement.';
        get('tbody',model).innerHTML=year.map(m=>'<tr><th scope="row">'+m.month+'</th><td>'+m.rain.toFixed(1)+'</td><td>'+m.demand+'</td><td>'+m.store.toFixed(1)+'</td><td>'+m.temp+'</td><td>'+(m.grow?'Yes':'No')+'</td></tr>').join('');
      }
    }
    sliders.forEach(s=>s.addEventListener('input',run));
    get('.reset',model).addEventListener('click',()=>{sliders.forEach(s=>s.value=s.defaultValue);run()});
    run();
  }
}
