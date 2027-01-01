'use strict';
// Checks on the page's markup and styles that keep it usable with a screen
// reader, by touch, and without telling colors apart.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');

test('holding Enter submits only once and a blank keeps the plate', () => {
  const platesSource = html.match(/^        var PLATES = \[[^]*?^        \];/m);
  const answerSource = html.match(/^        function showPlate\([^]*?^        answerInput\.addEventListener\('keydown', [^]*?^        \}\);/m);
  assert.ok(platesSource && answerSource, 'Missing plate or number answer code');

  const element = {
    style: {}, classList: { add() {}, remove() {} },
    setAttribute() {}, querySelectorAll() { return []; }, addEventListener() {},
  };
  let keydown;
  const answerInput = {
    value: '8', focus() {},
    addEventListener(type, handler) {
      if (type === 'keydown') keydown = handler;
    },
  };
  const answers = [];
  const context = vm.createContext({
    answerInput, answers, inDemo: true, currentPlate: 0, plateStartMs: 0,
    displayOrder: [0, 6, 11, 1], // Control, then both red-type classifiers
    window: {}, document: { getElementById: () => element },
    testCanvas: element, progressBar: element, numberAnswer: element,
    shapeAnswer: element, nextBtn: element, testPlateSize: () => 320, renderPlate() {},
    usePad: false, focusNumberEntry() { answerInput.value = ''; },
  });
  vm.runInContext(platesSource[0] + '\n' + answerSource[0], context);
  const enter = (repeat = false) => keydown({ key: 'Enter', repeat, preventDefault() {} });
  const submitted = () => answers.map(answer => [answer.plate, answer.userAnswer]);

  enter();
  assert.equal(context.inDemo, false);
  enter(true);
  assert.deepEqual(submitted(), [], 'holding Enter after practice should leave the control unanswered');

  answerInput.value = '12';
  enter();
  enter(true);
  enter(true);
  assert.deepEqual(submitted(), [[0, '12']], 'holding Enter after the control should leave both classifiers unanswered');
  assert.equal(context.currentPlate, 1);
  assert.equal(answerInput.value, '');

  enter();
  assert.deepEqual(submitted(), [[0, '12']], 'an empty box should not count as a missed plate');
  assert.equal(context.currentPlate, 1);
  assert.match(element.textContent, /^Type a number/);
  answerInput.value = '3';
  enter();
  assert.deepEqual(submitted(), [[0, '12'], [6, '3']]);
});

test('touch screens use the page number pad, not the system keyboard', () => {
  assert.match(html, /usePad = [^;]*pointer: coarse/);
  assert.match(html, /if \(usePad\) \{[^}]*answerInput\.readOnly = true;/);
  const keys = [...html.matchAll(/class="pad-key[^"]*" data-key="(\w+)"/g)].map(match => match[1]);
  assert.deepEqual(keys.sort(), ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'delete']);
});

test('digits are drawn without an outline that would close 6 and 9', () => {
  assert.doesNotMatch(html, /strokeText/);
});

test('plate label for screen readers names the task, not the plate group', () => {
  assert.ok(html.includes("': ' + prompt + ' hidden in the colored dots'"), 'Missing the plate label');
  assert.doesNotMatch(html, /testName \+ ' test/);
});

test('plate-by-plate rows mark matched, close and missed without relying on color', () => {
  for (const [mark, word] of [['\\u2713', 'Matched: '], ['\\u2248', 'Close: '], ['\\u2717', 'Missed: ']]) {
    assert.ok(html.includes(`mark = '${mark}'; spoken = '${word}';`), word);
  }
  assert.match(html, /markEl\.setAttribute\('aria-hidden', 'true'\)/);
  assert.match(html, /\.visually-hidden \{[^}]*clip/);
});

test('shape plates do not show a suggested answer', () => {
  // Hover styles only where a pointer can hover; focus goes to the group.
  assert.match(html, /@media \(hover: hover\) \{\s*\.shape-btn:hover/);
  assert.doesNotMatch(html.replace(/@media \(hover: hover\) \{[^}]*\}\s*\}/, ''), /\.shape-btn:hover/);
  assert.match(html, /getElementById\('shape-buttons'\);\s*if \(shapeGroup\) shapeGroup\.focus\(\);/);
  assert.doesNotMatch(html, /firstShape\.focus\(\)/);
  assert.match(html, /id="shape-buttons" role="group" aria-labelledby="plate-question" tabindex="-1"/);
});

