# Color Vision Plates for iOS

I bundle the root screening in a native iOS shell.
A WKWebView app loads the **bundled** root `index.html` and
`color-math.js` without a network dependency. Native screens provide
on-device screening history, retest comparison, Settings, and sharing.
No sibling source checkout is required.

- App name: **Color Vision Plates** ("Color Vision Test" was taken on the App Store; bundle id unchanged)
- Bundle id: `one.whatcoloristhis.visiontest`
- Min iOS: 16.0

## Build

The `.xcodeproj` is generated. Edit `project.yml` and regenerate it.
No development team is committed. For device builds, pass your own team
with `DEVELOPMENT_TEAM=YOUR_DEVELOPER_TEAM_ID` to `xcodebuild`.

```bash
brew install xcodegen        # once — keep ≥ the version that generated
                             # the committed project (regenerating with
                             # an older xcodegen silently drops newer
                             # build settings; diff before committing)
cd ios
xcodegen generate
xcodebuild -project ColorVisionPlates.xcodeproj -scheme ColorVisionPlates \
  -destination 'platform=iOS Simulator,name=iPhone 17 Pro' build

# Smoke test (drives a full screening, verifies the JS bridge end to end)
xcodebuild -project ColorVisionPlates.xcodeproj -scheme ColorVisionPlates \
  -destination 'platform=iOS Simulator,name=iPhone 17 Pro' \
  -only-testing:ColorVisionTestUITests/SmokeTest \
  -only-testing:ColorVisionWidgetTests test
```

Web assets are referenced from the repo root via `path: ../index.html`
entries in `project.yml` (`buildPhase: resources`), so there is one source
of truth and no copies. Editing the web app updates the iOS app on the next
build.

## JS bridge contract

The shell injects `window.CVT_NATIVE = true` at document start.
`index.html` checks that flag and:

| Direction | Channel | Purpose |
|---|---|---|
| JS → Swift | `screeningResult` | `showResults()` posts `{type, label, rgFailed, rgTotal, byFailed, byTotal}`; `ResultStore` stamps the date and persists to UserDefaults (`screeningHistory`, capped at 100) |
| JS → Swift | `settings` | The injected gear button opens the native Settings sheet |
| JS → Swift | `share` | The share button posts `{text, url}` → `UIActivityViewController` (`navigator.share`/`clipboard` don't exist in a `file://` WKWebView) |
| native-mode DOM | none | Companion-app card collapses to one link (no TestFlight/APK links, per Guideline 2.2); GoatCounter never loads (privacy label: no data collected) |

`navigator.wakeLock` is unavailable in WKWebView; the shell pins
`UIApplication.isIdleTimerDisabled` for its foreground lifetime
instead.

## App icon

Source artwork and derived appearances: `scripts/icon-source.png` is
an Ishihara-style sibling of whatcolor's icon (green/cyan plate dots,
orange/red figure; a hidden triangle where whatcolor hides its
magnifying glass). `scripts/generate_icon.py` fits it to 1024 and
derives the dark appearance (white field → charcoal, dot colors
preserved) and the tinted appearance (luminance-separated mask, since
the plate's chroma-separated dots vanish in naive grayscale, which
is what the app tests for). Rerun after replacing the
source art.

## Release assets

I keep listing text in `fastlane/metadata/` and simulator demonstration captures
in `screenshots/`. These assets do not establish current store status. Check
listing text against `index.html` and recapture changed screens before submission.

`scripts/capture_screenshots.sh` runs `ScreenshotTest` separately from the
regression suite. Pass an available simulator name or UDID locally.

Before using `fastlane upload_listing`, export `FASTLANE_USER`,
`FASTLANE_TEAM_ID` (Developer Portal), and `FASTLANE_ITC_TEAM_ID`
(App Store Connect). The root `.env.example` lists placeholder settings;
fastlane does not load that file automatically. Supply these ignored files under
`fastlane/metadata/review_information/` locally: `first_name.txt`, `last_name.txt`,
`email_address.txt`, and `phone_number.txt`. Keep review contacts out of source.
The listing lane uploads metadata and screenshots; it does not upload a binary
or submit an app for review.

## What the native app adds (Guideline 4.2)

Screening history with retest-over-time comparison lives entirely in
native UI, and results arrive over the bridge. The app runs fully offline
from bundled assets, with no accounts, ads, analytics, or tracking
(`PrivacyInfo.xcprivacy` declares UserDefaults/CA92.1 only). This is a
screening, not a diagnostic device: the in-app copy repeats the disclaimer
on the test screen, the results page, and the history footer.

## Validation boundaries

The root page uses experimental scoring. Internal result IDs are retained
for history compatibility; visible result labels do not establish a
diagnosis, subtype, or severity. Simulator checks cover the bridge and
workflow, not physical display accuracy or clinical performance.

A future binary release needs its own device checks, screenshots, metadata
review, and store verification. Choose an available simulator name from
`xcrun simctl list devices available` when running the example commands.
