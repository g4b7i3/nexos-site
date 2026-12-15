# Lista todas as fotos de uma série do Commons (pelo nome no título) e monta folhas de contato com o título de cada uma.
import json, io, time, urllib.request, urllib.parse
from PIL import Image, ImageDraw

UA = {'User-Agent': 'NexosYoga/1.0 (contato@nexosperformanceesaude.com.br)'}
SERIES = {'mazover': 'Julija Zora Mazover', 'ninamel': 'Nina-Mel'}

def get(url):
    for t in range(8):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
            if b'too-busy' in r[:300] or b'ratelimited' in r[:300]:
                raise Exception('ocupado')
            return r
        except Exception as e:
            print('tentando de novo', e)
            time.sleep(10 * (t + 1))
    return None

saida = {}
for k, nome in SERIES.items():
    fotos, cont = [], {}
    while True:
        q = {'action': 'query', 'format': 'json', 'generator': 'search', 'gsrsearch': f'intitle:"{nome}"', 'gsrnamespace': 6,
             'gsrlimit': 50, 'prop': 'imageinfo', 'iiprop': 'url|size|extmetadata', 'iiurlwidth': 360,
             'iiextmetadatafilter': 'LicenseShortName|Artist'}
        q.update(cont)
        raw = get('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(q))
        time.sleep(2)
        if not raw:
            break
        j = json.loads(raw)
        for p in (j.get('query', {}).get('pages', {}) or {}).values():
            ii = (p.get('imageinfo') or [{}])[0]
            em = ii.get('extmetadata') or {}
            fotos.append({'titulo': p['title'], 'thumb': ii.get('thumburl'), 'url': ii.get('url'), 'w': ii.get('width'),
                          'h': ii.get('height'), 'lic': (em.get('LicenseShortName') or {}).get('value', ''),
                          'autor': (em.get('Artist') or {}).get('value', ''), 'pagina': ii.get('descriptionurl')})
        if 'continue' not in j:
            break
        cont = {x: j['continue'][x] for x in j['continue'] if x != 'continue'}
    fotos.sort(key=lambda x: x['titulo'])
    saida[k] = fotos
    print(k, len(fotos))
    W, H, C = 220, 180, 6
    for pg in range(0, len(fotos), 36):
        parte = fotos[pg:pg + 36]
        linhas = (len(parte) + C - 1) // C
        folha = Image.new('RGB', (W * C, (H + 30) * linhas), 'white')
        d = ImageDraw.Draw(folha)
        for i, c in enumerate(parte):
            x, y = (i % C) * W, (i // C) * (H + 30)
            b = get(c['thumb']) if c['thumb'] else None
            time.sleep(0.3)
            if b:
                try:
                    im = Image.open(io.BytesIO(b)).convert('RGB'); im.thumbnail((W - 6, H - 6))
                    folha.paste(im, (x + (W - im.width) // 2, y + (H - im.height) // 2))
                except Exception as e:
                    print('ruim', e)
            t = c['titulo'].replace('File:', '').replace(', ' + nome, '').replace(nome, '')[:34]
            d.rectangle([x, y + H, x + W, y + H + 30], fill='#0b1834')
            d.text((x + 4, y + H + 2), f"{pg + i} {t}", fill='white')
            d.text((x + 4, y + H + 15), c['lic'], fill='#9fd8ff')
        folha.save(f'scripts/yoga/saida/serie-{k}-{pg // 36}.jpg', quality=82)
json.dump(saida, open('scripts/yoga/saida/series.json', 'w'), ensure_ascii=False, indent=1)