test('small text keeps its contrast and small links keep a 48px touch target', () => {
  const note = html.match(/\.hero \.note \{[^}]*\}/)[0];
  assert.doesNotMatch(note, /opacity/);
  assert.match(html, /\.badge-cvd \{[^}]*color: #93a8f4;/);
  assert.match(html, /\.footer-links a \{[^}]*min-width: 48px; padding: 14px 8px;/);
  assert.match(html, /\.hero-method-link \{[^}]*padding: 14px 0;/);
  assert.match(html, /\.methodology-link \{[^}]*padding: 15px 12px;/);
});

test('progress bar has a name and a spoken value; Privacy opens beside the result', () => {
  assert.match(html, /role="progressbar" aria-label="Progress"[^>]*aria-valuetext="Plate 1 of 14"/);
  assert.match(html, /setAttribute\('aria-valuetext', 'Plate ' \+ \(index \+ 1\) \+ ' of ' \+ PLATES\.length\)/);
  assert.match(html, /<a href="https:\/\/whatcoloristhis\.one\/test\/privacy\.html" target="_blank" rel="noopener">Privacy<\/a>/);
});

test('the gray-patch check is announced when it opens and after each choice', () => {
  // The feedback line changes without taking focus, so it is a status message.
  assert.match(html, /<div id="calibration-feedback" role="status"/);
  // Start hides its own button; focus moves to the heading of the check.
  assert.match(html, /<h2 id="calibration-title" tabindex="-1"/);
  const show = html.match(/^        function showCalibration\(\) \{[^]*?^        \}/m)[0];
  let focused = null;
  const section = { style: {}, scrollIntoView() {} };
  vm.runInContext(show + '\nshowCalibration();', vm.createContext({
    calibrationSection: section, renderCalibrationPatches() {}, requestWakeLock() {},
    document: { getElementById: id => ({ focus() { focused = id; } }) },
  }));
  assert.equal(section.style.display, 'block');
  assert.equal(focused, 'calibration-title');
});

test('the retake button says what changes, and the iOS smoke test taps it by that name', () => {
  // A retake keeps the same 14 figures and answers; only dots and order change.
  const label = html.match(/id="retake-btn">([^<]*)</)[1];
  assert.doesNotMatch(label, /different plates/i);
  const smoke = fs.readFileSync(path.join(__dirname, '../ios/ColorVisionTestUITests/SmokeTest.swift'), 'utf8');
  assert.ok(smoke.includes(`webView.buttons["${label}"]`), 'SmokeTest.swift looks for another label');
});

test('sources are cited as published and the simulation is credited as the code runs it', () => {
  const root = path.join(__dirname, '..');
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  const about = fs.readFileSync(path.join(root, 'ios/ColorVisionTest/SettingsViewController.swift'), 'utf8');
  const math = fs.readFileSync(path.join(root, 'color-math.js'), 'utf8');
  // Hardy, Rand & Rittler (1954) is a journal paper: J. Opt. Soc. Am. 44(7), 509-523.
  for (const text of [html, readme, about]) {
    assert.match(text, /H-R-R[\s\\]+polychromatic plates/i);
    assert.doesNotMatch(text, /HRR\s+Pseudoisochromatic Plates/);
  }
  // One matrix per deficiency is the 1999 single-plane method, not the 1997 one.
  assert.doesNotMatch(about, /confusion-line geometry from Brettel/);
  assert.match(about, /single-plane color-vision \\\s+simulation \(after Viénot, Brettel & Mollon, 1999\)/);
  assert.doesNotMatch(math, /CVD simulation \(Brettel 1997\)/);
  for (const text of [html, readme, math]) assert.match(text, /Hunt-Pointer-Estevez/);
});
