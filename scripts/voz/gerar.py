"""Gera app/vozes/guia-vN.bin: os trechos de fala da corrida guiada (voz pf_dora do Kokoro 82M, licença Apache 2.0).
Formato: 4 bytes (tamanho do índice, little-endian) + índice JSON {trecho: [posição, tamanho]} + mp3 de cada trecho.
Uso: python3 gerar.py <pasta com kokoro-v1.0.onnx e voices-v1.0.bin> <arquivo de saída>
Modelo: https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
Ao mudar qualquer trecho, suba o número do arquivo aqui e em VOZ_GUIA_ARQ (31zz18-voz-guia.js)."""
import io, json, struct, subprocess, sys, os
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
from num2words import num2words
n = lambda x: num2words(x, lang='pt_BR')
V = {}
for i in range(0, 101): V[str(i)] = n(i)
for i in range(1, 60): V[f'e {i:02d}'] = 'e ' + ('zero ' if i < 10 else '') + n(i)
for i in range(1, 31): V[f'{i} minuto' + 's' * (i > 1)] = n(i) + ' minuto' + 's' * (i > 1)
for i in range(1, 22): V[f'{i} quilômetro' + 's' * (i > 1)] = n(i) + ' quilômetro' + 's' * (i > 1)
for i in range(50, 1000, 50): V[f'{i} metros'] = n(i) + ' metros'
for i in range(1, 10): V[f'{i}00 e'] = ('cento' if i == 1 else n(i * 100)) + ' e'; V[f'{i}00'] = n(i * 100)
for i in range(1, 21): V[f'tiro {i}'] = 'tiro ' + n(i)
for i in range(1, 31): V[f'de {i}'] = 'de ' + n(i)
for i in (10, 15, 20, 30, 40, 45): V[f'{i} segundos'] = n(i) + ' segundos'
for t in ['tiro', 'corrida', 'aquecimento', 'recuperação', 'caminhada', 'descanso parado', 'livre', 'estação', 'desaquecimento',
          'final', 'volta', 'leve', 'moderado', 'limiar', 'forte', 'máximo', 'pace', 'pace de', 'pace aproximado',
          'velocidade de', 'a', 'e', 'e meio', 'de', 'vírgula', 'minuto', 'minutos', 'segundo', 'segundos', 'metros', 'quilômetro', 'quilômetros',
          'no ritmo', 'agora sim, no ritmo', 'rápido demais, segure um pouco', 'abaixo do alvo, acelere um pouco',
          'acima do alvo, confira a velocidade da esteira', 'abaixo do alvo, confira a velocidade da esteira',
          'voz ligada', 'corrida iniciada', 'pausado', 'pausa automática', 'retomando', 'continuando',
          'treino completo', 'muito bem', 'toque em terminar para salvar']: V[t] = t
V['km'] = 'quilômetro'
for i in range(2, 26): V[f'a {i}'] = 'a ' + n(i)
for i in range(1, 13):
    for t in ('caminhada', 'recuperação'): V[f'{t} {i}'] = t + ' ' + n(i)
V['pace'] = 'peice'; V['pace de'] = 'peice de'; V['pace aproximado'] = 'peice aproximado'
for i in range(2, 16): V[f'pace de {i}'] = 'peice de ' + n(i); V[f'pace {i}'] = 'peice ' + n(i)
if __name__ == '__main__':
    k = Kokoro(os.path.join(sys.argv[1], 'kokoro-v1.0.onnx'), os.path.join(sys.argv[1], 'voices-v1.0.bin'))
    idx, dados = {}, b''
    for chave, fala in V.items():
        a, sr = k.create(fala[0].upper() + fala[1:] + '.', voice='pf_dora', speed=1.25, lang='pt-br')
        lim = np.abs(a).max() * 0.02
        ii = np.where(np.abs(a) > lim)[0]
        a = a[max(0, ii[0] - int(sr * .015)):ii[-1] + int(sr * .05)]
        env = np.abs(a); rms = np.sqrt(np.mean(a[env > env.max() * .1] ** 2))
        a = np.tanh(a * (0.26 / rms)) * 0.97  # fala no mesmo volume em todos os trechos, sem estourar
        f = int(sr * .01); a[:f] *= np.linspace(0, 1, f); a[-f:] *= np.linspace(1, 0, f)
        b = io.BytesIO(); sf.write(b, a, sr, format='WAV', subtype='PCM_16')
        mp3 = subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-ac', '1', '-b:a', '40k', '-f', 'mp3', '-id3v2_version', '0', '-'],
                             input=b.getvalue(), capture_output=True, check=True).stdout
        idx[' '.join(chave.replace(',', ' ').split())] = [len(dados), len(mp3)]; dados += mp3
    j = json.dumps(idx, ensure_ascii=False, separators=(',', ':')).encode()
    open(sys.argv[2], 'wb').write(struct.pack('<I', len(j)) + j + dados)
    print(len(idx), 'trechos', len(dados) // 1024, 'KB')
