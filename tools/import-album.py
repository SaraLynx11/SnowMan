"""Import numbered card folders into local WebP assets (no source paths saved)."""
import json
import re
import sys
from pathlib import Path
from PIL import Image, ImageOps

root = Path(__file__).resolve().parent.parent
source = Path(sys.argv[1]).resolve()
asset_file = root / 'js/assets.js'
prefix = asset_file.read_text(encoding='utf-8').split('const ASSETS=', 1)[0]
assets = json.loads(asset_file.read_text(encoding='utf-8').split('const ASSETS=', 1)[1].strip().rstrip(';'))
catalog = assets['cards']
# Keep the original 43 identifiers and fixed discoveries intact on re-import.
catalog['cards'] = [c for c in catalog['cards'] if c.get('source') != 'minigame']
groups = [('avatar', 'avatar', 'Avatar'), ('Dragonball', 'dragonball', 'Dragon Ball'),
          ('one piece', 'onepiece', 'One Piece'), ('pokemon', 'pokemon', 'Pokémon'),
          ('studio ghibli', 'ghibli', 'Studio Ghibli'), ('ESPECIAL', 'special', 'Especiales'),
          ('jack', 'jack', 'El Extraño mundo de Jack'), ('disney', 'disney', 'Disney')]
new = []
for folder, category, title in groups:
    if not any(g['id'] == category for g in catalog['categories']):
        catalog['categories'].append({'id': category, 'name': title})
    files = sorted((p for p in (source / folder).iterdir() if p.suffix.lower() in {'.jpg', '.png', '.jpeg', '.webp'}),
                   key=lambda p: int(''.join(re.findall(r'\d', p.stem))))
    offset = max((c['number'] for c in catalog['cards'] if c['category'] == category), default=0)
    for file in files:
        number = offset + int(''.join(re.findall(r'\d', file.stem)))
        card_id = f'{category}-{number:02d}'
        relative = f'assets/images/cards/{category}/{card_id}.webp'
        target = root / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        with Image.open(file) as original:
            image = ImageOps.exif_transpose(original).convert('RGB')
            image.save(target, 'WEBP', quality=92, method=6)
            new.append({'id': card_id, 'category': category, 'number': number,
                        'title': f'{title} · {number:02d}', 'width': image.width,
                        'height': image.height, 'src': relative, 'source': 'minigame'})
catalog['cards'].extend(new)
asset_file.write_text(prefix + 'const ASSETS=' + json.dumps(assets, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
print(f'Imported {len(new)} new cards; {len(catalog["cards"])} total; local WebP images without EXIF metadata.')
