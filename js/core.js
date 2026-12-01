/* Prize rules for NAVIDAD4. No storage, UI, network calls or personal data. */
(function (root) {
'use strict';

// Published edition: saved preferences cannot bypass the calendar.
const CONFIG = Object.freeze({
  modoPrueba: false,
  especialDisponibleEnPrueba: false,
  zonaHoraria: 'America/Argentina/Buenos_Aires',
  inicio: '2026-12-01',
  aperturaEspecial: '2026-12-24T00:00:00-03:00'
});

const kinds = [
  {id:'coal', title:'Carbón', short:'Carbón', count:5},
  ...[[2000,'2.000'],[5000,'5.000'],[10000,'10.000'],[50000,'50.000'],[100000,'100.000']].map(([points,label]) => ({
    id:'points'+points, title:'Ganaste '+label+' puntos de Kick', short:label+' puntos', count:3, points
  })),
  {id:'screen', title:'Tu nombre en el stream por un día', short:'Tu nombre en el stream', count:1},
  {id:'vip', title:'VIP por una semana', short:'VIP · 7 días', count:1},
  {id:'song', title:'Elegí una canción para la intro · Máximo 4 minutos', short:'Elegir la canción', count:1},
  {id:'role', title:'Elegí un rol del servidor que no tengas', short:'Elegir un rol', count:1}
].map(item => Object.freeze(item));
Object.freeze(kinds);

const special = Object.freeze({id:'special', title:'¡El rol navideño es tuyo!', short:'Rol navideño de Discord', count:1});
const catalog = Object.freeze([...kinds, special]);
const pool = Object.freeze(kinds.flatMap(kind => Array.from({length:kind.count}, (_,index) => Object.freeze({
  id:kind.id+'-'+index,
  kind:kind.id,
  ...(kind.id === 'coal' ? {meme:index} : {})
}))));
const specialTicket = Object.freeze({id:'special-0', kind:'special'});
const tickets = new Map([...pool, specialTicket].map(ticket => [ticket.id,ticket]));
const TOTAL_GIFTS = pool.length + 1, SPECIAL_BOX = TOTAL_GIFTS;
const MINIGAME_BOXES = Object.freeze([1,3,5,6,8,10,11,13,15,16,18,20,21,22,24]);
function minigameFor(box) { const index=MINIGAME_BOXES.indexOf(box); return index<0?null:index%11; }
function normalizeName(value) {
  if(typeof value!=='string')return '';
  const name=value.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').replace(/\s+/g,' ').trim();
  return name&&Array.from(name).length<=32?name:'';
}
function prizeMessage(name,record) {
  name=normalizeName(name);if(!name)throw new Error('Falta el nombre');
  const award=catalog.find(item=>item.id===record.kind);if(!award)throw new Error('Premio inválido');
  const labels={coal:'carbón',screen:'un día con tu nombre en pantalla',vip:'VIP por una semana',song:'elegir la canción de la intro (máximo 4 minutos)',role:'elegir un rol del servidor que no tengas',special:'el rol navideño de Discord'};
  const reward=award.points?new Intl.NumberFormat('es-AR').format(award.points)+' puntos de Kick':labels[award.id];
  return name+', ganaste '+reward;
}
const houses = Object.freeze([
  Object.freeze([SPECIAL_BOX]),
  Object.freeze([1,2,3,4,5]),
  Object.freeze([6,7,8,9,10]),
  Object.freeze([11,12,13,14,15]),
  Object.freeze([16,17,18,19,20]),
  Object.freeze([21,22,23,24])
]);
const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone:CONFIG.zonaHoraria, year:'numeric', month:'2-digit', day:'2-digit'
});

