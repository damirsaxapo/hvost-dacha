'use strict';
const rooms = [
  {
    id: 'terrace', name: 'Лесной', pet: 'dog', area: '8 м²', window: 'В сад', capacity: 1,
    rate: 2400, supplement: 0, feature: 'Лежанка у окна',
    description: 'Тихая комната для одной собаки. С низкой лежанки удобно наблюдать за садом.',
    views: ['Общий вид', 'Место для сна', 'Вид в сад']
  },
  {
    id: 'cats', name: 'На высоте', pet: 'cat', area: '6 м²', window: 'На сосны', capacity: 2,
    rate: 1800, supplement: 500, feature: 'Полки и домик',
    description: 'Вертикальные маршруты, укрытие для сна и окно на лес в отдельном кошачьем крыле.',
    views: ['Общий вид', 'Домик', 'Полки у окна']
  },
  {
    id: 'suite', name: 'С террасой', pet: 'dog', area: '14 м²', window: 'На террасу', capacity: 2,
    rate: 3600, supplement: 900, feature: 'Крытая терраса',
    description: 'Светлая комната с собственной террасой. Подойдёт и двум собакам из одной семьи.',
    views: ['Общий вид', 'Терраса', 'Место для сна']
  }
];
const routine = {
  dog: [
    ['Утро', 'По знакомой тропинке', 'Начинаем день с выхода в сад. Завтрак подаём по привычному расписанию гостя.'],
    ['День', 'Нос по ветру', 'Исследуем сосновые дорожки с сопровождающим. После прогулки возвращаемся в свой номер отдыхать.'],
    ['Вечер', 'Тихий круг по саду', 'Ужинаем, выходим ненадолго на воздух и отправляем хозяину фотопривет.']
  ],
  cat: [
    ['Утро', 'Солнце на подоконнике', 'Меняем воду, подаём привычный завтрак и даём кошке спокойно освоиться.'],
    ['День', 'Наблюдательный пост', 'Поиграем с удочкой, если гость настроен общаться. На верхней полке можно устроить тихий час.'],
    ['Вечер', 'Ужин в своём уголке', 'После ужина прибираем комнату, отправляем хозяину фото и оставляем гостю время для отдыха.']
  ]
};

const $ = selector => document.querySelector(selector);
const arrival = $('#arrival'), departure = $('#departure'), guestSelect = $('#guests');
const page = document.body.dataset.page;
const room = rooms.find(r => page === 'room-' + r.id);
const parameters = new URLSearchParams(location.search);
const day = 86400000;
const money = new Intl.NumberFormat('ru-RU', {style:'currency',currency:'RUB',maximumFractionDigits:0});
const formatDate = new Intl.DateTimeFormat('ru-RU', {dateStyle:'long',timeZone:'UTC'});
const today = new Date();
const midnight = Date.UTC(today.getFullYear(),today.getMonth(),today.getDate());
const iso = t => new Date(t).toISOString().slice(0,10);
function saved(key, fallback) {
  try {return JSON.parse(sessionStorage.getItem('hvoya:'+key)) ?? fallback;} catch {return fallback;}
}
function save(key,value) {
  try {sessionStorage.setItem('hvoya:'+key,JSON.stringify(value));} catch {}
}
const previous = saved('stay',{});
let pet = room?.pet || parameters.get('pet') || previous.pet;
pet = pet === 'cat' ? 'cat' : 'dog';
const forms = new Intl.PluralRules('ru');
const nightForms = {one:'ночь', few:'ночи', many:'ночей', other:'ночи'};
function nightsText(nights) { return nights + ' ' + nightForms[forms.select(nights)]; }
function guestText(pet, guests) {
  return pet === 'dog' ? (guests === 1 ? 'Одна собака' : 'Две собаки') : (guests === 1 ? 'Одна кошка' : 'Две кошки');
}
function cost(room, guests, nights) { return (room.rate + (guests - 1) * room.supplement) * nights; }
function specs(room) {
  const sharing = room.capacity === 1 ? 'Один гость' : 'До двух из одной семьи';
  return [['Площадь',room.area],['Окно',room.window],['Размещение',sharing],['В комнате',room.feature],['Второй питомец',room.capacity===1 ? 'Отдельный номер' : '+' + money.format(room.supplement) + ' за ночь']]
    .map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
}
function listFor(pet) {
  return ['Ветеринарный паспорт', 'Привычный корм на весь срок', 'Любимая вещь с запахом дома',
    pet === 'dog' ? 'Поводок и привычная амуниция' : 'Переноска для дороги'];
}

