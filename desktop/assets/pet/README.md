# Reference layers

These three PNGs are derived from `../urchin.png`, the approved transparent
1097 × 1088 reference. The body silhouette, ten short spines, cheeks and mouth
are unchanged. No image generation or new character design is involved.

- `body.png`: the reference with only two small eye rectangles filled using
  interpolated neighboring body pixels.
- `eye-left.png`: original pixels at `(453, 215, 514, 277)`.
- `eye-right.png`: original pixels at `(658, 235, 722, 294)`.

Placing the eye patches at those original coordinates reproduces the source
PNG exactly. The renderer scales the eye patches vertically for blinking and
transforms the complete artwork for gestures.

Regenerate with `python3 scripts/prepare-pet.py` from `desktop/` (Pillow and
NumPy required). The script verifies pixel-for-pixel reconstruction. No
Python dependency is needed when running the app.
