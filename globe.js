import { geoDistance, geoGraticule10, geoOrthographic, geoPath } from './assets/geo.js';

const places = {
  zurich: {
    title: 'Zürich, Switzerland',
    label: 'Zürich',
    point: [8.5417, 47.3769],
    view: [34, 32],
    scene: 0, link: ['See the Swiss Alps ↑','#top'],
    note: 'Where I’m based for my master’s at ETH.',
  },
  nepal: {
    title: 'Nepal',
    label: 'Nepal',
    point: [84.1, 28.3],
    view: [78, 27],
    scene: 1, link: ['See the Himalayas ↑','#top'],
    note: 'Where I grew up.',
  },
  medellin: {
    title: 'Medellín, Colombia',
    label: 'Medellín',
    point: [-75.5812, 6.2442],
    view: [-66, 8],
    scene: 2, link: ['See Medellín ↑','#top'],
    note: 'Where two neighbourhoods inspired my 3D mapping project.',
  },
  quebec: {
    title: 'Québec City, Canada',
    label: 'Québec City',
    point: [-71.2082, 46.8139],
    view: [-70, 34],
    link: ['Read the bridge study ↗','#footbridge'],
    note: 'Where I modelled a footbridge during a research internship.',
  },
  vellore: {
    title: 'Vellore, India', label: 'Vellore', point: [79.13,12.92], view: [76,16],
    note: 'I earned my civil engineering degree at VIT.',
    link: ['Education & awards ↗','cv.html#awards'],
  },
  chennai: {
    title: 'Chennai, India', label: 'Chennai', point: [80.27,13.08], view: [88,12],
    note: 'At IIT Madras I studied transport accident reports.',
    link: ['Research experience ↗','cv.html#experience'],
  },
  singapore: {
    title: 'Singapore', label: 'Singapore', point: [103.82,1.35], view: [110,4],
    note: 'At SIMTech I worked on extracting data from sustainability reports.',
    link: ['Research experience ↗','cv.html#experience'],
  },
  london: {
    title: 'London, United Kingdom', label: 'London', point: [-.13,51.51], view: [-10,47],
    note: 'My work with UCL focused on how disasters affected schools.',
    link: ['Research experience ↗','cv.html#experience'],
  },
};

const canvas = document.querySelector('#globe');
const context = canvas.getContext('2d');
const controls = document.querySelector('#place-controls');
const captionTitle = document.querySelector('#place-name');
const captionNote = document.querySelector('#place-note');
const buttons = [...controls.querySelectorAll('button')];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const projection = geoOrthographic().precision(.45);
const trace = geoPath(projection, context);
const grid = geoGraticule10();
const sphere = { type: 'Sphere' };

let land;
let selected = 'zurich';
let view = [...places.zurich.view];
let markerPositions = [];
let animation = 0;
let pendingDraw = 0;
let drag;

function render() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;

  const scale = Math.min(window.devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(width * scale);
  const pixelHeight = Math.round(height * scale);

  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.clearRect(0, 0, width, height);

  projection
    .translate([width / 2, height / 2])
    .scale(Math.min(width, height) * .47)
    .rotate([-view[0], -view[1]]);

  context.beginPath();
  trace(sphere);
  context.fillStyle = '#c7e7fa';
  context.fill();

  context.beginPath();
  trace(land);
  context.fillStyle = '#7cc2a1';
  context.fill();
  context.strokeStyle = '#41877d';
  context.lineWidth = .7;
  context.stroke();

  context.beginPath();
  trace(grid);
  context.strokeStyle = 'rgba(86, 113, 100, .23)';
  context.lineWidth = .65;
  context.stroke();

  context.beginPath();
  trace(sphere);
  context.strokeStyle = '#82b8c9';
  context.lineWidth = 1;
  context.stroke();

  markerPositions = Object.entries(places)
    .filter(([, place]) => geoDistance(place.point, view) < 88 * Math.PI / 180)
    .map(([id, place]) => ({ id, point: projection(place.point) }));

  // Keep the selected marker above neighbouring markers.
  for (const marker of markerPositions) {
    if (marker.id !== selected) drawMarker(marker, width);
  }
  const active = markerPositions.find(marker => marker.id === selected);
  if (active) drawMarker(active, width);
}

function drawMarker({ id, point: [x, y] }, width) {
  const active = id === selected;
  context.beginPath();
  context.arc(x, y, active ? 5 : 3.25, 0, Math.PI * 2);
  context.fillStyle = active ? '#ee402e' : '#162942';
  context.strokeStyle = '#fcfbf7';
  context.lineWidth = 1.5;
  context.fill();
  context.stroke();

  if (!active) return;

  const alignRight = x > width * .72;
  const labelX = x + (alignRight ? -9 : 9);
  context.textAlign = alignRight ? 'right' : 'left';
  context.textBaseline = 'middle';
  context.font = '600 13px Arial, sans-serif';
  context.lineJoin = 'round';
  context.lineWidth = 3;
  context.strokeText(places[id].label, labelX, y - 8);
  context.fillStyle = '#0c2036';
  context.fillText(places[id].label, labelX, y - 8);
}

