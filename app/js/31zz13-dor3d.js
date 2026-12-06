/* Nexos App · Dor em 3D: quando o aluno marca dor num treino, o boneco 3D (o mesmo da avaliação física, feminino ou
   masculino) mostra em azul o local que ele escreveu, para o treinador e para o aluno.
   O local vem em texto livre ("Panturilha esquerda", "Duas panturrilhas", "Panturrilha esquerda e ombro direito"):
   dorRegioes lê o texto e devolve as regiões com o lado. O botão "Ver no Corpo 3D" abre a anatomia da região.
   Os arquivos de app/js dividem o mesmo escopo. */
'use strict';

/* dor3d:puro:inicio */
// região: palavras que a identificam, nome, altura no corpo (fração da altura), parte da malha, face e raio do brilho.
// face: f = frente, t = trás, l = lado de fora, c = centro da parte. Ordem importa: o mais específico primeiro.
const DOR3D_REG = [
  ['aquiles', /aquil/, 'Tendão de Aquiles', 0.075, 'perna', 't', 0.05],
  ['calcanhar', /calcanh/, 'Calcanhar', 0.03, 'perna', 't', 0.055],
  ['pe', /\bpes?\b|sola|planta do pe|fascit|dedos? do pe|peito do pe/, 'Pé', 0.035, 'perna', 'c', 0.08],
  ['tornozelo', /tornozel/, 'Tornozelo', 0.055, 'perna', 'c', 0.06],
  ['canela', /canel|tibia/, 'Canela', 0.19, 'perna', 'f', 0.065],
  ['panturrilha', /pantu?r?r?ilh|batata da perna|gastrocn|soleo/, 'Panturrilha', 0.235, 'perna', 't', 0.075],
  ['joelho', /joelh|patela|menisco/, 'Joelho', 0.285, 'perna', 'f', 0.065],
  [
    'coxa_t',
    /posterior( d[ae] coxa| das coxas)?|isquio\w*( da coxa)?|(parte de )?(a?tras) da coxa/,
    'Posterior da coxa',
    0.4,
    'perna',
    't',
    0.09,
  ],
  ['coxa_f', /coxa|quadricep/, 'Coxa', 0.4, 'perna', 'f', 0.09],
  ['gluteo', /glute|nadega|bumbum/, 'Glúteo', 0.505, 'perna', 't', 0.085],
  ['quadril', /quadril|virilha|adutor|psoas|bacia/, 'Quadril', 0.5, 'perna', 'l', 0.075],
  ['lombar', /lomb|coluna|parte de baixo das costas/, 'Lombar', 0.64, 'tronco', 't', 0.09],
  ['costas', /costas|dorsal|escapula|omoplata|trapezio/, 'Costas', 0.71, 'tronco', 't', 0.1],
  ['pescoco', /pescoc|cervical|nuca/, 'Pescoço', 0.865, 'tronco', 'c', 0.065],
  ['ombro', /ombro|deltoide/, 'Ombro', 0.81, 'ombro', 'l', 0.075],
  ['antebraco', /antebrac|cotovel/, 'Antebraço', 0.57, 'braco', 'f', 0.06],
  ['triceps', /tricep/, 'Tríceps', 0.69, 'braco', 't', 0.06],
  ['braco', /brac|bicep/, 'Braço', 0.69, 'braco', 'f', 0.06],
  ['mao', /\bmaos?\b|punho|pulso|dedos? da mao/, 'Mão e punho', 0.47, 'braco', 'c', 0.055],
  ['peito', /peito|peitoral|torax/, 'Peito', 0.73, 'tronco', 'f', 0.1],
  ['abdomen', /abdom|barriga/, 'Abdômen', 0.59, 'tronco', 'f', 0.1],
];
// regiões do meio do corpo: sem lado (a menos que o aluno diga)
const DOR3D_MEIO = ['lombar', 'costas', 'pescoco', 'peito', 'abdomen'];
const dor3dNorm = (t) =>
  String(t || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
/** texto livre do local da dor → [{k, nome, lado: 'd' | 'e' | null, semLado, rotulo}] (lado null = meio do corpo) */
function dorRegioes(texto) {
  const t = dor3dNorm(texto);
  if (!t.trim()) return [];
  // cada trecho separado por "e", vírgula, ponto e vírgula, barra ou "+" pode ter a própria região e o próprio lado
  const trechos = t.split(/\s+e\s+|,|;|\/|\+|\s+mais\s+/).filter((x) => x.trim());
  const out = [];
  const lados = (x) =>
    /\b(duas|dois|ambos|ambas|as 2|os 2|bilateral)\b/.test(x)
      ? ['d', 'e']
      : /esquerd|\besq\b/.test(x)
        ? /direit|\bdir\b/.test(x)
          ? ['d', 'e']
          : ['e']
        : /direit|\bdir\b/.test(x)
          ? ['d']
          : null;
  trechos.forEach((tr, i) => {
    let resto = tr;
    const achadas = [];
    DOR3D_REG.forEach(([k, re]) => {
      const m = resto.match(re);
      if (!m) return;
      achadas.push(k);
      resto = resto.replace(re, ' '); // "antebraço" não vira também "braço"; "posterior da coxa" não vira "coxa"
    });
    if (!achadas.length) return;
    // sem lado neste trecho: usa o do seguinte quando ele só completa este ("joelho e esquerdo") ou vem no plural
    let ld = lados(tr);
    // ("joelho e tornozelo esquerdos": o plural diz que o lado vale para os dois; "panturrilha e ombro direito" não)
    const prox = trechos[i + 1];
    if (!ld && prox && (!DOR3D_REG.some(([, re]) => re.test(prox)) || /(esquerd|direit)[oa]s\b/.test(prox)))
      ld = lados(prox);
    achadas.forEach((k) => {
      const r = DOR3D_REG.find((x) => x[0] === k);
      const meio = DOR3D_MEIO.includes(k);
      const ls = meio ? (ld && ld.length === 1 ? ld : [null]) : ld || ['d', 'e'];
      ls.forEach((lado) => {
        if (out.some((o) => o.k === k && o.lado === lado)) return;
        const semLado = !meio && !ld;
        const nomeLado = lado === 'd' ? ' direito' : lado === 'e' ? ' esquerdo' : '';
        const fem = ['panturrilha', 'canela', 'coxa_t', 'coxa_f', 'lombar', 'costas', 'mao'].includes(k);
        out.push({
          k,
          nome: r[2],
          lado,
          semLado,
          rotulo:
            r[2] +
            (semLado
              ? ''
              : fem && nomeLado
                ? nomeLado.replace('direito', 'direita').replace('esquerdo', 'esquerda')
                : nomeLado),
        });
      });
    });
  });
  return out;
}
/* dor3d:puro:fim */

let dor3dSeq = 0;
/** cartão "Relatou dor" com o boneco 3D; quem = 'aluno' (o próprio aluno vê) ou 'equipe' */
function dor3dCardHTML(texto, sexo, quem) {
  const regs = dorRegioes(texto);
  const tit = `<span class="eyebrow" style="color:var(--warn)">Relatou dor${texto ? ': ' + esc(texto) : ''}</span>`;
  if (!regs.length || typeof av3dMalha !== 'function')
    return `<div class="card" style="margin-top:12px;border-color:rgba(214,120,0,.35)">${tit}</div>`;
  const id = 'dor3d-' + ++dor3dSeq;
  const nomes = [...new Set(regs.map((r) => r.rotulo))];
  const semLado = regs.some((r) => r.semLado);
  const link =
    typeof c3dRotaDor === 'function' ? regs.map((r) => c3dRotaDor(r.k + '_' + (r.lado || 'd'))).find(Boolean) : null;
  setTimeout(() => dor3dMontar(id, regs, sexo), 0);
  return `<div class="card dor3d-card" style="margin-top:12px">${tit}
    <div class="dor3d" id="${id}"><div class="dor3d-palco"><div class="dor3d-rot" aria-hidden="true"></div></div></div>
    <p class="small" style="margin-top:8px"><span class="dor3d-pt"></span>${quem === 'aluno' ? 'Em azul, onde você marcou a dor' : 'Em azul, onde o aluno marcou a dor'}: <b>${esc(nomes.join(', '))}</b>.${semLado ? ' O lado não foi informado, por isso aparecem os dois.' : ''}</p>
    ${quem === 'aluno' ? '<p class="tiny dim" style="margin-top:4px">Se a dor continuar nos próximos treinos, avise o seu treinador.</p>' : ''}
    ${link ? `<a class="btn ghost sm c3d-bt" href="${link}" style="margin-top:10px">${typeof C3D_IC === 'string' ? C3D_IC : ''}Ver no Corpo 3D</a>` : ''}
  </div>`;
}

// ponto do brilho de cada região na malha do boneco
function dor3dPonto(m, r) {
  const def = DOR3D_REG.find((x) => x[0] === r.k);
  const [, , , fy, parte, face, raio] = def;
  const y = fy * AV3D_ALT;
  const D = r.lado !== 'e'; // lado direito do aluno fica no x negativo da malha
  const reg = parte === 'perna' ? (D ? 'pernaD' : 'pernaE') : parte === 'braco' ? (D ? 'bracoD' : 'bracoE') : parte; // tronco e ombro
  let s = av3dFatia(m, y, reg);
  if (!s && parte === 'braco') s = av3dFatia(m, y + 0.03, reg);
  if (!s) return null;
  let x = s.x,
    z = s.z;
  if (parte === 'tronco' && r.lado) x += (r.lado === 'd' ? -1 : 1) * s.rx * 0.45;
  if (parte === 'ombro') x = s.x + (D ? -1 : 1) * s.rx * 0.85;
  if (face === 'f') z = s.z + s.rz * 0.8;
  else if (face === 't') z = s.z - s.rz * 0.8;
  else if (face === 'l' && parte !== 'ombro') x = s.x + (D ? -1 : 1) * s.rx * 0.8;
  // de onde a câmera vê melhor esse ponto (giro do corpo)
  const ang = face === 't' ? Math.PI : face === 'l' || parte === 'ombro' ? (D ? Math.PI / 2 : -Math.PI / 2) : 0;
  return { x, y, z, raio, ang, r };
}

async function dor3dMontar(id, regs, sexo, tentativa = 0) {
  const box = document.getElementById(id);
  if (!box) {
    if (tentativa < 40) setTimeout(() => dor3dMontar(id, regs, sexo, tentativa + 1), 50);
    return;
  }
  // só liga o 3D quando o cartão aparece na tela (economiza bateria)
  if (!box.dataset.visto && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) {
        io.disconnect();
        box.dataset.visto = '1';
        dor3dMontar(id, regs, sexo);
      }
    });
    io.observe(box);
    return;
  }
  const palco = box.querySelector('.dor3d-palco'),
    rots = box.querySelector('.dor3d-rot');
  let lib, m;
  try {
    [lib, m] = await Promise.all([c3dLib(), av3dMalha(sexo)]);
  } catch (e) {
    console.error(e);
    box.remove();
    return;
  }
  if (!box.isConnected) return;
  const pts = regs.map((r) => dor3dPonto(m, r)).filter(Boolean);
  if (!pts.length) return box.remove();
  const { THREE } = lib;
  const W = () => palco.clientWidth,
    H = () => palco.clientHeight;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    box.remove();
    return;
  }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(W(), H());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  palco.prepend(renderer.domElement);
  const AZUL = new THREE.Color('#2f7bff'),
    AZUL_CLARO = new THREE.Color('#7fd0ff');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, W() / H(), 0.1, 30);
  camera.position.set(0, 1.2, 4.9);
  camera.lookAt(0, 0.85, 0);
  scene.add(new THREE.HemisphereLight(0xc9dcff, 0x0a1430, 0.75));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(2, 3, 3);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x6fa8ff, 1.6);
  rim.position.set(-3, 2, -3);
  scene.add(rim);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3));
  g.setIndex(new THREE.BufferAttribute(m.idx, 1));
  g.computeVertexNormals();
  // quanto cada vértice está perto de um ponto de dor (0 a 1): pinta a pele de azul e acende uma camada que pulsa
  const N = pts.length,
    nv = m.nv,
    P = m.pos;
  const cor = new Float32Array(nv * 3),
    brilho = new Float32Array(nv * 3);
  const PELE = [0.86, 0.89, 0.95],
    AZ = [0.04, 0.24, 0.92];
  for (let v = 0; v < nv; v++) {
    let gv = 0;
    for (let k = 0; k < N; k++) {
      const p = pts[k],
        d = Math.hypot(P[v * 3] - p.x, P[v * 3 + 1] - p.y, P[v * 3 + 2] - p.z),
        a = p.raio * 0.7,
        b = p.raio * 1.6;
      const t = Math.min(1, Math.max(0, (d - a) / (b - a)));
      gv = Math.max(gv, 1 - t * t * (3 - 2 * t));
    }
    const mx = Math.min(1, gv * 1.3);
    for (let c = 0; c < 3; c++) {
      cor[v * 3 + c] = PELE[c] + (AZ[c] - PELE[c]) * mx;
      brilho[v * 3 + c] = [0.1, 0.45, 1][c] * gv;
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(cor, 3));
  const pele = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.45,
    metalness: 0.04,
    clearcoat: 0.3,
    clearcoatRoughness: 0.45,
    sheen: 0.35,
    sheenColor: new THREE.Color('#bcd6ff'),
  });
  const gb = new THREE.BufferGeometry();
  gb.setAttribute('position', g.getAttribute('position'));
  gb.setIndex(g.getIndex());
  gb.setAttribute('color', new THREE.BufferAttribute(brilho, 3));
  const luz = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  // contorno aceso (fresnel), discreto
  const borda = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { cor: { value: AZUL_CLARO } },
    vertexShader:
      'varying vec3 vN;varying vec3 vV;void main(){vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:
      'uniform vec3 cor;varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.-abs(dot(normalize(vN),vV)),3.);gl_FragColor=vec4(cor*f*.7,1.);}',
  });
  const corpo = new THREE.Group();
  const mb = new THREE.Mesh(g, borda);
  mb.renderOrder = 2;
  const ml = new THREE.Mesh(gb, luz);
  ml.renderOrder = 1;
  corpo.add(new THREE.Mesh(g, pele), ml, mb);
  scene.add(corpo);
  // ondas azuis saindo de cada ponto (anéis que crescem e somem), sempre virados para a câmera
  const ondas = pts.map((p) => {
    const grp = new THREE.Group();
    grp.position.set(p.x, p.y, p.z);
    const aneis = [0, 1].map(() => {
      const a = new THREE.Mesh(
        new THREE.RingGeometry(0.86, 1, 64),
        new THREE.MeshBasicMaterial({
          color: AZUL_CLARO,
          transparent: true,
          depthWrite: false,
          depthTest: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        }),
      );
      grp.add(a);
      return a;
    });
    corpo.add(grp);
    const el = document.createElement('div');
    el.className = 'dor3d-tag';
    el.textContent = p.r.rotulo;
    rots.appendChild(el);
    return { grp, aneis, p, el };
  });
  // base de luz
  const aro = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.004, 8, 160),
    new THREE.MeshBasicMaterial({ color: AZUL }),
  );
  aro.rotation.x = Math.PI / 2;
  scene.add(aro);
  const base = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 96),
    new THREE.MeshBasicMaterial({ color: 0x123a8a, transparent: true, opacity: 0.45 }),
  );
  base.rotation.x = -Math.PI / 2;
  base.position.y = -0.002;
  scene.add(base);
  // giro: se todos os pontos pedem o mesmo lado, o corpo para virado para eles e balança de leve; senão, gira devagar
  const angs = [...new Set(pts.map((p) => +p.ang.toFixed(2)))];
  const fixo = angs.length === 1 ? angs[0] : null;
  const calmo = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let arrasto = 0,
    px = null,
    parado = 0;
  palco.addEventListener('pointerdown', (e) => {
    px = e.clientX;
    palco.setPointerCapture(e.pointerId);
  });
  palco.addEventListener('pointermove', (e) => {
    if (px == null) return;
    arrasto += (e.clientX - px) * 0.012;
    px = e.clientX;
    parado = 0;
  });
  const solta = () => (px = null);
  palco.addEventListener('pointerup', solta);
  palco.addEventListener('pointercancel', solta);
  const v3 = new THREE.Vector3(),
    cam = new THREE.Vector3();
  const t0 = performance.now();
  let ultimo = t0,
    fim = false;
  const quadro = (agora) => {
    if (fim) return;
    if (!box.isConnected) {
      fim = true;
      renderer.dispose();
      renderer.forceContextLoss();
      g.dispose();
      gb.dispose();
      return;
    }
    const s = (agora - t0) / 1000,
      dt = Math.min(0.05, (agora - ultimo) / 1000);
    ultimo = agora;
    if (px == null) {
      parado += dt;
      // depois de soltar, volta devagar para o ponto de dor
      if (fixo != null && parado > 2.5) arrasto *= 1 - Math.min(1, dt * 1.5);
    }
    const giro = fixo != null ? fixo + (calmo ? 0 : Math.sin(s * 0.6) * 0.38) : calmo ? 0 : s * 0.45;
    corpo.rotation.y = giro + arrasto;
    corpo.updateMatrixWorld();
    luz.opacity = calmo ? 0.7 : 0.45 + 0.4 * (0.5 + 0.5 * Math.sin(s * 3.2));
    const w = W(),
      h = H();
    camera.getWorldPosition(cam);
    ondas.forEach((o, i) => {
      o.grp.quaternion.copy(camera.quaternion).premultiply(corpo.quaternion.clone().invert());
      o.aneis.forEach((a, j) => {
        const f = calmo ? 0.5 : (s * 0.7 + j * 0.5 + i * 0.17) % 1;
        const r = o.p.raio * (0.5 + f * 1.4);
        a.scale.set(r, r, r);
        a.material.opacity = (1 - f) * 0.85;
      });
      // rótulo: aparece quando o ponto está virado para a câmera
      v3.set(o.p.x, o.p.y, o.p.z).applyMatrix4(corpo.matrixWorld);
      const frente = Math.cos(corpo.rotation.y - o.p.ang) > 0.15;
      v3.project(camera);
      o.sx = ((v3.x + 1) / 2) * w;
      o.sy = ((1 - v3.y) / 2) * h;
      o.frente = frente;
    });
    // cada rótulo vai para o lado de fora do ponto, dentro do quadro, e desce se encostar em outro
    const postos = [];
    ondas
      .slice()
      .sort((a, b) => a.sy - b.sy)
      .forEach((o) => {
        const lw = o.el.offsetWidth || 120,
          esq = o.sx < w / 2;
        let x = esq ? o.sx - lw - 16 : o.sx + 16;
        x = Math.max(6, Math.min(w - lw - 6, x));
        let y = o.sy - 34;
        while (o.frente && postos.some((q) => Math.abs(q.y - y) < 28 && x < q.x + q.lw && q.x < x + lw)) y += 30;
        if (o.frente) postos.push({ x, y, lw });
        o.el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
        o.el.classList.toggle('apagado', !o.frente);
      });
    renderer.render(scene, camera);
    requestAnimationFrame(quadro);
  };
  requestAnimationFrame(quadro);
  const ro = new ResizeObserver(() => {
    if (!box.isConnected) return ro.disconnect();
    renderer.setSize(W(), H());
    camera.aspect = W() / H();
    camera.updateProjectionMatrix();
  });
  ro.observe(palco);
}

