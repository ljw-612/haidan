"""Split only the reference eye patches. No redraw, crop or shape changes.

The open-eyed composition reconstructs assets/urchin.png exactly. Requires
Pillow and NumPy only to regenerate; the application uses committed PNGs.
"""
from pathlib import Path
from PIL import Image
import numpy as np

root = Path(__file__).resolve().parents[1]
original = Image.open(root / 'assets/urchin.png').convert('RGBA')
body = np.array(original).copy()
# Rectangle bounds in the original 1097 x 1088 reference canvas.
eyes = {'left': (453, 215, 514, 277), 'right': (658, 235, 722, 294)}
for name, (left, top, right, bottom) in eyes.items():
    original.crop((left, top, right, bottom)).save(root / f'assets/pet/eye-{name}.png')
    # Interpolate the surrounding body texture under the eyes. The exact eye
    # patch is drawn over it at rest, and only scales vertically during a blink.
    upper = body[top - 1, left:right, :3].astype(float)
    lower = body[bottom, left:right, :3].astype(float)
    for y in range(top, bottom):
        amount = (y - top + 1) / (bottom - top + 1)
        body[y, left:right, :3] = np.rint(upper * (1 - amount) + lower * amount)
Image.fromarray(body).save(root / 'assets/pet/body.png', optimize=True)
rebuilt = Image.fromarray(body)
for name, bounds in eyes.items():
    rebuilt.paste(Image.open(root / f'assets/pet/eye-{name}.png'), bounds[:2])
assert np.array_equal(np.asarray(original), np.asarray(rebuilt))
print('Open-eyed layers reconstruct the reference PNG pixel for pixel.')