function scheduleDraw() {
  if (pendingDraw) return;

  pendingDraw = requestAnimationFrame(() => {
    pendingDraw = 0;
    render();
  });
}

function wrapLongitude(longitude) {
  return ((longitude + 180) % 360 + 360) % 360 - 180;
}

function setView(longitude, latitude) {
  view = [wrapLongitude(longitude), Math.max(-75, Math.min(75, latitude))];
}

const link = document.querySelector('#place-link');
function updateLink(place) {
  link.textContent = place.link[0];
  link.href = place.link[1];
  link.hidden = false;
  link.onclick = () => {
    if (place.scene !== undefined) document.dispatchEvent(new CustomEvent('landscape', { detail: place.scene }));
  };
}

function choosePlace(id) {
  const place = places[id];
  selected = id;
  updateLink(place);
  captionTitle.textContent = place.title;
  captionNote.textContent = place.note;
  for (const button of buttons) {
    button.setAttribute('aria-pressed', String(button.dataset.place === id));
  }

  cancelAnimationFrame(animation);
  if (reducedMotion.matches) {
    view = [...place.view];
    render();
    return;
  }

  const [fromLongitude, fromLatitude] = view;
  const longitudeChange = wrapLongitude(place.view[0] - fromLongitude);
  const latitudeChange = place.view[1] - fromLatitude;
  const start = performance.now();

  function turn(now) {
    const t = Math.min(1, (now - start) / 520);
    const progress = 1 - (1 - t) ** 3;
    setView(fromLongitude + longitudeChange * progress, fromLatitude + latitudeChange * progress);
    render();
    if (t < 1) animation = requestAnimationFrame(turn);
  }

  animation = requestAnimationFrame(turn);
}

function beginDrag(event) {
  if (!event.isPrimary || event.button !== 0) return;
  cancelAnimationFrame(animation);
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, view: [...view], moved: false };
  canvas.setPointerCapture(event.pointerId);
}

function moveDrag(event) {
  if (drag?.id !== event.pointerId) return;

  const x = event.clientX - drag.x;
  const y = event.clientY - drag.y;
  if (!drag.moved && Math.hypot(x, y) < 4) return;

  drag.moved = true;
  canvas.classList.add('is-dragging');
  const degreesPerPixel = 200 / canvas.clientWidth;
  setView(drag.view[0] - x * degreesPerPixel, drag.view[1] + y * degreesPerPixel);
  scheduleDraw();
}

function endDrag(event) {
  if (drag?.id !== event.pointerId) return;

  const clicked = event.type === 'pointerup' && !drag.moved;
  drag = undefined;
  canvas.classList.remove('is-dragging');
  if (!clicked) return;

  const bounds = canvas.getBoundingClientRect();
  const x = event.clientX - bounds.left;
  const y = event.clientY - bounds.top;
  const nearest = markerPositions
    .map(marker => ({ id: marker.id, distance: Math.hypot(x - marker.point[0], y - marker.point[1]) }))
    .sort((a, b) => a.distance - b.distance)[0];

  if (nearest?.distance <= 17) choosePlace(nearest.id);
}

function turnByKey(event) {
  const offsets = {
    ArrowLeft: [-12, 0],
    ArrowRight: [12, 0],
    ArrowUp: [0, 12],
    ArrowDown: [0, -12],
  };
  const offset = offsets[event.key];
  if (!offset) return;

  event.preventDefault();
  cancelAnimationFrame(animation);
  setView(view[0] + offset[0], view[1] + offset[1]);
  scheduleDraw();
}

async function showGlobe() {
  if (!context) return;
  const response = await fetch(new URL('./assets/world-land.json', import.meta.url));
  if (!response.ok) throw new Error('The globe map was unavailable.');
  land = await response.json();

  canvas.hidden = false;
  document.querySelector('#globe-poster').hidden = true;
  document.querySelector('#globe-hint').hidden = false;
  controls.hidden = false;
  updateLink(places.zurich);
  render();

  for (const button of buttons) {
    button.addEventListener('click', () => choosePlace(button.dataset.place));
  }
  canvas.addEventListener('keydown', turnByKey);
  canvas.addEventListener('pointerdown', beginDrag);
  canvas.addEventListener('pointermove', moveDrag);
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('lostpointercapture', endDrag);
  new ResizeObserver(scheduleDraw).observe(canvas);
}

showGlobe().catch(error => console.error(error));
