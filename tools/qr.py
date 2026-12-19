"""Recreate the shop QR and check it before writing either source file."""
import io
import json
from pathlib import Path

import cv2
import numpy as np
import qrcode

ROOT = Path(__file__).resolve().parents[1]
shop = json.loads((ROOT/'project-config.json').read_text(encoding='utf-8'))['shop']
qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=12, border=4)
qr.add_data(shop)
qr.make(fit=True)
image = qr.make_image(back_color='#ffffff', fill_color='#070e1e').convert('RGB')
buf = io.BytesIO()
image.save(buf, format='PNG', optimize=True)
payload = buf.getvalue()
text, _, _ = cv2.QRCodeDetector().detectAndDecode(cv2.imdecode(np.frombuffer(payload,dtype=np.uint8), cv2.IMREAD_COLOR))
if text != shop:
    raise RuntimeError('QR validation failed')
(ROOT/'src/shop.png').write_bytes(payload)
(ROOT/'src/qr-target.txt').write_text(text+'\n',encoding='utf-8')
print('QR OK:',text,image.size)
