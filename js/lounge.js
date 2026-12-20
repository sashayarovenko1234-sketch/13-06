// Home carousel. The slide index never changes on a timer.
const spotlight = [
  ['jagermeister','Травяной ликёр','Анис, корица и горький апельсин', '#269868', 0],
  ['cointreau','Апельсиновый ликёр','Апельсиновая цедра, бергамот и мята', '#cf702c', -99],
  ['baileys','Сливочный ликёр','Ирландские сливки, ваниль и какао', '#b48a62', -97],
  ['passoa','Ликёр из маракуйи','Маракуйя, розовый грейпфрут и вишня', '#cc3861', -156],
  ['aperol','Итальянский аперитив','Апельсин, травы и ревень', '#ef6225', -109],
  ['bols-triple-sec','Цитрусовый ликёр','Лимонная цедра, корица и апельсин', '#829dbb', 80],
  ['bols-cassis','Ягодный ликёр','Спелая чёрная смородина и свежие листья', '#963b87', 170]
];
const tint = l => spotlight.find(s => s[0] === l.id)?.[3] || l.accent;
const arrowUp = '<svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 17 17 3M5 3h12v12"/></svg>';
const heart = '<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" fill="none" aria-hidden="true"><path d="M12 21 3 12C-3 5 6-1 12 6 18-1 27 5 21 12Z"/></svg>';
const pad = n => String(n).padStart(2,'0');
let featuredIndex = 0;
function showBottle(direction = 0) {
  const box = nightEl('showcase');
  const slide = nightEl('coverSlide');
  const previous = slide.querySelector('.feature-product');
  featuredIndex = (featuredIndex + direction + spotlight.length) % spotlight.length;
  const [id,type,notes,accent,hue] = spotlight[featuredIndex];
  const l = getLiqueur(id);
  const title = l.shortName;
  const animate = !reducedMotion.matches && window.gsap;
  if (animate && previous) {
    gsap.killTweensOf(previous);
    previous.inert = true;
    box.append(previous);
    gsap.to(previous, {opacity:0,x:direction * -45, duration:.27, onComplete:()=>previous.remove()});
  }
  box.style.setProperty('--shift',hue+'deg');
  box.style.setProperty('--tint',accent);
  document.documentElement.style.setProperty('--featured',accent);
  slide.innerHTML = `
    <div class="feature-copy">
      <p class="kicker">Выбор атласа</p>
      <h1 class="font-serif-ed" style="--size:${title.length>12 ? 8.6 : title.length>10 ? 10.1 : 11.6}vw">${title}</h1>
      <p class="feature-info">${type}<span>${l.general.country.split(' (')[0]} · ${knownNumber(l.general.abv,'% об.')}</span></p>
      <p class="feature-notes">${notes}</p>
      <div class="feature-actions">
        <a href="#liqueur/${id}" data-open-detail="${id}">О напитке ${arrowUp}</a>
        <button data-recipes="${id}">Коктейли</button>
      </div>
    </div>
    <a class="feature-product" href="#liqueur/${id}" data-open-detail="${id}" tabindex="-1" aria-hidden="true" draggable="false">
      <img src="${l.bottleImg}" alt="" draggable="false" fetchpriority="high">
      <img class="reflection" alt="" draggable="false" src="${l.bottleImg}">
    </a>`;
  nightEl('slideCount').innerHTML = `${pad(featuredIndex+1)}<i style="--position:${(featuredIndex+1)*100/spotlight.length}%"></i>${pad(spotlight.length)}`;
  if (animate) {
    gsap.from(slide.querySelector('.feature-product'),{x:direction*60,y:direction?0:8,opacity:0,scale:.94,duration:.64,ease:'power3.out',clearProps:'transform,opacity'});
    gsap.from(slide.querySelectorAll('.feature-copy>*'),{y:10,opacity:0,duration:.38,stagger:.042,ease:'power2.out',clearProps:'transform,opacity'});
  }
}

