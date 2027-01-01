# Color Vision Plates

I built an open-source color vision screening with 14 original colored-dot plates, published color-science references, and reproducible software tests. Numbers and shapes are generated in your browser, and your answers stay on your device.

[Try Color Vision Plates](https://whatcoloristhis.one/test/) in your browser. The [methods](#how-it-works) and [checks](#verify-changes) are described below.

I built this screening as a companion to [What Color Is This?](https://whatcoloristhis.one). That color-identification app is a separate project. This repository contains Color Vision Plates: the screening, its native iOS app and widget, and Android build configuration.

## What backs it up

- **Original plates.** The code generates numbers and shapes from CIELAB color specifications. Every plate's colors, answer, and design group are available to inspect.
- **Published methods.** Color calculations use CIEDE2000 and color-vision simulation methods discussed in the [references](#references). The documentation explains how those methods are used and where the approximations matter.
- **Reproducible checks.** The test suite checks color differences against 34 published reference pairs, verifies all 14 plate definitions, and exercises scoring and server behavior. You can run it locally without another repository or an account.

**This is a screening tool, not a clinical diagnosis.** Its plates and scoring rules have not been clinically validated: sensitivity, specificity, subtype accuracy, and severity assessment have not been established. Matching every plate does not rule out a color vision difference. An eye care professional can provide a clinical assessment.

## Run locally

Python 3 and the dependencies below are sufficient. No private sibling repository, account, API key, or JavaScript build step is required.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python api.py
```

Open **http://127.0.0.1:5012/**. The Flask server serves an explicit set of public assets and `/health`. For a local Gunicorn process, run `./start.sh` from the same environment. Keep databases, credentials, and other private files outside any public static document root.

## Verify changes

With Node.js and the Python environment above:

```sh
node --test tests/*.test.cjs
python -m unittest discover -s tests -p 'test_*.py'
```

These checks cover numerical fixtures, plate definitions and the existing simulation verifier, scoring rules, and the static-server route boundary. They run from this repository alone. Arithmetic and simulation consistency are engineering checks; they do not validate clinical performance.

For browser changes, run the full sequence: gray-patch check, practice plate, all 14 scored plates, results, and retake. Check keyboard operation and a narrow viewport. Changes to the shared page also affect the bundled iOS application; its native smoke tests cover the history bridge and retake flow. See [iOS instructions](ios/README.md).

The generated iOS project can be recreated from `ios/project.yml`. Keep build and signing
adjustments there, and keep private account settings local.

## How it works

Plates are rendered at runtime from CIELAB foreground/background specifications and seeded dot positions. They use numbers and geometric shapes inspired by Ishihara and HRR, rather than scans of those clinical plate sets.

| Count | Design group |
|---|---|
| 1 | Brightness-contrast control |
| 5 | General red-green |
| 2 | Experimental protan-design |
| 2 | Experimental deutan-design |
| 4 | Blue-yellow |

Figure and ground share the same CIELAB lightness, which is equal brightness for typical vision only. Calculated from published average cone data, the experimental protan-design and deutan-design plates leave a brightness difference that someone with that deficiency might use to read the figure. [The brightness note](docs/dichromat-brightness.md) has the numbers, sources, and options; nobody was tested.

`PLATES` and `scoreResults` are in `index.html`. All 14 scored plates run. The control stays first; the remaining order is shuffled. The result summarizes answers using ordered heuristic rules. Existing internal identifiers such as `protan`, `normal`, and `mild-tritan` are retained for native history and companion-app compatibility; they are not diagnoses or validated severity categories.

The gray-patch exercise checks visibility of grayscale differences. It cannot calibrate screen colors or detect all display filters. Display rendering, lighting, viewing distance, input, and number recognition can affect answers.

Retakes change dot positions and presentation order, but keep the same answers. Familiarity and answer memorization can therefore affect later attempts.

### Color mathematics

`color-math.js` contains my JavaScript implementation shared with What Color, including sRGB/CIELAB conversion, CIEDE2000, and single-plane color-vision simulations. This repository includes the code needed for its own screening and tests.

The page's `verifyPlates` checks color distances within that implementation and exposes `window.__PLATE_VERIFICATION`. Its thresholds are project heuristics. Viénot, Brettel, and Mollon (1999) describe single-plane protan/deutan display simulations. I use that reduction with Hunt-Pointer-Estevez cone responses, not the Smith-Pokorny matrix printed in the paper, so simulated colors differ from the paper's; see [the brightness note](docs/dichromat-brightness.md). The paper does not validate this screening or its approximate tritan matrix. None of these simulation checks establishes which figures a person can see.

## Privacy

The screening runs in the browser. Answers are not submitted to the Flask server. After a completed run, the page stores the result category, label, and timestamp in local storage under `whatcolor_test_result`, allowing the companion app on the same origin to read it. The Android banner stores its dismissal locally. Inside the Android apps the page hides that banner and its store buttons; it remembers that it is inside an app in session storage and under `wc-native-shell` in local storage. A service worker (`sw.js`) keeps a copy of the page's own files so it can open without a connection. The iOS shell stores screening history on the device through its native bridge.

The current web page loads pageview analytics from `stats.dr.eamer.dev`. The bundled iOS path disables analytics; the page uses local system fonts. Sharing starts only when you choose it. Server access logs can record page requests. The source includes no signup API and needs no signup database.

## Source map

| Path | Purpose |
|---|---|
| `index.html` | Page, plate rendering, answer grouping, native bridge |
| `color-math.js` | Color conversion, simulation, and difference calculations |
| `api.py`, `start.sh` | Optional Flask/Gunicorn static hosting |
| `tests/` | Standalone numerical, scoring, and server checks |
| `docs/dichromat-brightness.md` | Measured brightness gap on the subtype plates, with sources |
| `ios/` | Native app, history, widget, and tests; bundles the root page |
| `android-build/` | Bubblewrap TWA configuration and release checks |
| `pwa.webmanifest`, `.well-known/assetlinks.json` | Hosted Android identity and origin association |
| `privacy.html` | Hosted privacy page |

The Android TWA loads the hosted site. Building your own distribution requires your own application identity, signing material, and origin association. See [Android build instructions](android-build/README.md). Source availability does not describe current store approval or device-test status.

## Identifiers and fixtures

I keep the app's public URLs, application identifiers, and Android certificate
fingerprints because they connect the wrappers to the hosted screening. These
are public product metadata, not account credentials. The store screenshots are
simulator captures from the scripted demonstration flow in
`ios/ColorVisionTestUITests/ScreenshotTest.swift`, not participant data.

The only third-party numerical dataset is the 34 CIEDE2000 reference pairs from
Sharma, Wu, and Dalal (2005), linked in [the fixture notes](tests/fixtures/README.md).
It contains color coordinates and expected differences, with no personal records.
My MIT license covers the test harness, not those reference data. I retain
research citations and required copyright notices as attribution.

## Native release configuration

Copy `.env.example` to an ignored `.env` and replace the placeholders locally.
Export its settings before using fastlane or the Android signing script, for
example with `set -a; . ./.env; set +a`. The web app needs no credentials.
Native build and signing instructions are in the platform READMEs.

## Contributing

Keep the page dependency-light: no bundler or framework is required. Preserve the screening limitation on both the test and results screens. Include reproducible evidence for changes to color math or scoring, and distinguish a numerical test from evaluation with participants. Never commit signup records, local configuration, signing credentials, or personal review information.

## References

- [Brettel, Viénot & Mollon (1997), *Computerized simulation of color appearance for dichromats*](https://vision.psychol.cam.ac.uk/jdmollon/papers/Dichromat_simulation.pdf).
- [Viénot, Brettel & Mollon (1999), *Digital video colourmaps for checking the legibility of displays by dichromats*](https://vision.psychol.cam.ac.uk/jdmollon/papers/colourmaps.pdf).
- Sharma, Wu & Dalal (2005), *The CIEDE2000 color-difference formula: implementation notes, supplementary test data, and mathematical observations*. Color Research & Application 30(1), 21–30.
- Ishihara (1917), *Tests for Colour-Blindness*, and Hardy, Rand & Rittler (1954), *H-R-R polychromatic plates*, J. Opt. Soc. Am. 44(7), 509–523: historical inspiration for numbers and shapes, not a claim of equivalent performance.
- [National Eye Institute: testing for color vision deficiency](https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/color-blindness/testing-color-vision-deficiency).

## License

I release my original code under the [MIT License](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for the Feather Settings icon and numerical fixtures. Research citations identify methods and inspiration; they do not relicense the cited publications or clinical plate collections.
