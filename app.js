'use strict';
const modal = document.querySelector('#booking');
const form = document.querySelector('#stay');
const room = document.querySelector('#room');
const arrival = document.querySelector('#arrival');
const departure = document.querySelector('#departure');
const result = document.querySelector('#result');
const prices = [2400, 1800, 3600];
const names = ['Лесной', 'На высоте', 'С террасой'];
const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const calendar = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeZone: 'UTC' });
const today = new Date();
const localDate = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
const day = 86400000;
const iso = date => date.toISOString().slice(0, 10);
arrival.min = iso(localDate);
arrival.value = iso(new Date(+localDate + day));
departure.value = iso(new Date(+localDate + 3 * day));
function nightsLabel(count) {
  const end = count % 10, two = count % 100;
  if (end === 1 && two !== 11) return 'ночь';
  return end >= 2 && end <= 4 && (two < 12 || two > 14) ? 'ночи' : 'ночей';
}
function calculate() {
  const nights = Math.round((departure.valueAsNumber - arrival.valueAsNumber) / day);
  const valid = nights > 0 && arrival.validity.valid && departure.validity.valid;
  document.querySelector('#duration').textContent = valid ? nights + ' ' + nightsLabel(nights) : 'Проверьте даты';
  document.querySelector('#total').textContent = valid ? money.format(nights * prices[room.value]) : '—';
}
function syncDates() {
  if (arrival.value) {
    departure.min = iso(new Date(arrival.valueAsNumber + day));
    if (departure.value && departure.value < departure.min) departure.value = departure.min;
  }
  calculate();
}
document.querySelectorAll('[data-book]').forEach(button => button.addEventListener('click', () => {
  if (button.dataset.book !== '') room.value = button.dataset.book;
  form.hidden = false;
  result.hidden = true;
  syncDates();
  modal.showModal();
}));
arrival.addEventListener('input', syncDates);
form.addEventListener('input', calculate);
form.addEventListener('submit', event => {
  event.preventDefault();
  document.querySelector('#recap').textContent = 'Номер «' + names[room.value] + '». С ' + calendar.format(arrival.valueAsDate) + ' по ' + calendar.format(departure.valueAsDate) + '. ' + document.querySelector('#duration').textContent + ' · ' + document.querySelector('#total').textContent + '.';
  form.hidden = true;
  result.hidden = false;
  document.querySelector('#edit').focus();
});
document.querySelector('#edit').addEventListener('click', () => {
  result.hidden = true;
  form.hidden = false;
  arrival.focus();
});
modal.querySelector('.close').addEventListener('click', () => modal.close());
modal.addEventListener('click', event => { if (event.target === modal && (event.clientX < modal.getBoundingClientRect().left || event.clientX > modal.getBoundingClientRect().right || event.clientY < modal.getBoundingClientRect().top || event.clientY > modal.getBoundingClientRect().bottom)) modal.close(); });

