# Busca no Wikimedia Commons fotos com licença livre de cada postura de yoga e monta uma folha de contato por postura,
# para a escolha das imagens da área de yoga do app. Roda no GitHub Actions (ramo yoga-imagens).
import json, os, time, io, urllib.request, urllib.parse
from PIL import Image, ImageDraw, ImageFont

UA = {'User-Agent': 'NexosYoga/1.0 (contato@nexosperformanceesaude.com.br)'}
POSES = {
    'montanha': ['Tadasana', 'Tadasana yoga'],
    'cadeira': ['Utkatasana', 'chair pose yoga'],
    'arvore': ['Vriksasana', 'Vrksasana', 'tree pose yoga'],
    'triangulo': ['Trikonasana', 'triangle pose yoga'],
    'guerreiro1': ['Virabhadrasana I', 'Warrior I yoga'],
    'guerreiro2': ['Virabhadrasana II', 'Warrior II yoga'],
    'avanco': ['Anjaneyasana', 'low lunge yoga', 'crescent lunge yoga'],
    'cachorro': ['Adho Mukha Svanasana', 'downward dog yoga'],
    'cachorrocima': ['Urdhva Mukha Svanasana', 'upward dog yoga'],
    'cobra': ['Bhujangasana', 'cobra pose yoga'],
    'gato': ['Marjaryasana', 'Bitilasana', 'cat pose yoga', 'cow pose yoga'],
    'crianca': ['Balasana', 'child pose yoga'],
    'pombo': ['Kapotasana pigeon', 'Eka Pada Rajakapotasana', 'pigeon pose yoga'],
    'borboleta': ['Baddha Konasana', 'bound angle pose', 'butterfly pose yoga'],
    'pinca': ['Paschimottanasana', 'seated forward bend yoga'],
    'ponte': ['Setu Bandhasana', 'bridge pose yoga'],
    'torcao': ['Supta Matsyendrasana', 'supine twist yoga', 'Jathara Parivartanasana'],
    'bebe': ['Ananda Balasana', 'happy baby pose'],
    'savasana': ['Savasana', 'Shavasana', 'corpse pose yoga'],
}
SO = [x for x in os.environ.get('SO', '').split(',') if x]
EXTRA = {'cachorro': ['downward dog', 'Adho Mukha Svanasana pose', 'downward facing dog yoga pose']}
if SO:
    POSES = {k: EXTRA.get(k, POSES.get(k, [])) for k in SO}
OK = ('CC0', 'Public domain', 'CC BY', 'CC BY-SA')
os.makedirs('scripts/yoga/saida', exist_ok=True)

def get(url):
    for t in range(5):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
        except Exception as e:
            print('tentando de novo', url[:90], e)
            time.sleep(4 * (t + 1))
    return None

todos = {}
for pose, termos in POSES.items():
    vistos, cands = set(), []
    for termo in termos:
        q = urllib.parse.urlencode({'action': 'query', 'format': 'json', 'generator': 'search', 'gsrsearch': termo,
            'gsrnamespace': 6, 'gsrlimit': 30, 'prop': 'imageinfo', 'iiprop': 'url|size|mime|extmetadata',
            'iiextmetadatafilter': 'LicenseShortName|Artist|ImageDescription', 'iiurlwidth': 480})
        raw = get('https://commons.wikimedia.org/w/api.php?' + q)
        time.sleep(1.5)
        if not raw:
            continue
        for p in (json.loads(raw).get('query', {}).get('pages', {}) or {}).values():
            ii = (p.get('imageinfo') or [{}])[0]
            lic = ((ii.get('extmetadata') or {}).get('LicenseShortName') or {}).get('value', '')
            if p['title'] in vistos or ii.get('mime') not in ('image/jpeg', 'image/png') or ii.get('width', 0) < 450:
                continue
            if not lic.startswith(OK) or 'NC' in lic or 'ND' in lic:
                continue
            vistos.add(p['title'])
            art = ((ii.get('extmetadata') or {}).get('Artist') or {}).get('value', '')
            cands.append({'titulo': p['title'], 'thumb': ii.get('thumburl'), 'url': ii.get('url'), 'lic': lic,
                          'autor': art, 'w': ii.get('width'), 'h': ii.get('height'), 'pagina': ii.get('descriptionurl')})
    cands = cands[:24]
    todos[pose] = cands
    # folha de contato 6 x 4, com o número de cada candidata
    W, H = 240, 200
    folha = Image.new('RGB', (W * 6, (H + 26) * 4), 'white')
    d = ImageDraw.Draw(folha)
    for i, c in enumerate(cands):
        b = get(c['thumb']) if c['thumb'] else None
        time.sleep(0.4)
        x, y = (i % 6) * W, (i // 6) * (H + 26)
        if b:
            try:
                im = Image.open(io.BytesIO(b)).convert('RGB')
                im.thumbnail((W - 6, H - 6))
                folha.paste(im, (x + (W - im.width) // 2, y + (H - im.height) // 2))
            except Exception as e:
                print('imagem ruim', c['titulo'], e)
        d.rectangle([x, y + H, x + W, y + H + 26], fill='#0b1834')
        d.text((x + 6, y + H + 6), f"{i}  {c['lic']}  {c['w']}x{c['h']}", fill='white')
    folha.save(f'scripts/yoga/saida/folha-{pose}' + ('-extra' if SO else '') + '.jpg', quality=80)
    print(pose, len(cands))
json.dump(todos, open('scripts/yoga/saida/candidatos' + ('-extra' if SO else '') + '.json', 'w'), ensure_ascii=False, indent=1)