// Only horizontal drags are handled. Keep scrolling, zooming and iOS edge gestures native.
function onSwipe(el,handler) {
  let start, blockUntil = 0;
  el.addEventListener('pointerdown', e => {
    start = e.isPrimary && e.button === 0 && e.clientX > 22 && e.clientX < innerWidth-22
      ? {id:e.pointerId,x:e.clientX,y:e.clientY} : null;
  });
  el.addEventListener('pointercancel',()=>start=null);
  el.addEventListener('pointerup', e => {
    if (!start || e.pointerId !== start.id) return;
    const dx=e.clientX-start.x, dy=e.clientY-start.y;
    start=null;
    if (Math.abs(dx)<45 || Math.abs(dx)<Math.abs(dy)*1.6) return;
    blockUntil=performance.now()+350;
    handler(dx<0?1:-1);
  });
  el.addEventListener('click',e=>{
    if (e.detail && performance.now()<blockUntil) { e.preventDefault(); e.stopImmediatePropagation(); }
  },true);
}

function bindShowcase() {
  const box=nightEl('showcase');
  showBottle();
  box.querySelectorAll('[data-slide]').forEach(b=>b.onclick=()=>showBottle(+b.dataset.slide));
  box.addEventListener('keydown',e=>{
    if (e.key==='ArrowLeft'||e.key==='ArrowRight') {
      e.preventDefault();
      showBottle(e.key==='ArrowLeft'?-1:1);
    }
  });
  onSwipe(box,showBottle);
  const move=(x,y)=>{
    if(reducedMotion.matches || state.view!=='home' || box.getBoundingClientRect().bottom<0) return;
    box.style.setProperty('--px',Math.max(-1,Math.min(1,x))*6+'px');
    box.style.setProperty('--py',Math.max(-1,Math.min(1,y))*4+'px');
  };
  box.onpointermove=e=>{
    if(e.pointerType!=='mouse') return;
    const r=box.getBoundingClientRect();
    move(2*(e.clientX-r.left)/r.width-1,2*(e.clientY-r.top)/r.height-1);
  };
  box.onpointerleave=()=>move(0,0);
  // Sensor access is opt-in and limited to the visible cover.
  if ('DeviceOrientationEvent' in window && matchMedia('(pointer:coarse)').matches && !reducedMotion.matches) {
    const btn=document.createElement('button');
    btn.className='tilt-switch';
    btn.setAttribute('aria-label','Параллакс при наклоне');
    btn.setAttribute('aria-pressed','false');
    btn.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="7" y="3" width="10" height="18" rx="2" transform="rotate(18 12 12)"/><path d="M3 5q-3 4-1 9m19 5q3-4 1-9"/></svg>';
    box.append(btn);
    let initial;
    const tilt=e=>{
      if(e.gamma==null||e.beta==null)return;
      initial??=e.beta;
      move(e.gamma/18,(e.beta-initial)/18);
    };
    function sync(){
      const on=btn.getAttribute('aria-pressed')==='true' && state.view==='home' && !document.hidden && !reducedMotion.matches;
      if(on) window.addEventListener('deviceorientation',tilt);
      else {
        window.removeEventListener('deviceorientation',tilt);
        initial=null;
        box.style.removeProperty('--px');box.style.removeProperty('--py');
      }
    }
    btn.onclick=async()=>{
      const active=btn.getAttribute('aria-pressed')==='true';
      try {
        if(!active && DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission()!=='granted') throw Error();
        btn.setAttribute('aria-pressed',String(!active));
        sync();
      } catch {showToast('Доступ к датчику наклона не получен');}
    };
    window.addEventListener('atlas-navigate',sync);
    document.addEventListener('visibilitychange',sync);
    reducedMotion.addEventListener('change',sync);
  }
}

// Timelines describe each house, not a purported recipe release date.
const bolsHistory = ['https://bols.com/de/pages/bols-heritage',
  ['1575','Семья Болс открыла винокурню в Амстердаме и начала выпускать ликёры.'],
  ['1652','Родился Лукас Болс, внук основателя дома.'],
  ['1664','Семья начала производить женевер.']];
