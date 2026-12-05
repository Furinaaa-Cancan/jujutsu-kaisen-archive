"""Build the static Pages image browser in _site/."""
import csv
import json
import os
import shutil
from pathlib import Path
from urllib.parse import quote

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / '_site'
REPO = 'https://github.com/Furinaaa-Cancan/jujutsu-kaisen-archive'


def main():
    revision = os.environ.get('GITHUB_SHA', 'main')
    shutil.copytree(ROOT / 'site', OUTPUT, dirs_exist_ok=True)
    thumbnails = OUTPUT / 'thumbs'
    thumbnails.mkdir(exist_ok=True)
    with (ROOT / 'catalog/categories.tsv').open(encoding='utf-8', newline='') as file:
        categories = {key: {'en': en, 'ja': ja} for key, en, ja in csv.reader(file, delimiter='\t')}
    items = []
    with (ROOT / 'catalog/assets.csv').open(encoding='utf-8', newline='') as file:
        for row in csv.DictReader(file):
            path = ROOT / row['path']
            with Image.open(path) as source:
                if source.size != (int(row['width']), int(row['height'])):
                    raise ValueError(f'Unexpected image dimensions: {path}')
                image = ImageOps.exif_transpose(source)
                image.thumbnail((540, 400))
                image.save(thumbnails / (row['md5'] + '.webp'), quality=77)
            items.append({
                'title': row['title'], 'category': row['category'], 'group': row['collection'],
                'size': f"{row['width']} × {row['height']}", 'thumb': 'thumbs/' + row['md5'] + '.webp',
                'file': f"{REPO}/blob/{revision}/{quote(row['path'])}", 'source': row['source_page'],
            })
    order = list(categories)
    items.sort(key=lambda item: order.index(item['category']))
    data = {'categories': categories, 'items': items}
    (OUTPUT / 'collection.json').write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')


if __name__ == '__main__':
    main()
