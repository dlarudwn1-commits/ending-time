import { endOf, clock } from './lib/night.js';
const film = { min: Number(document.querySelector('#main').dataset.min) };
const draw = () => {
  const c = clock(endOf(film, Date.now()));
  document.querySelector('#lead').textContent = '지금 틀면';
  document.querySelector('#big').innerHTML = `${c.word} <b>${c.time}</b>`;
  document.querySelector('#tail').textContent = '끝';
};
draw(); setInterval(draw, 5000);