const histories={
  jagermeister:['https://pressemappe.mast-jaegermeister.de/historie/',
    ['1878','Вильгельм Маст основал в Вольфенбюттеле предприятие по производству уксуса и торговле вином.'],
    ['1934','Его сын Курт подобрал сочетание 56 растительных компонентов для Jägermeister.']],
  cointreau:['https://www.cointreau.com/int/en/discover-cointreau/history',
    ['1849','Кондитер Адольф Куантро занялся производством ликёров в Анже.'],
    ['1875','Эдуар и Луиза присоединились к семейному делу. Эдуар сосредоточился на апельсиновых ликёрах.']],
  aperol:['https://www.aperol.com/our-story/',
    ['1919','После семи лет экспериментов братья Барбьери представили Aperol.'],
    ['1950-е','Сложился известный сегодня рецепт Aperol Spritz.']],
  baileys:['https://www.baileys.com/de-de/geschichte/die-geschichte-von-baileys',
    ['1974','После двух лет экспериментов создателям удалось соединить ирландский виски и сливки в ликёре Baileys.'],
    ['2022','Бренд сообщил о получении сертификата B Corp.','https://www.diageo.com/en/news-and-media/press-releases/2022/baileys-is-b-corp-certified-the-largest-global-spirits-brand-to-join-the-b-corp-movement-to-date']],
  passoa:['https://www.remy-cointreau.com/app/uploads/2016/12/Half-Year-Financial-Report-September-2016.pdf#page=9',
    ['1986','По данным Rémy Cointreau, в этом году появилась марка Passoã.'],
    ['2016','Rémy Cointreau и Lucas Bols договорились создать совместное предприятие для развития марки.']],
  'bols-cassis':bolsHistory,'bols-triple-sec':bolsHistory
};
function historyPanel(l) {
  if(!histories[l.id]) return '';
  const [url,...events]=histories[l.id];
  return `<section class="history-panel card-ed">
    <h2 class="font-serif-ed">История марки</h2>
    <div>${events.map(([year,body,source],i)=>`<details name="timeline" ${i?'':'open'}>
      <summary>${year}</summary><p>${body} <a href="${source||url}" target="_blank" rel="noopener">Источник ↗</a></p>
    </details>`).join('')}</div></section>`;
}

