# Trata as fotos escolhidas (scripts/yoga/escolhidas.json): tira o fundo, pinta a pessoa nas cores da Nexos
# (duotom marinho -> ciano), recorta, deixa todas viradas para o mesmo lado e grava em PNG transparente,
# mais o arquivo de créditos que a licença pede. Roda no GitHub Actions (ramo yoga-imagens).
import json, io, os, time, urllib.request
import numpy as np
from PIL import Image, ImageFilter
from rembg import remove, new_session

UA = {'User-Agent': 'NexosYoga/1.0 (contato@nexosperformanceesaude.com.br)'}
ESC = json.load(open('scripts/yoga/escolhidas.json'))
os.makedirs('scripts/yoga/saida/final', exist_ok=True)
sess = new_session('u2net_human_seg')

def get(url):
    for t in range(5):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90).read()
        except Exception as e:
            print('tentando de novo', e)
            time.sleep(5 * (t + 1))
    raise SystemExit('não baixou ' + url)

ESCURO = np.array([10, 26, 66], float)   # marinho da Nexos
CLARO = np.array([120, 226, 255], float)  # ciano claro da Nexos
creditos = {}
for pose, e in ESC.items():
    im = Image.open(io.BytesIO(get(e['url']))).convert('RGB')
    if max(im.size) > 1600:
        im.thumbnail((1600, 1600))
    if e.get('corte'):
        x0, y0, x1, y1 = e['corte']  # frações da imagem
        W, H = im.size
        im = im.crop((int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H)))
    rgba = remove(im, session=sess, post_process_mask=True)
    a = np.array(rgba).astype(float)
    alfa = a[..., 3]
    lum = (0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]) / 255
    # contraste suave para o duotom não ficar lavado
    lo, hi = np.percentile(lum[alfa > 128], [3, 97]) if (alfa > 128).any() else (0, 1)
    t = np.clip((lum - lo) / max(hi - lo, 1e-3), 0, 1) ** 0.9
    cor = ESCURO[None, None] * (1 - t[..., None]) + CLARO[None, None] * t[..., None]
    out = np.dstack([cor, alfa]).astype(np.uint8)
    o = Image.fromarray(out, 'RGBA')
    bb = o.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
    if bb:
        o = o.crop(bb)
    if e.get('espelhar'):
        o = o.transpose(Image.FLIP_LEFT_RIGHT)
    o.thumbnail((720, 720), Image.LANCZOS)
    o.save(f'scripts/yoga/saida/final/{pose}.png', optimize=True)
    # prévia num cartão claro, para conferir
    fundo = Image.new('RGBA', (o.width + 60, o.height + 60), (243, 246, 251, 255))
    fundo.alpha_composite(o, (30, 30))
    fundo.convert('RGB').save(f'scripts/yoga/saida/final/{pose}-previa.jpg', quality=85)
    creditos[pose] = {'arquivo': e['titulo'], 'autor': e.get('autor', ''), 'licenca': e.get('lic', ''),
                      'pagina': e.get('pagina', '')}
    print(pose, o.size)
    time.sleep(1)
json.dump(creditos, open('scripts/yoga/saida/final/creditos.json', 'w'), ensure_ascii=False, indent=1)
