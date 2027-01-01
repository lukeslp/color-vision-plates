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
    style: {}, dataset: {}, children: [], value: '', disabled: false,
    classList: { add() {}, remove() {} },
    addEventListener(name, fn) { listeners.set(name, fn); },
    click() { if (!this.disabled) this.dispatchClick(); },
    dispatchClick() { listeners.get('click')({ currentTarget: this }); },
    set innerHTML(value) { this.children.length = 0; },
    appendChild(child) { this.children.push(child); },
    insertBefore(child) { this.children.unshift(child); },
    setAttribute() {},
    getAttribute() { return null; },
    querySelectorAll(selector) { return selector === 'button' ? this.children : []; },
    focus() {},
    scrollIntoView() {},
  };
}

test('retake repeats a failed gray-patch check and ignores duplicate exit taps', () => {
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
    innerWidth: 400, CVT_NATIVE: true, plateRenderCount: 0, addEventListener() {},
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
          if (canvas === testCanvas) {
            window.displayedPlate = plate;
            window.plateRenderCount++;
          }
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
  function finishScreening(first = 1) {
    for (let i = first; i <= 14; i++) {
      assert.equal(byId('plate-label').textContent, `Plate ${i} of 14`);
      answerPlate();
    }
    assert.equal(byId('results-section').style.display, 'flex');
    return byId('result-type').textContent;
  }
  function skipAfterWrongPatch() {
    assertControlsDisabled(false);
    byId('calibration-patches').children[0].click();
    assert.equal(byId('calibration-skip').style.display, '');
    byId('calibration-skip').click();
    assertControlsDisabled(true);
    const renders = window.plateRenderCount;
    byId('calibration-skip').dispatchClick();
    byId('calibration-patches').children[3].dispatchClick();
    byId('calibration-retry').dispatchClick();
    assertControlsDisabled(true);
    assert.equal(window.plateRenderCount, renders);
    assert.equal(timers.length, 0);
    assert.equal(window.hasCalibrationWarning(), true);
  }
  function assertControlsDisabled(expected) {
    for (const control of [...byId('calibration-patches').children,
      byId('calibration-retry'), byId('calibration-skip')]) {
      assert.equal(control.disabled, expected);
    }
  }

  byId('start-btn').click();
  byId('calibration-patches').children[0].click();
  const previousPatch = byId('calibration-patches').children[0];
  byId('calibration-retry').click();
  assert.notEqual(byId('calibration-patches').children[0], previousPatch);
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
  assertControlsDisabled(false);
  byId('calibration-patches').children[0].click();
  assert.equal(byId('calibration-skip').style.display, '');
  const renders = window.plateRenderCount;
  byId('calibration-patches').children[3].click();
  assertControlsDisabled(true);
  const feedback = byId('calibration-feedback').textContent;
  byId('calibration-patches').children[3].click();
  byId('calibration-patches').children[3].dispatchClick();
  byId('calibration-patches').children[0].dispatchClick();
  byId('calibration-skip').dispatchClick();
  byId('calibration-retry').dispatchClick();
  assertControlsDisabled(true);
  assert.equal(window.hasCalibrationWarning(), false);
  assert.equal(byId('calibration-feedback').textContent, feedback);
  assert.equal(window.plateRenderCount, renders);
  assert.equal(timers.length, 1);
  timers.shift()();
  assert.equal(window.plateRenderCount, renders + 1);
  answerPlate();
  byId('calibration-skip').dispatchClick();
  byId('calibration-patches').children[3].dispatchClick();
  while (timers.length) timers.shift()();
  assert.equal(window.plateRenderCount, renders + 2);
  assert.equal(finishScreening(2), 'Typical Color Vision');

  byId('retake-btn').click();
  assert.equal(byId('calibration-section').style.display, 'none');
  assert.equal(finishScreening(), 'Typical Color Vision');
  assert.deepEqual(savedLabels, ['Inconclusive', 'Inconclusive', 'Typical Color Vision', 'Typical Color Vision']);
});
