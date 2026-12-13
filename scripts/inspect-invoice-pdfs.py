"""Inspect the actual exported PDF pages, including rasterized invoice text."""
import concurrent.futures
import json
import re
from pathlib import Path

import pymupdf
import subprocess
from PIL import Image, ImageChops

ROOT = Path('artifacts/pdf-matrix')
TESSERACT = r'C:\Program Files\Tesseract-OCR\tesseract.exe'

def inspect(file):
    doc = pymupdf.open(file)
    result = {'file': file.name, 'pages': len(doc), 'a4': all(abs(p.rect.width-595.28)<1 and abs(p.rect.height-841.89)<1 for p in doc)}
    if file.stem.endswith('-long') or file.stem.endswith('-large'):
        cache = file.with_suffix('.txt')
        if cache.exists() and cache.stat().st_mtime >= file.stat().st_mtime:
            combined = cache.read_text(encoding='utf-8')
        else:
            text = []
            for page in doc:
                pix = page.get_pixmap(matrix=pymupdf.Matrix(2, 2))
                text.append(subprocess.run([TESSERACT, 'stdin', 'stdout', '--tessdata-dir', str(ROOT / 'ocr'), '-l', 'eng', '--psm', '3'], input=pix.tobytes('png'), capture_output=True, timeout=60, check=True).stdout.decode('utf-8'))
            combined = '\n'.join(text)
        file.with_suffix('.txt').write_text(combined, encoding='utf-8')
        if file.stem.endswith('-long'):
            # OCR commonly reads the two strokes in 11 as lowercase l.
            found = set(int(re.sub(r'[Il]', '1', n)) for n in re.findall(r'Service\s*([0-9Il]{1,2})\b', combined, re.I))
            result['missing_items'] = sorted(set(range(1,51))-found)
            result['has_total'] = '12,550' in combined
        else:
            result['has_large_amount'] = '12,344,444,332.11' in combined.replace(' ', '')
            result['large_amount_occurrences'] = combined.replace(' ', '').count('12,344,444,332.11')
    print(json.dumps(result), flush=True)
    return result

if __name__ == '__main__':
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as executor:
        results = list(executor.map(inspect, sorted(ROOT.glob('*.pdf'))))
    for design in ['modern','classic','apple','floral','meadow','midnight','editorial']:
        a, b = ROOT / f'{design}-standard.pdf', ROOT / f'{design}-mobile.pdf'
        if a.exists() and b.exists():
            pix_a, pix_b = pymupdf.open(a)[0].get_pixmap(), pymupdf.open(b)[0].get_pixmap()
            results.append({'design': design, 'mobile_matches_desktop': pix_a.samples == pix_b.samples})
    (ROOT / 'inspection.json').write_text(json.dumps(results, indent=2))
