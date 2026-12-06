/* Nexos App · Tutorial animado dos testes de movimento: um boneco 3D (de camiseta, short e tênis) faz cada teste do
   protocolo da Nexos, com os objetos do teste (bastão, step de 15 cm, parede com a marca de 12 cm, caixote), conta as
   5 repetições e mostra o teste do ponto de vista da câmera, ou de longe, com o celular no lugar certo.
   As poses saem de uma cinemática simples (perna e braço de dois segmentos, como num corpo de verdade).
   Os arquivos de app/js dividem o mesmo escopo. */
'use strict';

/* mvt:puro:inicio */
// medidas do boneco, em metros (corpo de 1,75 m)
const MVT = {
  tornH: 0.08,
  canela: 0.43,
  coxa: 0.44,
  quadX: 0.09,
  bracoS: 0.29,
  bracoI: 0.29,
  ombroX: 0.19,
  troncoH: 0.48,
};
MVT.pe = MVT.tornH + MVT.canela + MVT.coxa; // altura do quadril em pé
/** dois segmentos no plano de lado (y para cima, z para a frente): da raiz R até o alvo A, dobrando a articulação do
 *  meio para a frente (dobra = 1, joelho) ou para trás (dobra = -1, cotovelo). Devolve os ângulos com a vertical para
 *  baixo (positivo = para a frente) e o ponto do meio. Alvo longe demais: o segmento fica esticado na direção dele. */
