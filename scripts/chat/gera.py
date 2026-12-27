"""Gera app/js/31zz25-chat-base.js a partir de base.py (respostas escritas) e ajuda.json (tutoriais da central de ajuda).
Uso: python3 scripts/chat/gera.py   (depois: prettier no arquivo gerado)"""
import json, re, runpy, os
AQUI = os.path.dirname(os.path.abspath(__file__))
B = runpy.run_path(os.path.join(AQUI, 'base.py'))['B']
aj = json.load(open(os.path.join(AQUI, 'ajuda.json'), encoding='utf-8'))
ROTA = {'a-treino-dia':'#/','a-planilha':'#/planilha','a-forca':'#/planilha','a-relogio':'#/conexoes','a-gps':'#/gps','a-registrar':'#/planilha','a-falta':'#/planilha','a-corrida-detalhe':'#/historico','a-replay':'#/historico','a-compartilhar':'#/historico','a-estatisticas':'#/historico','a-hyrox':'#/hyrox','a-prova':'#/eventos','a-agua':'#/agua','a-suor':'#/suor','a-checkin':'#/prontidao','a-dados-relogio':'#/relogio','a-ciclo':'#/ciclo','a-ciclo-treino':'#/ciclo','a-saude-mulher':'#/mulher','a-fase-vida':'#/mulher','a-metronomo':'#/metronomo','a-passada':'#/passada','a-tenis':'#/tenis','a-corrida-segura':'#/seguranca','a-saude':'#/saude','a-agenda':'#/agenda','a-videochamada':'#/agenda','a-movimento':'#/movimento','a-salto':'#/salto','a-scan':'#/scan','a-mural':'#/nexos','a-resumo':'#/historico/relatorio','a-relatorio-mensal':'#/relatorio-mensal','a-avaliacoes':'#/historico/avaliacoes','a-fotos':'#/historico/fotos','a-meta':'#/meta','a-dicas':'#/dicas','a-pagamento':'#/pagamentos','a-adesao':'#/pagamentos','a-perfil':'#/perfil','a-sair':'#/perfil','a-temas':'#/perfil','a-tema-2027':'#/perfil','a-chat':'#/chat','a-caderno':'#/caderno','a-capa':'#/perfil','a-faceid':'#/perfil','a-notificacoes':'#/perfil','a-limpar-notificacoes':'#/notificacoes','a-tv':'#/tv','a-meditacao':'#/meditacao','a-loja':'#/loja','a-retro':'#/retro','a-yoga':'#/yoga','a-mobilidade':'#/mobilidade','a-conversa':'#/conversa','a-corrida-nao-chegou':'#/conexoes','a-telas':'#/mais','a-tempo':'#/','a-vespera':'#/','a-recado':'#/','a-conversa-treino':'#/planilha','a-audio-treino':'#/planilha','a-corpo3d':'#/corpo3d','a-camera':'#/camera'}
def corta(t, n=300):
    t = re.sub(r'\s+', ' ', t).strip()
    return t if len(t) <= n else t[:n].rsplit(' ', 1)[0] + '…'
for o in aj:
    r = (o['s'] + ' ' if o['s'] else '') + ' '.join(corta(p, 170) for p in o['p'][:2])
    e = {'c': 'app', 'q': [o['t']], 'k': o['s'], 'x': ' '.join(o['p'] + o['d'])[:700], 'r': corta(r, 360), 'f': '', 'aj': o['id']}
    if o['id'] in ROTA: e['h'] = ROTA[o['id']]
    B.append(e)
js = ('/* Nexos App · Chat da Nexos: base de respostas. ARQUIVO GERADO por scripts/chat/gera.py a partir de\n'
      '   scripts/chat/base.py (respostas escritas) e scripts/chat/ajuda.json (tutoriais). Não edite à mão. */\n'
      'const CN_BASE = ' + json.dumps(B, ensure_ascii=False) + ';\n')
open(os.path.join(AQUI, '../../app/js/31zz25-chat-base.js'), 'w', encoding='utf-8').write(js)
print(len(B), 'respostas', len(js) // 1024, 'KB')
