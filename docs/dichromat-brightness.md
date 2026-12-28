# Brightness on the red-type and green-type plates

This note records a measured weakness in the current plates. It is a calculation from published average cone data. I have not tested anyone, and nothing here establishes what a person with a color vision difference will see.

## What I measured

Every scored plate gives its figure and ground the same CIELAB L\*. L\* is built on CIE luminance, which describes typical vision. Someone with no working L cones (protanopia) gets brightness from M cones, and someone with no working M cones (deuteranopia) gets it from L cones. Equal L\* does not mean equal brightness for them.

For each plate I took the figure and ground center colors as the 8-bit sRGB values the page draws, converted them to cone responses, and compared the cone the person still has. The table gives figure relative to ground.

| Plate | Group | Vienot 1999 (Smith-Pokorny) | Smith-Pokorny on CIE 1931 XYZ | CIE 2006 on CIE 1931 XYZ | Hunt-Pointer-Estevez | Gap ÷ dot-to-dot spread |
|---|---|---|---|---|---|---|
| 7 | red-type | +39.1% | +40.8% | +44.2% | +17.9% | 3.1 |
| 12 | red-type | +30.2% | +31.4% | +33.8% | +14.1% | 2.5 |
| 8 | green-type | −13.2% | −12.6% | −11.2% | −20.3% | 1.4 |
| 13 | green-type | −12.1% | −11.5% | −10.3% | −18.5% | 1.3 |
| 2, 3, 5 | general red-green, protan | −21% to −24% | −22% to −25% | −23% to −26% | −11% to −13% | 1.2 to 1.4 |
| 2, 3, 5 | general red-green, deutan | +13% to +15% | +13% to +14% | +11% to +12% | +22% to +25% | 0.7 to 0.8 |
| 9, 14 | general red-green, protan | −14% to −15% | −14% to −15% | −15% to −16% | −8% | 0.8 to 0.9 |
| 9, 14 | general red-green, deutan | +8% to +10% | +8% to +9% | +7% to +8% | +13% to +16% | 0.4 to 0.5 |
| 4, 6, 10, 11 | blue-yellow | luminance within 0.4% | | | | about 0 |

The last column divides the brightness gap by the random brightness variation between dots, both in lightness units (116·∛(response ÷ white) − 16) with the Vienot 1999 matrix. Near 0 the dot noise hides the gap.

So on plates 7 and 12 the figure is calculated to be 30% to 39% brighter than its ground for a protanope, about three times the dot noise. A person could read the 3 and the 7 from brightness and pass the two plates meant to separate red-type from green-type. Plates 8 and 13 have a smaller gap the other way for a deuteranope. All four cone sets agree on the direction; they differ on the size.

## Sources and method

- sRGB transfer function and primaries: IEC 61966-2-1. CIELAB: CIE 15, D65 white (95.047, 100, 108.883).
- Typical-vision luminance: CIE 1931 Y, from the sRGB matrix row (0.2126729, 0.7151522, 0.0721750).
- Main column: the linear RGB to LMS matrix printed as equation 4 of Viénot, Brettel & Mollon (1999), which uses the Smith & Pokorny (1975) cone fundamentals on Judd-Vos colorimetry: (17.8824, 43.5161, 4.11935), (3.45565, 27.1554, 3.86714), (0.0299566, 0.184309, 1.46709). That paper notes that working in LMS accounts for "the altered luminosity function of dichromats, especially for protanopes".
- Cross-checks: Smith & Pokorny (1975) fundamentals applied to CIE 1931 XYZ, L = 0.15514X + 0.54312Y − 0.03286Z, M = −0.15514X + 0.45684Y + 0.03286Z; the CIE 2006 (Stockman & Sharpe) 2° cone transform applied to CIE 1931 XYZ; and Hunt-Pointer-Estevez, which is what `color-math.js` uses. The first two are approximations because those fundamentals belong with other color-matching functions than CIE 1931.
- Protanope brightness is taken as the M-cone response and deuteranope brightness as the L-cone response. That is the reduction assumption behind the Smith & Pokorny fundamentals. Real observers vary.