function mvtIK(R, A, L1, L2, dobra = 1) {
  const dy = A[0] - R[0],
    dz = A[1] - R[1];
  const d = Math.min(Math.max(Math.hypot(dy, dz), Math.abs(L1 - L2) + 1e-4), L1 + L2 - 1e-4);
  const fi = Math.atan2(dz, -dy); // direção raiz → alvo, a partir da vertical para baixo
  const al = Math.acos(Math.min(1, Math.max(-1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
  const a1 = fi + dobra * al;
  const M = [R[0] - L1 * Math.cos(a1), R[1] + L1 * Math.sin(a1)];
  const a2 = Math.atan2(A[1] - M[1], -(A[0] - M[0]));
  return { a1, a2, M };
}
// suave: 0 → 1 → 0 dentro de cada repetição (desce, segura, sobe, descansa)
const mvtSuave = (x) => x * x * (3 - 2 * x);
function mvtOnda(f, desce = 0.42, segura = 0.12, sobe = 0.36) {
  if (f < desce) return mvtSuave(f / desce);
  if (f < desce + segura) return 1;
  if (f < desce + segura + sobe) return 1 - mvtSuave((f - desce - segura) / sobe);
  return 0;
}
const MVT_REPS = 5;
/** pose do boneco no tempo t (s) para cada teste: quadril (pelve), inclinação do tronco, alvos dos tornozelos (y, z e
 *  inclinação do pé), braços, repetição atual e a frase da fase */
function mvtPose(teste, t) {
  const pose = (o) => ({ inc: 0, bracos: 'lado', pes: {}, ...o });
  if (teste === 'agach_frente' || teste === 'agach_lado') {
    const T = 3.2,
      ciclo = T * MVT_REPS + 1.6,
      tc = t % ciclo,
      rep = Math.min(MVT_REPS, Math.floor(tc / T) + 1),
      s = tc < T * MVT_REPS ? mvtOnda((tc % T) / T) : 0;
    return pose({
      quad: [0, MVT.pe - 0.42 * s, -0.2 * s],
      inc: 0.55 * s,
      bracos: 'cima',
      pes: { E: [MVT.tornH, 0, 0], D: [MVT.tornH, 0, 0] },
      rep: tc < T * MVT_REPS ? rep : 0,
      fase:
        tc >= T * MVT_REPS ? 'Pronto: 5 repetições' : (tc % T) / T < 0.48 ? 'Desce devagar, calcanhar no chão' : 'Sobe',
    });
  }
  if (teste === 'tornozelo') {
    // perna de teste: a direita, na frente, com a ponta do pé a 12 cm da parede
    const T = 2.8,
      ciclo = T * MVT_REPS + 1.6,
      tc = t % ciclo,
      rep = Math.min(MVT_REPS, Math.floor(tc / T) + 1),
      s = tc < T * MVT_REPS ? mvtOnda((tc % T) / T, 0.4, 0.18, 0.32) : 0;
    const a = 0.17 + s * (0.7 - 0.17),
      b = 0.12 + s * 0.5;
    const J = [MVT.tornH + MVT.canela * Math.cos(a), MVT.canela * Math.sin(a)];
    const Q = [J[0] + MVT.coxa * Math.cos(b), J[1] - MVT.coxa * Math.sin(b)];
    return pose({
      quad: [0, Q[0], Q[1]],
      inc: 0.12 + 0.12 * s,
      bracos: 'parede',
      pes: { D: [MVT.tornH, 0, 0], E: [0.16, -0.42, 0.6] },
      rep: tc < T * MVT_REPS ? rep : 0,
      fase:
        tc >= T * MVT_REPS
          ? 'Pronto: agora a outra perna'
          : (tc % T) / T < 0.58
            ? 'Joelho até a parede, calcanhar no chão'
            : 'Volta',
    });
  }
  if (teste === 'unipodal') {
    // step down: apoio na direita, em cima do step de 15 cm; o pé esquerdo desce até encostar de leve no chão
    const T = 3,
      ciclo = T * MVT_REPS + 1.6,
      tc = t % ciclo,
      rep = Math.min(MVT_REPS, Math.floor(tc / T) + 1),
      s = tc < T * MVT_REPS ? mvtOnda((tc % T) / T, 0.42, 0.1, 0.36) : 0;
    const topo = 0.15 + MVT.tornH;
    return pose({
      quad: [0, topo + MVT.canela + MVT.coxa - 0.005 - 0.2 * s, -0.07 * s],
      inc: 0.22 * s,
      bracos: 'cintura',
      pes: { D: [topo, 0, 0], E: [topo - 0.02 - 0.13 * s, 0.05, 0.15 - 0.15 * s] },
      rep: tc < T * MVT_REPS ? rep : 0,
      fase:
        tc >= T * MVT_REPS
          ? 'Pronto: agora a outra perna'
          : (tc % T) / T < 0.52
            ? 'Desce até o pé encostar de leve no chão'
            : 'Sobe',
    });
  }
  // salto com aterrissagem: cai do caixote de 30 cm, aterrissa com os dois pés e salta o mais alto que puder
  const T = 5.2,
    ciclo = T * MVT_REPS + 1.2,
    tc = t % ciclo;
  const rep = Math.min(MVT_REPS, Math.floor(tc / T) + 1);
  const u = tc < T * MVT_REPS ? tc % T : T - 0.01;
  const cx = 0.3 + MVT.tornH,
    frente = 0.42;
  const reto = (y, z) => ({
    E: [y - MVT.canela - MVT.coxa + 0.005, z, 0],
    D: [y - MVT.canela - MVT.coxa + 0.005, z, 0],
  });
  if (u < 1)
    return pose({
      quad: [0, cx + MVT.canela + MVT.coxa - 0.005, 0],
      pes: reto(cx + MVT.pe - MVT.tornH, 0),
      rep,
      fase: 'Em cima do caixote de 30 cm',
    });
  if (u < 1.42) {
    const f = (u - 1) / 0.42;
    const y = cx + MVT.canela + MVT.coxa - 0.005 - (cx - MVT.tornH) * f * f;
    return pose({
      quad: [0, y, frente * mvtSuave(f)],
      pes: reto(y, frente * mvtSuave(f)),
      bracos: 'frente',
      rep,
      fase: 'Deixa o corpo cair, sem pular',
    });
  }
  const chao = { E: [MVT.tornH, frente, 0], D: [MVT.tornH, frente, 0] };
  if (u < 1.8) {
    const s = mvtSuave(Math.min(1, (u - 1.42) / 0.3));
    return pose({
      quad: [0, MVT.pe - 0.005 - 0.27 * s, frente - 0.1 * s],
      inc: 0.45 * s,
      pes: chao,
      bracos: 'tras',
      rep,
      fase: 'Aterrissa com os dois pés',
    });
  }
  if (u < 2.05) {
    const s = 1 - mvtSuave((u - 1.8) / 0.25);
    return pose({
      quad: [0, MVT.pe - 0.005 - 0.27 * s, frente - 0.1 * s],
      inc: 0.45 * s,
      pes: chao,
      bracos: 'cima',
      rep,
      fase: 'Salta o mais alto que puder',
    });
  }
  if (u < 2.6) {
    const f = (u - 2.05) / 0.55,
      h = 4 * 0.34 * f * (1 - f);
    const y = MVT.pe - 0.005 + h;
    return pose({
      quad: [0, y, frente],
      pes: reto(y, frente),
      bracos: 'cima',
      rep,
      fase: 'Salta o mais alto que puder',
    });
  }
  if (u < 3.1) {
    const s = mvtOnda((u - 2.6) / 0.5, 0.45, 0.1, 0.45);
    return pose({
      quad: [0, MVT.pe - 0.005 - 0.2 * s, frente - 0.06 * s],
      inc: 0.35 * s,
      pes: chao,
      bracos: 'frente',
      rep,
      fase: 'Aterrissa de novo, com controle',
    });
  }
  return pose({
    quad: [0, MVT.pe - 0.005, frente],
    pes: chao,
    rep: tc < T * MVT_REPS ? rep : 0,
    fase: tc < T * MVT_REPS ? 'Volta para o caixote' : 'Pronto: 5 saltos',
    volta: u > 4.6,
  });
}
/* mvt:puro:fim */

const MVT_INFO = {
  tornozelo: {
    cam: 'lado',
    nota: 'Perna da frente com a ponta do pé a 12 cm da parede. Câmera baixa, de lado.',
  },
  agach_frente: { cam: 'frente', nota: 'Câmera de frente, na altura do quadril, a uns 3 metros.' },
  agach_lado: { cam: 'lado', nota: 'Câmera de lado, na altura do quadril, a uns 3 metros. Depois grave o outro lado.' },
  unipodal: { cam: 'frente', nota: 'Apoio em cima do step de 15 cm. Câmera de frente, a uns 3 metros.' },
  salto: { cam: 'frente', nota: 'Caixote de 30 cm. Câmera de frente, a uns 3 metros, pegando o corpo todo.' },
};

function mvtHTML(teste) {
  return `<div class="mvt" data-mvt="${teste}"><div class="mvt-palco"><div class="mvt-rot"></div>
      <div class="mvt-vistas"><button type="button" class="on" data-v="como">Como fazer</button><button type="button" data-v="cam">Visão da câmera</button><button type="button" data-v="longe">Onde pôr a câmera</button></div><div class="mvt-rep" hidden></div>
      <div class="mvt-fase"></div><div class="mvt-carga"><span class="c3d-spin"></span></div></div>
    <p class="tiny dim" style="margin-top:6px">${esc(MVT_INFO[teste].nota)} Arraste para girar.</p></div>`;
}

async function mvtMontar(box) {
  if (!box || box.dataset.ok) return;
  box.dataset.ok = '1';
  const teste = box.dataset.mvt,
    info = MVT_INFO[teste];
  const palco = box.querySelector('.mvt-palco');
  let lib;
  try {
    lib = await c3dLib();
  } catch (e) {
    console.error(e);
    box.remove();
    return;
  }
  if (!box.isConnected) return;
  const { THREE, OrbitControls } = lib;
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
  palco.prepend(renderer.domElement);
  const carga = box.querySelector('.mvt-carga');
  if (carga) carga.remove();
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8892a6, 1.5));
  const sol = new THREE.DirectionalLight(0xffffff, 1.6);
  sol.position.set(2, 4, 3);
  scene.add(sol);
  const contra = new THREE.DirectionalLight(0xbfd4ff, 0.6);
  contra.position.set(-3, 2, -3);
  scene.add(contra);
  const camera = new THREE.PerspectiveCamera(32, W() / H(), 0.05, 40);
  const ctr = new OrbitControls(camera, renderer.domElement);
  ctr.enablePan = false;
  ctr.enableDamping = true;
  ctr.minDistance = 1.6;
  ctr.maxDistance = 14;

  /* ---------- o boneco ---------- */
  const mat = (c, r = 0.6) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.02 });
  const PELE = mat(0xd6dbe4, 0.5),
    CAMISA = mat(0x1f4fd1, 0.7),
    SHORT = mat(0x0c1631, 0.75),
    TENIS = mat(0xf3f5f9, 0.5),
    SOLA = mat(0x1a2233, 0.6);
  const cap = (r, l, m) => new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 14), m);
  // segmento que desce a partir da articulação (o osso aponta para -y)
  // o segmento vai exatamente da articulação até a próxima (comprimento L); a bolinha cobre a junta
  const seg = (pai, r, L, m) => {
    const g = new THREE.Group();
    const c = cap(r, Math.max(0.01, L - 2 * r), m);
    c.position.y = -L / 2;
    g.add(c);
    const j = new THREE.Mesh(new THREE.SphereGeometry(r * 1.02, 14, 10), m);
    g.add(j);
    pai.add(g);
    return g;
  };
  const pelve = new THREE.Group();
  scene.add(pelve);
  // short: quadril e a parte de cima das coxas
  const quadrilM = cap(0.13, 0.08, SHORT);
  quadrilM.rotation.z = Math.PI / 2;
  quadrilM.scale.set(1, 1, 0.8);
  pelve.add(quadrilM);
  const tronco = new THREE.Group();
  tronco.position.y = 0.04;
  pelve.add(tronco);
  const torso = cap(0.15, 0.3, CAMISA);
  torso.position.y = 0.25;
  torso.scale.set(1.18, 1, 0.78);
  tronco.add(torso);
  const pescoco = cap(0.05, 0.06, PELE);
  pescoco.position.y = MVT.troncoH + 0.05;
  tronco.add(pescoco);
  const cabeca = new THREE.Mesh(new THREE.SphereGeometry(0.105, 24, 18), PELE);
  cabeca.position.y = MVT.troncoH + 0.19;
  cabeca.scale.set(0.9, 1.08, 1);
  tronco.add(cabeca);
  const perna = (lado) => {
    const sx = lado === 'E' ? 1 : -1;
    const quad = new THREE.Group();
    quad.position.set(sx * MVT.quadX, 0, 0);
    pelve.add(quad);
    const coxa = seg(quad, 0.068, MVT.coxa, PELE);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.078, MVT.coxa * 0.55, 16), SHORT);
    sh.position.y = -MVT.coxa * 0.26;
    quad.add(sh);
    const joelho = new THREE.Group();
    joelho.position.y = -MVT.coxa;
    quad.add(joelho);
    seg(joelho, 0.055, MVT.canela, PELE);
    const torn = new THREE.Group();
    torn.position.y = -MVT.canela;
    joelho.add(torn);
    torn.add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), PELE));
    const pe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.25), TENIS);
    pe.position.set(0, -0.045, 0.055);
    torn.add(pe);
    const sola = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.02, 0.26), SOLA);
    sola.position.set(0, -0.085, 0.055);
    torn.add(sola);
    return { quad, joelho, torn, coxa };
  };
  const braco = (lado) => {
    const sx = lado === 'E' ? 1 : -1;
    const ombro = new THREE.Group();
    ombro.position.set(sx * MVT.ombroX, MVT.troncoH - 0.04, 0);
    tronco.add(ombro);
    seg(ombro, 0.045, MVT.bracoS, PELE);
    const manga = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.056, 0.13, 14), CAMISA);
    manga.position.y = -0.05;
    ombro.add(manga);
    const cot = new THREE.Group();
    cot.position.y = -MVT.bracoS;
    ombro.add(cot);
    seg(cot, 0.04, MVT.bracoI, PELE);
    const mao = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), PELE);
    mao.position.y = -MVT.bracoI - 0.025;
    cot.add(mao);
    return { ombro, cot, mao };
  };
  const P = { E: perna('E'), D: perna('D') },
    B = { E: braco('E'), D: braco('D') };

  /* ---------- objetos do teste ---------- */
  const chao = new THREE.Mesh(
    new THREE.CircleGeometry(4.2, 64),
    new THREE.MeshStandardMaterial({ color: 0xe9edf4, roughness: 0.95 }),
  );
  chao.rotation.x = -Math.PI / 2;
  scene.add(chao);
  const sombra = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 40),
    new THREE.MeshBasicMaterial({ color: 0x0b1530, transparent: true, opacity: 0.16, depthWrite: false }),
  );
  sombra.rotation.x = -Math.PI / 2;
  sombra.position.y = 0.002;
  scene.add(sombra);
  const madeira = mat(0x8a6a48, 0.8);
  const rotulos = [];
  const rotulo = (txt, pos) => {
    const el = document.createElement('span');
    el.className = 'mvt-tag';
    el.textContent = txt;
    box.querySelector('.mvt-rot').appendChild(el);
    rotulos.push({ el, pos: new THREE.Vector3(...pos) });
  };
  let bastao = null;
  if (teste === 'agach_frente' || teste === 'agach_lado') {
    bastao = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.3, 10), madeira);
    scene.add(bastao);
  }
  if (teste === 'tornozelo') {
    const paredeZ = 0.17 + 0.12;
    const parede = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.06), mat(0xf7f8fb, 0.9));
    parede.position.set(0, 0.9, paredeZ + 0.03);
    scene.add(parede);
    const fita = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.004, 0.12), mat(0xe5484d, 0.7));
    fita.position.set(-MVT.quadX, 0.003, 0.17 + 0.06);
    scene.add(fita);
    rotulo('12 cm', [-MVT.quadX - 0.12, 0.02, 0.23]);
    rotulo('Parede', [0.4, 1.2, paredeZ]);
  }
  if (teste === 'unipodal') {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.15, 0.45), mat(0x2b3a55, 0.7));
    step.position.set(-MVT.quadX - 0.1, 0.075, 0.04);
    scene.add(step);
    rotulo('Step de 15 cm', [-0.45, 0.1, 0.1]);
  }
  if (teste === 'salto') {
    const cx = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.3, 0.45), madeira);
    cx.position.set(0, 0.15, 0);
    scene.add(cx);
    rotulo('Caixote de 30 cm', [0.45, 0.25, 0]);
  }
  // celular no tripé, no lugar da gravação (aparece em "Ver de longe")
  const tripe = new THREE.Group();
  {
    const preto = mat(0x1a1f2b, 0.5);
    for (let i = 0; i < 3; i++) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.95, 6), preto);
      const a = (i / 3) * Math.PI * 2;
      p.position.set(Math.cos(a) * 0.12, 0.45, Math.sin(a) * 0.12);
      p.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
      tripe.add(p);
    }
    const cel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.012), mat(0x0f1420, 0.3));
    cel.position.y = 0.98;
    tripe.add(cel);
    const tela = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.14), new THREE.MeshBasicMaterial({ color: 0x46d6ff }));
    tela.position.set(0, 0.98, -0.007);
    tela.rotation.y = Math.PI;
    tripe.add(tela);
  }
  const altCam = teste === 'tornozelo' ? 0.35 : 0.95;
  const distCam = teste === 'tornozelo' ? 2 : 3;
  if (info.cam === 'frente') tripe.position.set(0, 0, distCam);
  else {
    tripe.position.set(-distCam, 0, 0.05);
    tripe.rotation.y = -Math.PI / 2;
  }
  tripe.scale.y = altCam / 0.98;
  tripe.visible = false;
  scene.add(tripe);
  const rotCel = { el: null, pos: new THREE.Vector3() };
  {
    const el = document.createElement('span');
    el.className = 'mvt-tag cam';
    el.textContent = `Celular aqui, a ${distCam} m`;
    el.hidden = true;
    box.querySelector('.mvt-rot').appendChild(el);
    rotCel.el = el;
    rotCel.pos.copy(tripe.position).setY(altCam + 0.15);
  }

  /* ---------- câmera do app ---------- */
  const alvoY = teste === 'salto' ? 1.12 : teste === 'tornozelo' ? 0.7 : 1.02;
  const lonj = teste === 'salto' ? 1.35 : teste === 'tornozelo' ? 1 : 1.18;
  const vistas = {
    // de três quartos e um pouco de cima: mostra bem o joelho dobrando
    como: () =>
      teste === 'tornozelo'
        ? [new THREE.Vector3(-3.1, 1.55, -2.2), new THREE.Vector3(0, 0.82, 0.05)]
        : [
            new THREE.Vector3((info.cam === 'lado' ? -3 : 2.6) * lonj, 1.55, (info.cam === 'lado' ? 2.4 : 3.4) * lonj),
            new THREE.Vector3(0, alvoY, 0.1),
          ],
    // o que o celular vê na gravação
    cam: () => {
      const d = (teste === 'tornozelo' ? 4 : 4.4) * lonj;
      const y = teste === 'tornozelo' ? 0.8 : 0.95;
      return info.cam === 'frente'
        ? [new THREE.Vector3(0, y, d), new THREE.Vector3(0, alvoY, 0.1)]
        : [new THREE.Vector3(-d, y, 0.1), new THREE.Vector3(0, alvoY, 0.1)];
    },
    // de cima e de lado: o aluno e o celular no tripé, com a distância entre eles
    longe: () => {
      // longe o bastante para caber o aluno e o celular na tela em pé (a distância entre eles atravessa a tela)
      const d = 2.5 * distCam + 1.2;
      return info.cam === 'frente'
        ? [new THREE.Vector3(d, d * 0.62, distCam / 2), new THREE.Vector3(0, 0.6, distCam / 2)]
        : // no tornozelo, olha por trás do aluno (a parede fica na frente dele)
          [
            new THREE.Vector3(-distCam / 2, d * 0.62, teste === 'tornozelo' ? -d : d),
            new THREE.Vector3(-distCam / 2, 0.6, 0),
          ];
    },
  };
  const irVista = (k) => {
    const [pos, alvo] = vistas[k]();
    camera.position.copy(pos);
    ctr.target.copy(alvo);
    ctr.update();
    tripe.visible = k === 'longe';
    rotCel.el.hidden = k !== 'longe';
    box.querySelectorAll('[data-v]').forEach((b) => b.classList.toggle('on', b.dataset.v === k));
  };
  box.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => irVista(b.dataset.v)));
  irVista('como');

  /* ---------- pose a cada quadro ---------- */
  const v3 = new THREE.Vector3(),
    v4 = new THREE.Vector3();
  const aplicar = (p) => {
    pelve.position.set(p.quad[0], p.quad[1], p.quad[2]);
    tronco.rotation.x = p.inc;
    ['E', 'D'].forEach((L) => {
      const alvo = p.pes[L] || [MVT.tornH, p.quad[2], 0];
      const ik = mvtIK([p.quad[1], p.quad[2]], [alvo[0], alvo[1]], MVT.coxa, MVT.canela, 1);
      P[L].quad.rotation.x = -ik.a1;
      P[L].joelho.rotation.x = ik.a1 - ik.a2;
      P[L].torn.rotation.x = ik.a2 + (alvo[2] || 0);
    });
    // braços: ângulo total com a vertical para baixo (o tronco já está inclinado)
    const ombroY = p.quad[1] + 0.04 + (MVT.troncoH - 0.04) * Math.cos(p.inc),
      ombroZ = p.quad[2] + (MVT.troncoH - 0.04) * Math.sin(p.inc);
    ['E', 'D'].forEach((L) => {
      const b = B[L],
        sx = L === 'E' ? 1 : -1;
      b.ombro.rotation.set(0, 0, 0);
      b.cot.rotation.set(0, 0, 0);
      if (p.bracos === 'cima') {
        b.ombro.rotation.x = -(Math.PI - 0.12) - p.inc;
        b.ombro.rotation.z = sx * 0.28;
      } else if (p.bracos === 'cintura') {
        b.ombro.rotation.z = sx * 0.55;
        b.ombro.rotation.x = 0.15;
        b.cot.rotation.z = -sx * 1.45;
      } else if (p.bracos === 'parede') {
        // mãos espalmadas na parede, na altura do ombro
        const ik = mvtIK([ombroY, ombroZ], [ombroY + 0.05, 0.27], MVT.bracoS, MVT.bracoI, -1);
        b.ombro.rotation.x = -ik.a1 - p.inc;
        b.ombro.rotation.z = sx * 0.12;
        b.cot.rotation.x = ik.a1 - ik.a2;
      } else if (p.bracos === 'frente') {
        b.ombro.rotation.x = -1.2 - p.inc;
        b.ombro.rotation.z = sx * 0.2;
      } else if (p.bracos === 'tras') {
        b.ombro.rotation.x = 0.7 - p.inc;
        b.cot.rotation.x = -0.4;
      } else {
        b.ombro.rotation.x = -p.inc * 0.6;
        b.ombro.rotation.z = sx * 0.08;
        b.cot.rotation.x = -0.15;
      }
    });
    scene.updateMatrixWorld();
    if (bastao) {
      B.E.mao.getWorldPosition(v3);
      B.D.mao.getWorldPosition(v4);
      bastao.position.copy(v3).add(v4).multiplyScalar(0.5);
      bastao.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v3.clone().sub(v4).normalize());
    }
    sombra.position.x = p.quad[0];
    sombra.position.z = p.quad[2];
    sombra.position.y = teste === 'salto' && p.quad[2] < 0.2 ? 0.302 : 0.002;
  };
  const repEl = box.querySelector('.mvt-rep'),
    faseEl = box.querySelector('.mvt-fase');
  const calmo = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t0 = performance.now();
  let fim = false,
    ultFase = '',
    ultRep = -1;
  const quadro = (agora) => {
    if (fim) return;
    if (!box.isConnected) {
      fim = true;
      renderer.dispose();
      renderer.forceContextLoss();
      return;
    }
    // perna ou lado escolhido na tela do teste: o boneco faz com a esquerda (cena espelhada) ou com a direita
    scene.scale.x = box.dataset.lado === 'E' ? -1 : 1;
    const t = calmo ? 1.2 : (agora - t0) / 1000;
    const p = mvtPose(teste, t);
    aplicar(p);
    renderer.domElement.style.opacity = p.volta ? '0.25' : '1';
    if (p.fase !== ultFase) faseEl.textContent = ultFase = p.fase;
    if (p.rep !== ultRep) {
      ultRep = p.rep;
      repEl.hidden = !p.rep;
      repEl.innerHTML = p.rep ? `Repetição <b>${p.rep}</b> de ${MVT_REPS}` : '';
    }
    ctr.update();
    const w = W(),
      h = H();
    const pos = (r) => {
      v3.copy(r.pos);
      v3.x *= scene.scale.x; // acompanha o espelho
      v3.project(camera);
      const fora = v3.z > 1 || Math.abs(v3.x) > 1.05 || Math.abs(v3.y) > 1.05;
      // o nome fica inteiro dentro do quadro
      const lw = r.el.offsetWidth || 80;
      const x = Math.max(4, Math.min(w - lw - 4, ((v3.x + 1) / 2) * w - lw / 2));
      r.el.style.transform = `translate(${Math.round(x)}px,${Math.round(((1 - v3.y) / 2) * h)}px) translate(0,-100%)`;
      r.el.style.opacity = fora ? 0 : 1;
    };
    rotulos.forEach(pos);
    if (!rotCel.el.hidden) pos(rotCel);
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