function stay() {
  const guests = Number(guestSelect.value);
  const nights = (departure.valueAsNumber-arrival.valueAsNumber)/day;
  return {pet, guests, nights, arrival:arrival.value, departure:departure.value};
}
function price(room,trip) {
  const additional = trip.guests===2?' + '+money.format(room.supplement)+' за второго гостя':'';
  return '<span>'+money.format(room.rate)+' за ночь'+additional+'</span><strong>'+money.format(cost(room,trip.guests,trip.nights))+' <small>за '+nightsText(trip.nights)+'</small></strong>';
}
function updateStay() {
  const trip=stay();
  const valid = arrival.validity.valid && departure.validity.valid && trip.nights>0;
  if(valid) save('stay',trip);
  if(room) {
    $('#trip-price').innerHTML=valid?price(room,trip):'Проверьте даты поездки.';
    return;
  }
  const matches=rooms.filter(r=>r.pet===pet && r.capacity>=trip.guests);
  $('#matches').textContent=valid?guestText(pet,trip.guests)+' · '+nightsText(trip.nights):'Выезд должен быть позже заезда.';
  const url=new URLSearchParams({pet,guests:trip.guests,arrival:trip.arrival,departure:trip.departure});
  $('#room-list').innerHTML=valid?matches.map(r=>`<article class="room"><a class="room-photo" href="room-${r.id}.html?${url}"><img src="assets/${r.id}.webp" alt="${r.name}"><span>${r.pet==='cat'?'Для кошек':'Для собак'}</span></a><h3>${r.name}</h3><div class="room-price">${price(r,trip)}</div><p>${r.description}</p><dl class="specs">${specs(r)}</dl><a class="button green" data-room="${r.id}" href="room-${r.id}.html?${url}">Осмотреть номер</a></article>`).join(''):'';
}
function validDate(value,min) {
  if(typeof value!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value<min) return false;
  const t=Date.parse(value);
  return Number.isFinite(t) && iso(t)===value;
}
if(arrival) {
  const inputDate=parameters.get('arrival')||previous.arrival;
  const outputDate=parameters.get('departure')||previous.departure;
  arrival.min=iso(midnight);
  arrival.value=validDate(inputDate,arrival.min)?inputDate:iso(midnight+day);
  departure.min=iso(arrival.valueAsNumber+day);
  departure.value=validDate(outputDate,departure.min)?outputDate:iso(arrival.valueAsNumber+3*day);
  guestSelect.value=(Number(parameters.get('guests')||previous.guests)===2 && room?.capacity!==1)?'2':'1';
  const form=arrival.form;
  if(form.elements.pet) form.elements.pet.value=pet;
  form.addEventListener('input',({target})=>{
    if(target.name==='pet') pet=target.value;
    if(target===arrival && arrival.value) {
      departure.min=iso(arrival.valueAsNumber+day);
      if(departure.value && departure.value<departure.min) departure.value=departure.min;
    }
    updateStay();
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(!room){$('#rooms').scrollIntoView();$('#room-list [data-room]')?.focus({preventScroll:true});return;}
    const trip=stay();
    $('#recap').innerHTML=`<h3>${room.name}</h3><p>${guestText(pet,trip.guests)} · ${formatDate.format(arrival.valueAsDate)} — ${formatDate.format(departure.valueAsDate)}</p><div class="trip-price">${price(room,trip)}</div><ul>${listFor(pet).map(v=>'<li>'+v+'</li>').join('')}</ul>`;
    $('#itinerary').showModal();
  });
  updateStay();
}
const packing=$('#packing-list'),schedule=$('#schedule');
if(packing || schedule) {
  const stored=saved('packing',[]);
  const checked=new Set(Array.isArray(stored)?stored:[]);
  function renderPet(){
    document.querySelectorAll('[data-pet]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pet===pet));
    if(schedule) {
      $('#day-photo').src='assets/'+(pet==='cat'?'catplay':'walk')+'.webp';
      $('#day-photo').alt=pet==='cat'?'Игра у окна в кошачьем крыле':'Прогулка по сосновой тропинке';
      schedule.innerHTML=routine[pet].map(([when,h,p])=>`<article><small>${when}</small><h3>${h}</h3><p>${p}</p></article>`).join('');
    }
    if(packing) {
      packing.innerHTML='<legend class="sr-only">Вещи к заезду</legend>'+listFor(pet).map(item=>`<label><input type="checkbox" value="${item}" ${checked.has(item)?'checked':''}><span>${item}</span></label>`).join('');
    }
  }
  document.querySelectorAll('[data-pet]').forEach(b=>b.addEventListener('click',()=>{pet=b.dataset.pet;renderPet();}));
  packing?.addEventListener('change',({target})=>{if(target.checked)checked.add(target.value);else checked.delete(target.value);save('packing',[...checked]);});
  renderPet();
}

// View controls are shared by the inline gallery, enlarged photographs and cover.
const gentleMotion = matchMedia('(prefers-reduced-motion: reduce)');
const motionCurve = 'cubic-bezier(.23,1,.32,1)';
const wrapIndex = (index, length) => (index + length) % length;

function bindSwipe(element, change, allowed = () => true) {
  let start;
  element.addEventListener('pointerdown', event => {
    start = event.isPrimary && event.button === 0 && allowed() ? {id:event.pointerId, x:event.clientX, y:event.clientY} : null;
  });
  element.addEventListener('pointercancel', () => { start = null; });
  element.addEventListener('pointerup', event => {
    if (!start || event.pointerId !== start.id) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    start = null;
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.4 && allowed()) change(dx < 0 ? 1 : -1);
  });
  element.addEventListener('dragstart', event => event.preventDefault());
}

