'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ColorMath = require('../color-math.js');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>\s*(\(function\(\) \{\s*'use strict';\s*\/\/ ── Seeded PRNG[^]*?)<\/script>/)[1];

function element() {
  const listeners = new Map();
  return {
    style: {}, dataset: {}, children: [], value: '',
    classList: { add() {}, remove() {} },
    addEventListener(name, fn) { listeners.set(name, fn); },
    click() { listeners.get('click')({ currentTarget: this }); },
    set innerHTML(value) { this.children.length = 0; },
    appendChild(child) { this.children.push(child); },
    insertBefore(child) { this.children.unshift(child); },
    setAttribute() {},
    getAttribute() { return null; },
    querySelectorAll() { return []; },
    focus() {},
    scrollIntoView() {},
  };
}

test('retake repeats a failed gray-patch check and stays inconclusive until it passes', () => {
  const elements = new Map();
  function byId(id) {
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  }
  const shapes = new Map(['circle', 'triangle', 'square', 'star'].map(shape => {
    const button = element();
    button.dataset.shape = shape;
    return [shape, button];
  }));
  const document = {
    body: element(), documentElement: element(), getElementById: byId,
    createElement: element,
    querySelector: () => null,
    querySelectorAll: selector => selector === '.shape-btn' ? [...shapes.values()] : [],
  };
  const savedLabels = [];
  const window = {
    innerWidth: 400, CVT_NATIVE: true, addEventListener() {},
    webkit: { messageHandlers: { screeningResult: { postMessage: result => savedLabels.push(result.label) } } },
  };
  const math = Object.create(Math);
  math.random = () => 0.99999;
  const timers = [];
  const context = vm.createContext({
    document, window, ColorMath, Math: math, navigator: {},
    setTimeout(fn) { timers.push(fn); },
  });
  // Capture the plate shown to the user without drawing it.
  vm.runInContext(script.replace('        initHero();', `
        renderPlate = function(canvas, plate) {
          if (canvas === testCanvas) window.displayedPlate = plate;
        };
        window.hasCalibrationWarning = function() { return calibrationWarning; };
        initHero();`), context);

  function answerPlate() {
    const plate = window.displayedPlate;
    if (plate.type === 'number') {
      byId('answer-input').value = plate.correct;
      byId('next-btn').click();
    } else {
      shapes.get(plate.correct).click();
    }
  }
  function checkBlankAnswer() {
    const label = byId('plate-label').textContent;
    const plate = window.displayedPlate;
    byId('answer-input').value = '  ';
    byId('next-btn').click();
    assert.equal(window.displayedPlate, plate, 'A blank answer keeps the same plate');
    assert.equal(byId('plate-label').textContent, label);
    assert.match(byId('plate-question').textContent, /^Type a number/);
  }
  function finishScreening() {
    for (let i = 1; i <= 14; i++) {
      assert.equal(byId('plate-label').textContent, `Plate ${i} of 14`);
      answerPlate();
    }
    assert.equal(byId('results-section').style.display, 'flex');
    return byId('result-type').textContent;
  }
  function skipAfterWrongPatch() {
    byId('calibration-patches').children[0].click();
    assert.equal(byId('calibration-skip').style.display, '');
    byId('calibration-skip').click();
  }

  byId('start-btn').click();
  skipAfterWrongPatch();
  checkBlankAnswer();
  answerPlate(); // Practice plate.
  checkBlankAnswer(); // Control plate: a slip here used to end as Inconclusive.
  assert.equal(finishScreening(), 'Inconclusive');

  byId('retake-btn').click();
  const checkShown = byId('calibration-section').style.display === 'block';
  const warningKept = window.hasCalibrationWarning();
  if (checkShown) skipAfterWrongPatch();
  assert.equal(finishScreening(), 'Inconclusive');
  assert.ok(checkShown, 'Retake should offer the gray-patch check again');
  assert.ok(warningKept, 'Retake should carry the warning into the gray-patch check');

  byId('retake-btn').click();
  assert.equal(byId('calibration-section').style.display, 'block');
  byId('calibration-patches').children[3].click();
  timers.shift()();
  assert.equal(finishScreening(), 'Typical Color Vision');
  assert.deepEqual(savedLabels, ['Inconclusive', 'Inconclusive', 'Typical Color Vision']);
});
