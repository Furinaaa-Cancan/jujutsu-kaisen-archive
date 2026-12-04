"""Check the published image inventory from the repository root."""
import csv
import hashlib
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def records(name):
    with (ROOT / 'catalog' / name).open(encoding='utf-8', newline='') as file:
        return list(csv.DictReader(file))


def verify():
    images = records('assets.csv')
    expected_paths = set()
    digests = set()
    for image in images:
        relative = Path(image['path'])
        if relative.parts[:2] != ('assets', image['category']) or '..' in relative.parts:
            raise ValueError(f'Invalid image path: {relative}')
        data = (ROOT / relative).read_bytes()
        digest = hashlib.md5(data).hexdigest()
        if digest != image['md5'] or len(data) != int(image['bytes']):
            raise ValueError(f'File differs from inventory: {relative}')
        canonical_path = unicodedata.normalize('NFC', relative.as_posix())
        if digest in digests or canonical_path in expected_paths:
            raise ValueError(f'Duplicate entry: {relative}')
        digests.add(digest)
        expected_paths.add(canonical_path)

    suffixes = {'.jpg', '.jpeg', '.png', '.webp', '.gif'}
    actual_paths = {unicodedata.normalize('NFC', path.relative_to(ROOT).as_posix())
                    for path in (ROOT / 'assets').rglob('*')
                    if path.suffix.lower() in suffixes and not path.name.startswith('._')}
    if not images or actual_paths != expected_paths:
        raise ValueError(f'Unmatched asset paths: {actual_paths ^ expected_paths}')

    sources = records('sources.csv')
    provenance = {(row['md5'], row['source_page'], row['source_url']) for row in sources}
    if {row['md5'] for row in sources} != digests:
        raise ValueError('Source records and image digests differ')
    if any((row['md5'], row['source_page'], row['source_url']) not in provenance for row in images):
        raise ValueError('An image is missing its primary source record')
    print(f'Verified {len(images)} unique images and {len(sources)} source records.')


if __name__ == '__main__':
    verify()