function bindSteps(container, change) {
  container.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => change(Number(button.dataset.step)));
  });
}

const album = $('.cover-album');
if (album) {
  const photos = Array.from(album.querySelectorAll('.album-photo'));
  const labels = ['На веранде', 'В кошачьем крыле', 'На лесной тропе'];
  let current = 0;
  const show = direction => {
    current = wrapIndex(current + direction, photos.length);
    photos.forEach((photo, i) => {photo.dataset.active = String(i === current); photo.setAttribute('aria-hidden',i !== current);});
    $('#album-caption').textContent = labels[current];
  };
  show(0);
  bindSwipe($('.album-window'), show);
  bindSteps(album, show);
}

const stops = Array.from(document.querySelectorAll('.estate-stop'));
if (stops.length) {
  const images = document.querySelectorAll('[data-scene]');
  const links = document.querySelectorAll('[data-stop-link]');
  let active = -1;
  let frame = 0;
  function paintRoute() {
    frame = 0;
    const readingLine = innerHeight * .57;
    let index = 0;
    for (let i=1; i<stops.length; i++) {
      if (stops[i].getBoundingClientRect().top <= readingLine) index = i;
    }
    if (index === active) return;
    active = index;
    images.forEach((img, i) => { img.dataset.active = String(i === index); });
    links.forEach((link, i) => i === index ? link.setAttribute('aria-current','location') : link.removeAttribute('aria-current'));
  }
  const schedule = () => {if (!frame) frame = requestAnimationFrame(paintRoute);};
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  paintRoute();
}