function houseFor(box) {
  if (!Number.isInteger(box) || box < 1 || box > TOTAL_GIFTS) return null;
  return box === SPECIAL_BOX ? 0 : Math.min(5, Math.floor((box-1)/5)+1);
}
function giftsForHouse(house) {
  if (house === 'village') house = 0;
  return Number.isInteger(house) && house >= 0 && house < houses.length ? [...houses[house]] : [];
}
function empty() { return {version:1, records:[], lastDay:null}; }
function validDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}
function dayKey(now = new Date()) {
  const date = validDate(now);
  if (!date) throw new TypeError('Fecha inválida');
  const fields = Object.fromEntries(formatter.formatToParts(date).map(part => [part.type,part.value]));
  return fields.year+'-'+fields.month+'-'+fields.day;
}
function validate(raw) {
  if (!raw || raw.version !== 1 || !Array.isArray(raw.records) || raw.records.length > TOTAL_GIFTS) throw new Error('Estado inválido');
  const seenBoxes = new Set(), seenPrizes = new Set(), records = [];
  let latestDay = null;
  for (const row of raw.records) {
    if (!row || typeof row !== 'object') throw new Error('Registro inválido');
    const ticket = tickets.get(row.prize);
    const date = typeof row.time === 'string' ? validDate(row.time) : null;
    if (!Number.isInteger(row.box) || houseFor(row.box) === null || seenBoxes.has(row.box) ||
        !ticket || seenPrizes.has(row.prize) || row.kind !== ticket.kind ||
        ((row.box === SPECIAL_BOX) !== (ticket.kind === 'special')) || !date ||
        row.day !== dayKey(date) || row.meme !== ticket.meme) throw new Error('Registro inválido');
    seenBoxes.add(row.box); seenPrizes.add(row.prize);
    records.push({box:row.box, prize:row.prize, kind:row.kind, time:row.time, day:row.day,
      ...(ticket.meme !== undefined ? {meme:ticket.meme} : {})});
    if (row.box !== SPECIAL_BOX && (latestDay === null || row.day > latestDay)) latestDay = row.day;
  }
  if (raw.lastDay !== latestDay) throw new Error('Fecha de progreso inválida');
  return {version:1, records, lastDay:latestDay};
}
function remaining(state) {
  const used = new Set(state.records.map(record => record.prize));
  return pool.filter(ticket => !used.has(ticket.id));
}
function gate(state, box, now = new Date(), test = CONFIG.modoPrueba) {
  test = CONFIG.modoPrueba && test;
  if (houseFor(box) === null) return 'invalid';
  const date = validDate(now);
  if (!date) return 'invalidDate';
  if (box === SPECIAL_BOX && date.getTime() < Date.parse(CONFIG.aperturaEspecial) && !(CONFIG.modoPrueba && test && CONFIG.especialDisponibleEnPrueba)) return 'specialLocked';
  if (state.records.some(record => record.box === box)) return 'opened';
  if (box === SPECIAL_BOX || test) return null;
  const today = dayKey(date);
  if (today < CONFIG.inicio) return 'notStarted';
  if (state.lastDay && today <= state.lastDay) return 'dailyLocked';
  return null;
}
function randomIndex(n) {
  const range = 0x100000000;
  if (!Number.isSafeInteger(n) || n < 1 || n > range) throw new RangeError('Tamaño de sorteo inválido');
  const source = root.crypto || globalThis.crypto;
  if (!source || typeof source.getRandomValues !== 'function') throw new Error('Generador aleatorio no disponible');
  const values = new Uint32Array(1), limit = Math.floor(range/n)*n;
  do { source.getRandomValues(values); } while (values[0] >= limit);
  return values[0] % n;
}
function open(raw, box, now = new Date(), test = CONFIG.modoPrueba, pick = randomIndex) {
  const state = validate(raw);
  const denied = gate(state, box, now, test);
  if (denied) throw new Error(denied);
  const date = validDate(now), available = remaining(state);
  let ticket = specialTicket;
  if (box !== SPECIAL_BOX) {
    if (!available.length) throw new Error('Inventario vacío');
    const index = pick(available.length);
    if (!Number.isInteger(index) || index < 0 || index >= available.length) throw new Error('Selección aleatoria inválida');
    ticket = available[index];
  }
  const record = {box, prize:ticket.id, kind:ticket.kind, time:date.toISOString(), day:dayKey(date),
    ...(ticket.meme !== undefined ? {meme:ticket.meme} : {})};
  const latestDay = box === SPECIAL_BOX ? state.lastDay : state.lastDay && state.lastDay > record.day ? state.lastDay : record.day;
  return {state:{version:1, records:[...state.records,record], lastDay:latestDay}, record};
}

root.Navidad4Core = Object.freeze({CONFIG, TOTAL_GIFTS, SPECIAL_BOX, MINIGAME_BOXES, minigameFor, normalizeName, prizeMessage, catalog, kinds, special, pool, houseFor, giftsForHouse, empty,
  validate, dayKey, gate, open, remaining, randomIndex});
})(typeof window !== 'undefined' ? window : globalThis);