## Confusion lines

A dichromat confuses two colors when they lie on a line through that deficiency's confusion point. Distances below are from the figure color to the line through the ground color, in CIE 1931 xy, using the points tabulated by Wyszecki & Stiles (1982): protan (0.747, 0.253), deutan (1.080, −0.080), tritan (0.171, 0).

| Plates | Group | Distance from line | As a share of the figure-ground separation |
|---|---|---|---|
| 4, 6, 10, 11 | blue-yellow | 0.004 to 0.008 | 1% to 3% |
| 2, 3, 5, 9, 14 | deutan | 0.003 to 0.005 | 3% to 5% |
| 2, 3, 5, 9, 14 | protan | 0.020 to 0.034 | 22% to 24% |
| 7, 12 | protan | 0.031, 0.018 | 17%, 12% |
| 8, 13 | deutan | 0.036, 0.036 | 24%, 28% |

The blue-yellow plates sit close to their lines. The red-type and green-type plates do not. With the Smith & Pokorny deutan point (1.40, −0.40), used in the same CIE 1931 diagram, plates 8 and 13 are closer, 0.020 and 0.022, so that result depends on which published point is used.

## Why the page's own check passes these plates

`verifyPlates` simulates each plate with the matrices in `color-math.js` and allows a CIEDE2000 difference up to 10. Those matrices are built on Hunt-Pointer-Estevez cone responses. The confusion points they imply are protan (0.837, 0.163) and deutan (2.302, −1.302), some way from the published ones above. With the matrix printed in the 1999 paper the simulated differences are:

| Plate | Group | `color-math.js` | Vienot 1999 matrix |
|---|---|---|---|
| 2 | protan | 5.2 | 10.6 |
| 3 | protan | 5.6 | 10.6 |
| 5 | protan | 6.6 | 12.2 |
| 7 | protan | 3.5 | 11.3 |
| 12 | protan | 3.2 | 7.3 |
| 8 | deutan | 5.1 | 5.8 |
| 13 | deutan | 5.0 | 6.0 |

Four protan plates would exceed the page's limit of 10. The limit is also loose: plate 12, with a calculated 30% brightness gap, passes it with either matrix.

## What I have not changed

The plate colors and the simulation matrices are unchanged. Changing a plate changes the screening people take on the web and in the apps, and results would no longer be comparable with earlier ones. `tests/science.test.cjs` records the figures above so they cannot drift unnoticed.

## Options

1. **Leave the plates and say so.** State on the page that the red-type and green-type split is the weakest part of the screening, or stop reporting the split and report red-green only. No plate changes. Cost: a wording or scoring change and one app update for iOS.
2. **Recolor the four subtype plates** so figure and ground match in both remaining cones (M and S for red-type, L and S for green-type). Typical viewers would then see a brightness difference on those plates as well as a color one; that cannot be avoided, because colors that match in L\* and in the remaining cones are the same color. Cost: new colors on four plates, the equal-L\* test rewritten, a web deploy, an iOS update, new store screenshots, and old and new results no longer comparable.
3. **Add brightness noise** to the dots on these plates so the gap is hidden. The gap on plate 7 is about three times the current spread, so the spread would need to roughly triple, which changes how the plates look and may make them harder for everyone. Same release costs as option 2.
4. **Switch `color-math.js` to the matrix printed in the 1999 paper.** This makes the check stricter and honest about protan. Plates 2, 3, 5 and 7 then fail it until recolored or the limit is raised, and the file is shared with What Color, so its simulated colors change too.
5. **Test with people first.** Ask a few people with known protan and deutan vision to try plates 7, 8, 12 and 13 before choosing among the above. The calculation predicts a cue; only people can show whether it is used.