/* ---------- treinos de força: a etiqueta "Dor" abre o boneco numa janela ---------- */
// (numa lista de treinos, um boneco por item pesaria o celular)
function dor3dTagHTML(texto, alunoId) {
  const tx = `Dor${texto ? ': ' + esc(texto) : ''}`;
  if (!dorRegioes(texto).length) return `<span class="tag warn">${tx}</span>`;
  return `<button type="button" class="tag warn dor3d-abrir" data-dor3d-t="${esc(texto || '')}" data-dor3d-a="${esc(alunoId || '')}">${tx} · ver em 3D</button>`;
}
document.addEventListener(
  'click',
  async (e) => {
    const b = e.target.closest && e.target.closest('.dor3d-abrir');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation(); // não abre o histórico nem a conversa do cartão do treino
    const texto = b.dataset.dor3dT,
      id = b.dataset.dor3dA;
    let sexo = S.me && (!S.staff || id === S.user.id) ? S.me.sexo : null;
    if (S.staff && id && id !== S.user.id) {
      const { data } = await sb
        .from('nx_membros')
        .select('sexo')
        .eq('org_id', S.org.id)
        .eq('user_id', id)
        .maybeSingle()
        .then(
          (r) => r,
          () => ({ data: null }),
        );
      sexo = (data || {}).sexo;
    }
    openSheet(`<div class="h2">Treino de força</div>${dor3dCardHTML(texto, sexo, S.staff ? 'equipe' : 'aluno')}`);
  },
  true,
);