// Fruit character is an editorial estimate based on the tasting descriptions.
// Unrated expansion entries are deliberately omitted rather than scored as zero.
const fruit = {
  cointreau:9,baileys:1,passoa:10,aperol:8,jagermeister:3,'bols-triple-sec':9,'bols-cassis':10,
  'olmeca-silver':3,'olmeca-gold':3,'espolon-blanco':4,'absolut-vodka':1,'jim-beam-bourbon':3,
  'jim-beam-apple':9,'jim-beam-honey':3,'jack-daniels':3,'beefeater-gin':4,'havana-club-3':3,
  'martini-rosso':5,campari:6
};
const axes=['Сладость','Кислотность','Горечь','Крепость','Фруктовость','Пряность'];
const valuesFor=l=>[l.taste.scores.sweetness,l.taste.scores.acidity,l.taste.scores.bitterness,l.general.abv/5,fruit[l.id],l.taste.scores.spiciness];
const hasProfile=l=>valuesFor(l).every(Number.isFinite);
const profileNote='Оценки атласа от 0 до 10. Фруктовость оценена по описанию вкуса. Для крепости 10 баллов соответствуют 50% об.';
function profilePanel(l) {
  return `<section id="tasteProfile" class="card-ed profile-panel">
    <div><h2 class="font-serif-ed">Профиль вкуса</h2><p>${l.taste.aroma}</p>
    <label>Сравнить с напитком
      <select id="profileCompare"><option value="">Выбрать из коллекции</option>
      ${LIQUEURS.filter(x=>x!==l).map(x=>`<option value="${x.id}">${x.shortName}</option>`).join('')}</select>
    </label><button id="fullCompare" hidden>Подробное сравнение ↗</button></div>
    <div id="tastePlot" aria-live="polite"></div></section>`;
}
function bindProfile(l) {
  const select=nightEl('profileCompare');
  const full=nightEl('fullCompare');
  function draw(){
    const pair=select.value?[l,getLiqueur(select.value)]:[l];
    full.hidden=pair.length<2;
    const points=vals=>vals.map((v,i)=>{
      const a=i*Math.PI/3;
      return [160+v*8.3*Math.sin(a),119-v*8.3*Math.cos(a)].join(',');
    }).join(' ');
    const outline=pair.map((x,i)=>hasProfile(x)?`<polygon class="shape ${i?'other':''}" points="${points(valuesFor(x))}"/>`:'').join('');
    nightEl('tastePlot').innerHTML=(outline?`<svg viewBox="0 0 320 238" aria-hidden="true">
      ${[2,4,6,8,10].map(v=>`<polygon points="${points(axes.map(()=>v))}"/>`).join('')}
      ${axes.map((name,i)=>{
        const a=i*Math.PI/3;
        return `<text x="${160+133*Math.sin(a)}" y="${123-101*Math.cos(a)}">${name}</text>`;
      }).join('')}${outline}</svg>`:'')+
      pair.map((x,i)=>`<details class="chart-key ${i?'other':''}"><summary>${x.shortName} · ${knownNumber(x.general.abv,'%')}</summary>
        <p>${hasProfile(x)?valuesFor(x).map((v,j)=>axes[j]+' '+knownNumber(v)).join(' · '):x.taste.mainProfile}</p>
      </details>${hasProfile(x)?'':`<p>Для ${x.shortName} пока нет числового профиля.</p>`}`).join('')+
      (outline?`<small>${profileNote}</small>`:'');
  }
  full.onclick=()=>{state.selectedCompare=[l.id,select.value];navigateTo('compare');};
  select.onchange=draw;
  draw();
  const rail=document.querySelector('.recipe-rail');
  const controls=document.querySelectorAll('[data-rail]');
  const syncRail=()=>{
    controls[0].disabled=rail.scrollLeft<2;
    controls[1].disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2;
  };
  controls.forEach(button=>button.onclick=()=>{
    if(rail.children.length<2)return;
    const shift=rail.children[1].offsetLeft-rail.children[0].offsetLeft;
    rail.scrollBy({left:shift*Number(button.dataset.rail),behavior:reducedMotion.matches?'instant':'smooth'});
  });
  rail.onscroll=syncRail;
  if(window.ResizeObserver) {
    const observer=new ResizeObserver(syncRail);
    observer.observe(rail);
    const release=()=>{
      if(rail.isConnected && state.view==='detail') return;
      observer.disconnect();
      window.removeEventListener('atlas-navigate',release);
    };
    window.addEventListener('atlas-navigate',release);
  }
  syncRail();
  const stage=document.querySelector('.winelab-stage');
  onSwipe(stage,dir=>{
    const i=LIQUEURS.indexOf(l);
    navigateTo('detail',LIQUEURS[(i+dir+LIQUEURS.length)%LIQUEURS.length].id);
  });
  const pills=nightEl('detailSwitcherPills');
  const current=pills.querySelector('[aria-current]');
  if(current) pills.scrollLeft=current.offsetLeft-(pills.clientWidth-current.clientWidth)/2;
  const bottle=stage.querySelector('img');
  bottle.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();bottle.click();}
  };
}

function compareLineup(chosen){
  nightEl('compareLineup').innerHTML=chosen.map(l=>`
    <button data-open-detail="${l.id}" style="--tint:${tint(l)}"><img alt="" src="${l.bottleImg}" loading="lazy">${l.shortName}</button>`).join('');
  const missing=chosen.filter(x=>!hasProfile(x));
  nightEl('radarNote').textContent=(missing.length?'Нет оценок для '+missing.map(x=>x.shortName).join(', ')+'. ':'')+(chosen.length===missing.length?'':profileNote);
  nightEl('radarChart').parentElement.hidden=chosen.length===missing.length;
}

