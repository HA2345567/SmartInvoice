from pathlib import Path
import json,pymupdf as fitz
from PIL import Image
p=Path('public/landing/invoice-samples');manifest={}
for name in ['floral','midnight','meadow','classic','editorial']:
 d=fitz.open(p/f'{name}.pdf')
 text=''.join(page.get_text() for page in d)
 assert '550.00' in text and '500.00' in text and '50.00' in text,name
 pix=d[0].get_pixmap(matrix=fitz.Matrix(1.5,1.5),alpha=False)
 Image.frombytes('RGB',[pix.width,pix.height],pix.samples).save(p/f'{name}.webp','WEBP',quality=90)
 manifest[name]={'pdf':f'/landing/invoice-samples/{name}.pdf','image':f'/landing/invoice-samples/{name}.webp','pages':len(d),'subtotal':500,'tax':50,'total':550,'currency':'USD'}
(p/'manifest.json').write_text(json.dumps(manifest,indent=2));print(json.dumps(manifest))