if (room) {
  const buttons = Array.from(document.querySelectorAll('[data-view]'));
  const lightbox = $('.lightbox');
  const enlarged = $('#lightbox-photo');
  const stage = $('.lightbox-stage');
  const zoom = $('.lightbox-zoom');
  let current = 0, magnified = false, drag = null;
  let origin = {x:50, y:50};

  function setOrigin(x, y) {
    origin.x = Math.min(100, Math.max(0, x));
    origin.y = Math.min(100, Math.max(0, y));
    enlarged.style.transformOrigin = origin.x + '% ' + origin.y + '%';
  }
  function setZoom(on) {
    magnified = on;
    drag = null;
    setOrigin(50,50);
    stage.dataset.zoom = String(on);
    zoom.setAttribute('aria-pressed',String(on));
    zoom.textContent = on ? 'Уменьшить' : 'Приблизить';
  }
  function updateLarge() {
    enlarged.src = $('#tour-photo').src;
    enlarged.alt = $('#tour-photo').alt;
    $('#lightbox-caption').textContent = room.name + ' · ' + room.views[current];
  }
  function show(n, animate = true) {
    const next = wrapIndex(n,buttons.length);
    const changed = current !== next;
    current = next;
    const photo = $('#tour-photo');
    photo.src = 'assets/'+room.id+(next?'-'+next:'')+'.webp';
    photo.alt = room.name + ' — ' + room.views[next];
    $('#view-caption').textContent = room.views[next];
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===next)));
    setZoom(false);
    if(lightbox.open) updateLarge();
    if(changed && animate && !gentleMotion.matches){
      const target = lightbox.open ? enlarged : photo;
      target.getAnimations().forEach(animation=>animation.cancel());
      target.animate([{opacity:.42,transform:'scale(1.055)'},{opacity:1,transform:'scale(1)'}], {duration:280,easing:motionCurve});
    }
  }
  buttons.forEach((button,i)=>button.addEventListener('click',event=>show(i,event.detail!==0)));
  const advance = d => show(current+d);
  $('.expand-photo').addEventListener('click',()=>{
    updateLarge();setZoom(false);lightbox.showModal();
  });
  $('.lightbox-close').addEventListener('click',()=>lightbox.close());
  lightbox.addEventListener('close',()=>setZoom(false));
  zoom.addEventListener('click',()=>setZoom(!magnified));
  bindSteps(lightbox,advance);
  bindSwipe(stage,advance,()=>!magnified);
  bindSwipe($('.big-room'),advance);
  stage.addEventListener('pointerdown',event=>{
    if(!magnified || !event.isPrimary || event.button!==0) return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,originX:origin.x,originY:origin.y};
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove',event=>{
    if(!drag || drag.id!==event.pointerId)return;
    const rect=stage.getBoundingClientRect();
    setOrigin(drag.originX-(event.clientX-drag.x)*100/rect.width,drag.originY-(event.clientY-drag.y)*100/rect.height);
  });
  for (const evt of ['pointerup','pointercancel','lostpointercapture']) stage.addEventListener(evt,()=>{drag=null;});
  lightbox.addEventListener('keydown',event=>{
    if(event.key==='ArrowRight' || event.key==='ArrowLeft'){
      event.preventDefault();
      const direction=event.key==='ArrowRight'?1:-1;
      if(magnified) setOrigin(origin.x+direction*15,origin.y);
      else show(current+direction,false);
    }
    if(magnified && (event.key==='ArrowUp'||event.key==='ArrowDown')){
      event.preventDefault();setOrigin(origin.x,origin.y+(event.key==='ArrowDown'?15:-15));
    }
  });
  $('#itinerary .close').addEventListener('click',()=>$('#itinerary').close());
}
