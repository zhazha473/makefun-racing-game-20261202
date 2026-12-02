// input.js — keyboard state plus the clickable menu buttons. The game never
// reads keys directly; it reads this object, so staging and tests can drive
// the same input path the player uses.

import { KEY_BINDINGS } from './config.js';

export function makeInputState() {
  return {
    throttle: false,
    brake: false,
    left: false,
    right: false,
    handbrake: false,
    keysDown: new Set(),
    mouseX: 0,
    mouseY: 0,
    clicked: false,
    clickX: 0,
    clickY: 0,
  };
}

export function attachInput(input, canvas, callbacks) {
  const codeIn = (list, code) => list.includes(code);
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    input.keysDown.add(event.code);
    if (codeIn(KEY_BINDINGS.up, event.code)) input.throttle = true;
    if (codeIn(KEY_BINDINGS.down, event.code)) input.brake = true;
    if (codeIn(KEY_BINDINGS.left, event.code)) input.left = true;
    if (codeIn(KEY_BINDINGS.right, event.code)) input.right = true;
    if (codeIn(KEY_BINDINGS.handbrake, event.code)) input.handbrake = true;
    if (codeIn(KEY_BINDINGS.restart, event.code)) callbacks.onRestart();
    if (codeIn(KEY_BINDINGS.pause, event.code)) callbacks.onPause();
    if (codeIn(KEY_BINDINGS.mute, event.code)) callbacks.onMute();
    if (codeIn(KEY_BINDINGS.camera, event.code)) callbacks.onCamera();
    if (codeIn(KEY_BINDINGS.confirm, event.code)) callbacks.onConfirm();
    if (codeIn(KEY_BINDINGS.back, event.code)) callbacks.onBack();
  });
  window.addEventListener('keyup', (event) => {
    input.keysDown.delete(event.code);
    if (codeIn(KEY_BINDINGS.up, event.code)) input.throttle = false;
    if (codeIn(KEY_BINDINGS.down, event.code)) input.brake = false;
    if (codeIn(KEY_BINDINGS.left, event.code)) input.left = false;
    if (codeIn(KEY_BINDINGS.right, event.code)) input.right = false;
    if (codeIn(KEY_BINDINGS.handbrake, event.code)) input.handbrake = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.clickX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.clickY = (event.clientY - rect.top) * (canvas.height / rect.height);
    input.clicked = true;
    callbacks.onClick(input.clickX, input.clickY);
  });
  window.addEventListener('blur', () => {
    input.throttle = false;
    input.brake = false;
    input.left = false;
    input.right = false;
    input.handbrake = false;
    input.keysDown.clear();
  });
}

export function clearClick(input) {
  input.clicked = false;
}

export function driveInputFromKeys(input) {
  return {
    throttle: input.throttle,
    brake: input.brake,
    left: input.left,
    right: input.right,
    handbrake: input.handbrake,
  };
}
