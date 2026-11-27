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
if(room) {
  document.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>{
    const n=Number(button.dataset.view);
    $('#tour-photo').src='assets/'+room.id+(n?'-'+n:'')+'.webp';
    $('#tour-photo').alt=room.name+' — '+room.views[n];
    $('#view-caption').textContent=room.views[n];
    document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b===button));
  }));
  $('#itinerary .close').addEventListener('click',()=>$('#itinerary').close());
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