// Recipes, journal and saved bottles share the original storage keys.
function prepTime(c) {
  const minutes=({Build:2,Stir:3,Shake:4,Blend:5,Layer:4})[c.method]||4;
  return '≈ '+(minutes+Math.max(0,c.ingredients.length-4))+' мин';
}
function favoriteRecipeButton(c) {
  return `<button class="recipe-heart" data-fav-recipe="${c.id}" aria-pressed="${isCocktailFav(c.id)}" aria-label="Избранное · ${c.name}">${heart}</button>`;
}
function recipeCard(c) {
  const price=c.status==='Рецептура Atlas'||c.costUnverified?'':' · ≈ '+calcCocktailCostAndVolume(c,1).perGlassCost+' ₽';
  return `<article class="recipe-card" data-open-cocktail="${c.id}">
    <div class="recipe-thumb"><img loading="lazy" decoding="async" src="${c.img}" alt="${c.editorialImage?'Иллюстрация подачи':''}">
      <span>${c.liqueurs.map(id=>getLiqueur(id).shortName).join(' + ')}</span>
      <div class="recipe-meta">≈ ${knownNumber(c.abv,'%')} <i></i> ${prepTime(c)} <i></i> ${c.difficulty}</div>
    </div>
    ${favoriteRecipeButton(c)}
    <div class="recipe-info">
      <small>${c.method} · ${c.status} ${renderCardJournalBadges(c.id)}</small>
      <h3 class="font-serif-ed"><a href="#cocktail/${c.id}">${c.name}${arrowUp}</a></h3>
      <p>${c.flavor}</p><p class="recipe-glass">${c.glass}${price}</p>
    </div>
  </article>`;
}
function syncFilters(count){
  const n=nightEl('recipeFilters').querySelectorAll('select');
  const set=[...n].filter(x=>x.value!=='all').length;
  nightEl('filterCount').textContent=set||'';
  nightEl('applyFilters').textContent='Показать · '+count;
  nightEl('clearFilters').hidden=!(set||nightEl('fIngredient').value||state.onlyFavorites||state.onlyMyBar);
  nightEl('fOnlyMyBarBtn').setAttribute('aria-pressed',String(!!state.onlyMyBar));
  nightEl('fOnlyFavBtn').setAttribute('aria-pressed',String(!!state.onlyFavorites));
}
function toggleRecipe(id) {
  const fav=!isCocktailFav(id);
  journalData[id]={...getJournal(id),fav};
  saveJournal();
  document.querySelectorAll('[data-fav-recipe="'+id+'"]').forEach(button=>button.setAttribute('aria-pressed',String(fav)));
  if(currentModalCocktailId===id){
    const button=nightEl('jFavBtn');
    button.setAttribute('aria-pressed',String(fav));
    button.textContent=fav?'♥ В избранном':'♡ В избранное';
  }
  if(state.onlyFavorites && state.view==='cocktails') renderCocktails();
  updateHeart();
}
const customKey='atlas_custom_recipes_v1';
let mixes=[];
try{
  const saved=JSON.parse(localStorage.getItem(customKey));
  if(Array.isArray(saved)) mixes=saved.filter(x=>x && typeof x.name==='string' && Array.isArray(x.rows)
    && x.rows.length && x.rows.length<=12 && x.rows.every(r=>r && typeof r.name==='string' && Number.isFinite(r.ml) && r.ml>0 && r.ml<=2000));
}catch{}
function updateHeart(){
  nightEl('savedButton').classList.toggle('has-saved',savedDrinks.size>0||mixes.length>0||Object.values(journalData).some(j=>j?.fav));
}
function openSaved(){
  const drinks=LIQUEURS.filter(l=>savedDrinks.has(l.id));
  const recipes=[...COCKTAILS,...ARCHIVE_COCKTAILS].filter(c=>isCocktailFav(c.id));
  const content=nightEl('savedContent');
  content.innerHTML=(drinks.length?`<h3>Напитки · ${drinks.length}</h3>${drinks.map(l=>`
    <button class="night-recipe" data-open-detail="${l.id}"><img alt="" src="${l.bottleImg}"><span>${l.shortName}</span>${arrowUp}</button>`).join('')}`:'')+
    (recipes.length?`<h3>Коктейли · ${recipes.length}</h3>${recipeRows(recipes)}`:'')+
    (!drinks.length&&!recipes.length&&!mixes.length?'<p>Нажмите на сердце рядом с напитком или коктейлем, чтобы сохранить его здесь.</p>':'')+
    '<h3>Свои рецепты · '+mixes.length+'</h3>';
  mixes.forEach((mix,i)=>{
    const button=document.createElement('button');
    button.className='night-recipe';button.dataset.editMix=i;
    button.textContent=mix.name+' · '+knownNumber(mix.rows.reduce((a,r)=>a+r.ml,0))+' мл';
    content.append(button);
  });
  content.insertAdjacentHTML('beforeend','<button class="gold" data-mix-new>＋ Свой рецепт</button>');
  nightEl('savedPanel').showModal();
}
const mixColors=['#be592d','#e4ac4b','#5b9275','#b13651','#93618b','#7b96b1','#dfa59c','#96af37','#8f6846','#338ca3','#d17bb5','#949896'];
function liquidRows(c,servings=1){
  return c.ingredients.flatMap(i=>{
    const amount=parseAmount(i.amount);
    if(amount.unit!=='мл' || !(amount.val||amount.min)) return [];
    return [{name:i.name,ml:(amount.val||amount.min)*servings,range:amount.type==='range'}];
  });
}
function mixFromRecipe(c,servings){
  const rows=liquidRows(c,servings);
  if(!rows.length) return '';
  const limited=rows.length!==c.ingredients.length||rows.some(r=>r.range);
  return `<section class="proportions">
    <div class="ratio-heading"><h4>Пропорции</h4><button data-remix="${c.id}">Изменить ↗</button></div>
    ${ratioGraphic(rows)}
    ${limited?'<small>Учтены только ингредиенты в мл. Для диапазонов взята нижняя граница.</small>':''}
    <small>Цветом показана доля каждого ингредиента. Изменения открываются на одну порцию.</small>
  </section>`;
}
function escapeLabel(s){
  const span=document.createElement('span');
  span.textContent=s;
  return span.innerHTML;
}
function ratioGraphic(rows) {
  const total=rows.reduce((s,r)=>s+r.ml,0);
  if(!total)return '<p>Задайте объём ингредиентов в миллилитрах.</p>';
  const liquid=rows.map((r,i)=>`<i style="--liquid:${mixColors[i%mixColors.length]};height:${r.ml/total*100}%"></i>`).join('');
  return `<div class="ratio"><div class="ratio-glass" aria-hidden="true"><div>${liquid}</div></div>
    <div class="ratio-key">${rows.map((r,i)=>`<div style="--liquid:${mixColors[i%mixColors.length]}"><span>${escapeLabel(r.name||'Ингредиент '+(i+1))}</span><b>${knownNumber(r.ml)} мл</b></div>`).join('')}
      <strong>Всего · ${knownNumber(total)} мл</strong></div></div>`;
}
let editing=-1;
function getMixRows() {
  return [...nightEl('mixRows').children].map(el=>({
    name:el.querySelector('input').value.trim(),ml:el.querySelector('input[type=number]').valueAsNumber||0
  }));
}
function paintMix(){
  const rows=getMixRows();
  nightEl('mixPreview').innerHTML=ratioGraphic(rows.map(r=>({...r,ml:Math.max(0,Math.min(2000,r.ml))})));
  nightEl('mixAdd').disabled=rows.length>=12;
  nightEl('mixRows').querySelectorAll('button').forEach(b=>b.disabled=rows.length<=1);
}
function addIngredient({name='',ml=30}={}){
  const row=document.createElement('div');
  row.innerHTML='<input aria-label="Ингредиент" placeholder="Ингредиент" maxlength="120" required><input type="number" step="any" min="0.1" max="2000" inputmode="decimal" aria-label="Объём в миллилитрах" required><span>мл</span><button type="button" aria-label="Убрать ингредиент">×</button>';
  row.children[0].value=name;
  row.children[1].value=ml;
  row.lastElementChild.onclick=()=>{row.remove();paintMix();};
  nightEl('mixRows').append(row);
}
function showMix(mix,index=-1){
  editing=index;
  nightEl('mixName').value=mix?.name||'';
  nightEl('mixRows').replaceChildren();
  (mix?.rows||[{},{ml:60}]).forEach(addIngredient);
  nightEl('mixDelete').hidden=index<0;
  nightEl('mixDelete').textContent='Удалить';
  nightEl('mixStatus').textContent='Рецепт хранится на этом устройстве.';
  paintMix();
  nightEl('mixPanel').showModal();
  nightEl('mixPanel').scrollTop=0;
}
function persistMixes(next){
  try{localStorage.setItem(customKey,JSON.stringify(next));}
  catch{nightEl('mixStatus').textContent='Не удалось сохранить. Проверьте доступ к памяти браузера.';return;}
  mixes=next;
  nightEl('mixPanel').close();
  updateHeart();
  if(!currentModalCocktailId)openSaved();
  else showToast('Избранное обновлено');
}

