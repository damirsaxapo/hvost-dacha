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
const search = $('#stay-search'), arrival = $('#arrival'), departure = $('#departure');
const tour = $('#booking'), itinerary = $('#itinerary');
const day = 86400000;
const money = new Intl.NumberFormat('ru-RU', {style: 'currency', currency: 'RUB', maximumFractionDigits: 0});
const formatDate = new Intl.DateTimeFormat('ru-RU', {day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const now = new Date();
const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
const iso = time => new Date(time).toISOString().slice(0, 10);
arrival.min = iso(today);
arrival.value = iso(today + day);
departure.value = iso(today + 4 * day);
let selected;
let activePet;
const packed = new Set();
function query() {
  return {pet: search.elements.pet.value, guests: Number($('#guests').value),
    nights: Math.round((departure.valueAsNumber - arrival.valueAsNumber) / day)};
}
const forms = new Intl.PluralRules('ru');
const nightForms = {one:'ночь', few:'ночи', many:'ночей', other:'ночи'};
function nightsText(nights) { return nights + ' ' + nightForms[forms.select(nights)]; }
function guestText(pet, guests) {
  return pet === 'dog' ? (guests === 1 ? 'Одна собака' : 'Две собаки') : (guests === 1 ? 'Одна кошка' : 'Две кошки');
}
function cost(room, guests, nights) { return (room.rate + (guests - 1) * room.supplement) * nights; }
function priceLine(room) {
  const {guests, nights} = query();
  const extra = guests === 2 ? ' + ' + money.format(room.supplement) + ' за второго гостя' : '';
  return '<span>' + money.format(room.rate) + ' за ночь' + extra + '</span><strong>' + money.format(cost(room, guests, nights)) + ' <small>за ' + nightsText(nights) + '</small></strong>';
}
function specs(room) {
  const sharing = room.capacity === 1 ? 'Один гость' : 'До двух из одной семьи';
  return [['Площадь',room.area],['Окно',room.window],['Размещение',sharing],['В комнате',room.feature],['Второй питомец',room.capacity===1 ? 'Отдельный номер' : '+' + money.format(room.supplement) + ' за ночь']]
    .map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
}
function listFor(pet) {
  return ['Ветеринарный паспорт', 'Привычный корм на весь срок', 'Любимая вещь с запахом дома',
    pet === 'dog' ? 'Поводок и привычная амуниция' : 'Переноска для дороги'];
}
function displayRoutine(pet) {
  if (activePet === pet) return;
  activePet = pet;
  $('.day-title p').textContent = pet === 'dog' ? 'День собаки в саду и в своей комнате. Время прогулок и кормления подберём под привычки гостя.' : 'День кошки в тихом крыле. Чередуем игры и отдых в привычном для гостя ритме.';
  $('.timeline').innerHTML = routine[pet].map(([when,title,body])=>`<div><small>${when}</small><div><h3>${title}</h3><p>${body}</p></div></div>`).join('');
  $('#packing-list').innerHTML = '<legend class="sr-only">Памятка к заезду</legend>' + listFor(pet).map(item=>`<label><input type="checkbox" value="${item}" ${packed.has(item)?'checked':''}><span>${item}</span></label>`).join('');
}
$('#packing-list').addEventListener('change', ({target})=>{
  if (target.checked) packed.add(target.value); else packed.delete(target.value);
});
function update() {
  const {pet, guests, nights} = query();
  displayRoutine(pet);
  const valid = search.checkValidity() && nights > 0;
  const matches = rooms.filter(room=>room.pet === pet && room.capacity >= guests);
  $('#matches').textContent = valid ? guestText(pet, guests) + ' · ' + nightsText(nights) : 'Укажите даты поездки. Выезд должен быть позже заезда.';
  $('#room-list').innerHTML = valid ? matches.map(room=>`
    <article class="room">
      <div class="room-photo"><img src="assets/${room.id}.webp" alt="Интерьер номера «${room.name}»"><span>${room.pet==='cat'?'Для кошек':'Для собак'}</span></div>
      <h3>${room.name}</h3><div class="room-price">${priceLine(room)}</div><p>${room.description}</p><dl class="specs">${specs(room)}</dl><button class="button green" data-room="${room.id}">Осмотреть номер</button>
    </article>`).join('') : '';
}
function syncDeparture(adjust) {
  departure.min = arrival.value ? iso(arrival.valueAsNumber + day) : iso(today + day);
  if (adjust && departure.value && departure.value < departure.min) departure.value = departure.min;
}
search.addEventListener('input',event=>{ if(event.target === arrival) syncDeparture(true); update(); });
search.addEventListener('submit',event=>{event.preventDefault();update();$('#rooms').scrollIntoView();$('#room-list [data-room]')?.focus({preventScroll:true});});
function view(index) {
  const filename = selected.id + (index ? '-' + index : '') + '.webp';
  $('#tour-photo').src = 'assets/' + filename;
  $('#tour-photo').alt = selected.name + ' — ' + selected.views[index];
  $('#view-caption').textContent = selected.views[index];
  document.querySelectorAll('[data-view]').forEach((button,i)=>button.setAttribute('aria-pressed', i === index));
}
$('#room-list').addEventListener('click', event=>{
  const choice = event.target.closest('[data-room]');
  if (!choice || !search.reportValidity()) return;
  selected = rooms.find(room=>room.id === choice.dataset.room);
  $('#room-name').textContent = selected.name;
  $('#room-desc').textContent = selected.description;
  $('#room-specs').innerHTML = specs(selected);
  $('#trip-price').innerHTML = '<span>' + formatDate.format(arrival.valueAsDate) + ' — ' + formatDate.format(departure.valueAsDate) + '</span>' + priceLine(selected);
  $('#tour-views').innerHTML = selected.views.map((name,i)=>`<button type="button" data-view="${i}">${name}</button>`).join('');
  view(0);
  tour.showModal();
});
$('#tour-views').addEventListener('click', event=>{
  const button = event.target.closest('[data-view]');
  if (button) view(Number(button.dataset.view));
});
$('#make-plan').addEventListener('click',()=>{
  const {pet,guests,nights}=query();
  $('#recap').innerHTML = `<h3>${selected.name}</h3><p>${guestText(pet,guests)} · ${formatDate.format(arrival.valueAsDate)} — ${formatDate.format(departure.valueAsDate)}</p>
    <div class="trip-price">${priceLine(selected)}</div><h4>С собой в поездку</h4><ul>${listFor(pet).map(item=>'<li>'+item+'</li>').join('')}</ul>`;
  tour.close();itinerary.showModal();
});
function returnToSearch() {
  this.closest('dialog').close();
  arrival.focus();
}
document.querySelectorAll('[data-edit]').forEach(button=>button.addEventListener('click',returnToSearch));
function closeDialog(modal) {
  modal.close();
  $('#room-list [data-room="'+selected.id+'"]')?.focus({preventScroll:true});
}
for (const modal of [tour,itinerary]) {
  modal.querySelector('.close').addEventListener('click',()=>closeDialog(modal));
  modal.addEventListener('click',event=>{
    const rect = modal.getBoundingClientRect();
    if (event.target === modal && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) closeDialog(modal);
  });
}
$('#finish-plan').addEventListener('click',()=>closeDialog(itinerary));
syncDeparture(false);
update();