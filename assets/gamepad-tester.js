'use strict';

const connectButton = document.getElementById('gamepad-connect');
const disconnectButton = document.getElementById('gamepad-disconnect');
const playStationButton = document.getElementById('btnconnect');
const tester = document.getElementById('gamepad-tester');
const statusText = document.getElementById('gamepad-status');
const readings = document.getElementById('gamepad-readings');
const deviceSelect = document.getElementById('gamepad-device');
const mappingText = document.getElementById('gamepad-mapping');
const inputs = document.getElementById('gamepad-inputs');

// Standard mapping labels describe positions so Xbox and Nintendo face
// buttons can share the display despite having different printed letters.
const standardButtons = [
  'Face bottom', 'Face right', 'Face left', 'Face top',
  'Left bumper', 'Right bumper', 'Left trigger', 'Right trigger',
  'Select', 'Start', 'Left stick click', 'Right stick click',
  'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right', 'Home',
];
const standardAxes = ['Left stick X', 'Left stick Y', 'Right stick X', 'Right stick Y'];

let frame;
let devicesKey;
let layoutKey;
let buttonRows = [];
let axisRows = [];

function makeRows(title, count, labels, prefix, min) {
  const heading = document.createElement('h3');
  heading.className = 'h6';
  heading.textContent = title;
  const grid = document.createElement('div');
  grid.className = 'row row-cols-2 row-cols-md-4 g-2 mb-3';
  inputs.append(heading, grid);

  return Array.from({ length: count }, (_, index) => {
    const label = labels[index] || `${prefix} ${index}`;
    const cell = document.createElement('div');
    cell.className = 'col';
    const row = document.createElement('div');
    row.className = 'border rounded p-2 h-100';
    const name = document.createElement('div');
    name.className = 'small';
    name.textContent = label;
    const value = document.createElement('div');
    value.className = 'small font-monospace';
    const meter = document.createElement('meter');
    meter.className = 'w-100';
    meter.min = min;
    meter.max = 1;
    meter.setAttribute('aria-label', label);
    row.append(name, value, meter);
    cell.append(row);
    grid.append(cell);
    return { row, value, meter };
  });
}

function render() {
  let gamepads;
  try {
    gamepads = Array.from(navigator.getGamepads()).filter(pad => pad?.connected);
  } catch {
    readings.hidden = true;
    statusText.textContent = 'Gamepad access is unavailable here. Open PadBench in a browser tab.';
    return;
  }

  const key = JSON.stringify(gamepads.map(pad => [pad.index, pad.id]));
  if (key !== devicesKey) {
    const previous = deviceSelect.value;
    deviceSelect.replaceChildren(...gamepads.map(pad =>
      new Option(pad.id || `Controller ${pad.index + 1}`, pad.index)));
    if (gamepads.some(pad => String(pad.index) === previous)) deviceSelect.value = previous;
    devicesKey = key;
  }

  const pad = gamepads.find(pad => String(pad.index) === deviceSelect.value);
  readings.hidden = !pad;
  const message = pad ? '' : 'Connect by USB or Bluetooth, then press any controller button.';
  if (statusText.textContent !== message) statusText.textContent = message;
  if (!pad) return;

  const standard = pad.mapping === 'standard';
  const nextLayout = JSON.stringify([pad.index, standard, pad.buttons.length, pad.axes.length]);
  if (nextLayout !== layoutKey) {
    layoutKey = nextLayout;
    mappingText.textContent = standard ? 'Standard button layout' : 'Raw button and axis numbers';
    inputs.replaceChildren();
    buttonRows = makeRows('Buttons and triggers', pad.buttons.length, standard ? standardButtons : [], 'Button', 0);
    axisRows = makeRows('Stick and axis readings', pad.axes.length, standard ? standardAxes : [], 'Axis', -1);
  }

  pad.buttons.forEach(({ pressed, value }, index) => {
    const display = buttonRows[index];
    display.row.classList.toggle('border-info', pressed);
    display.value.textContent = `${Math.round(value * 100)}%${pressed ? ' · Pressed' : ''}`;
    display.meter.value = value;
  });

  pad.axes.forEach((value, index) => {
    axisRows[index].value.textContent = value.toFixed(3);
    axisRows[index].meter.value = value;
  });
}

function update() {
  render();
  frame = requestAnimationFrame(update);
}

function closeTester() {
  cancelAnimationFrame(frame);
  tester.hidden = true;
  connectButton.hidden = false;
}

connectButton.addEventListener('click', () => {
  connectButton.hidden = true;
  tester.hidden = false;
  playStationButton.hidden = !navigator.hid;
  if (typeof navigator.getGamepads !== 'function') {
    statusText.textContent = 'This browser does not support gamepad testing.';
    return;
  }
  update();
});

disconnectButton.addEventListener('click', closeTester);
document.addEventListener('padbench:playstation-connected', closeTester);
