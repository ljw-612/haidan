"""Assemble frames captured from Electron into a small, shareable action sheet."""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import json, sys

scenes = json.loads(Path(sys.argv[1]).read_text())
output = Path(sys.argv[2])
font = ImageFont.truetype('/System/Library/Fonts/STHeiti Light.ttc', 15)
labels = ['待机 · 眨眼', '点击 · 轻晃', '拖起 · 悬着', '放下 · 落稳', '喝水 · 点头', '偶尔 · 张望']
frames = []
for i in range(len(scenes[0]['files'])):
    canvas = Image.new('RGB', (660, 530), '#f5f3eb')
    draw = ImageDraw.Draw(canvas)
    for n, scene in enumerate(scenes):
        x, y = (n % 3) * 220, (n // 3) * 265
        pet = Image.open(scene['files'][i]).convert('RGB').resize((184, 205), Image.Resampling.LANCZOS)
        canvas.paste(pet, (x+18, y+35))
        draw.text((x+110, y+19), labels[n], fill='#505c54', font=font, anchor='mm')
    frames.append(canvas)
frames[0].save(output, save_all=True, append_images=frames[1:], duration=90, loop=0, optimize=False)
frames[3].save(output.with_suffix('.png'))
print(output)