window.addEventListener('atlas-ready',()=>{
  bindShowcase();
  updateHeart();
  nightEl('filterSwitch').onclick=()=>{
    const panel=nightEl('recipeFilters');
    panel.hidden=!panel.hidden;
    nightEl('filterSwitch').setAttribute('aria-expanded',String(!panel.hidden));
  };
  nightEl('applyFilters').onclick=()=>nightEl('filterSwitch').click();
  nightEl('clearFilters').onclick=()=>nightEl('resetCocktailFilters').click();
  nightEl('savedButton').onclick=openSaved;
  nightEl('savedPanel').addEventListener('click',e=>{
    if(e.target.closest('button:not([data-dismiss])')) nightEl('savedPanel').close();
  });
  nightEl('mixAdd').onclick=()=>{addIngredient();paintMix();nightEl('mixRows').lastChild.firstChild.focus();};
  nightEl('mixRows').oninput=paintMix;
  nightEl('mixForm').onsubmit=e=>{
    e.preventDefault();
    const mix={name:nightEl('mixName').value.trim(),rows:getMixRows()};
    if(!mix.name||!mix.rows.length||mix.rows.length>12||mix.rows.some(r=>!r.name||r.ml<0.1||r.ml>2000)) {
      nightEl('mixStatus').textContent='Укажите название и состав.';return;
    }
    const next=mixes.slice();
    next[editing<0?next.length:editing]=mix;
    persistMixes(next);
  };
  nightEl('mixDelete').onclick=e=>{
    if(e.target.textContent!=='Подтвердить удаление'){e.target.textContent='Подтвердить удаление';return;}
    persistMixes(mixes.filter((_,i)=>i!==editing));
  };
  onSwipe(nightEl('cocktailModalBody'),dir=>{
    if(dir===-1 && nightEl('lightboxModal').classList.contains('hidden')) closeCocktailModal();
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    const d=b.dataset;
    if('dismiss' in d && b.closest('dialog[open]'))b.closest('dialog').close();
    if('mixNew' in d)showMix();
    if('editMix' in d)showMix(mixes[+d.editMix],+d.editMix);
    if('saveDrink' in d)updateHeart();
    if('profile' in d)nightEl('tasteProfile').scrollIntoView();
    if(d.recipes){
      navigateTo('detail',d.recipes);
      focusAtlasSection('drinkRecipes');
    }
    if(d.photo||d.remix){
      const c=[...COCKTAILS,...ARCHIVE_COCKTAILS].find(x=>x.id===(d.photo||d.remix));
      if(d.photo)openLightbox(c.img,c.name+(c.editorialImage?' · иллюстрация подачи':''));
      else showMix({name:c.name,rows:liquidRows(c)});
    }
  });
});
window.addEventListener('atlas-navigate',({detail})=>{
  const root=document.documentElement;
  root.style.setProperty('--current',detail.view==='detail'?tint(getLiqueur(detail.detailId)):'var(--featured)');
  if(detail.view==='detail') root.dataset.detail='true';
  else delete root.dataset.detail;
});
