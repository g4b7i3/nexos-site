/* Nexos App · Avatar 3D da avaliação física.
   No relatório da avaliação (treinador e aluno), um boneco 3D feminino ou masculino, pelo sexo da avaliação, gira
   inteiro enquanto um laser de análise desce da cabeça aos pés. Anéis de luz marcam os perímetros que foram medidos,
   com o valor e a diferença para a avaliação anterior. Na impressão (PDF), o boneco aparece parado, de frente e de
   costas, sem o laser.
   O corpo vem do MakeHuman (malha e ajustes de sexo e músculo liberados em CC0), com os braços baixados pelos pesos
   do esqueleto do próprio MakeHuman. O arquivo é gerado por scripts/avatar3d/gerar-avatar.py e fica em
   /app/avaliacao3d/avatar-f.bin e avatar-m.bin: número de vértices e de índices, posições em int16 (altura 1 =
   30000), índices dos triângulos e o peso do braço de cada vértice (0 a 255). */
'use strict';

const AV3D_VER = 1;
const AV3D_ALT = 1.7;
// perímetros que viram anel: altura (fração da altura do corpo), região da malha e lado do rótulo
const AV3D_ANEIS = [
  ['pescoco', 'Pescoço', 0.872, 'tronco', 'd'],
  ['torax', 'Tórax', 0.735, 'tronco', 'e'],
  ['cintura', 'Cintura', 0.625, 'tronco', 'd'],
  ['abdomen', 'Abdômen', 0.59, 'tronco', 'e'],
  ['quadril', 'Quadril', 0.545, 'tronco', 'd'],
  ['ombro', 'Ombro', 0.815, 'ombro', 'd'],
  ['braco_d', 'Braço dir.', 0.705, 'bracoD', 'e'],
  ['braco_e', 'Braço esq.', 0.705, 'bracoE', 'd'],
  ['antebraco', 'Antebraço', 0.585, 'bracoD', 'e'],
  ['coxa_prox_d', 'Coxa prox. dir.', 0.47, 'pernaD', 'e'],
  ['coxa_d', 'Coxa dir.', 0.42, 'pernaD', 'e'],
  ['coxa_e', 'Coxa esq.', 0.42, 'pernaE', 'd'],
  ['coxa_dist_d', 'Coxa dist. dir.', 0.36, 'pernaD', 'e'],
  ['panturrilha_d', 'Panturrilha dir.', 0.255, 'pernaD', 'e'],
  ['panturrilha_e', 'Panturrilha esq.', 0.255, 'pernaE', 'd'],
];
const av3dMalhas = {};
// fotos paradas (frente e costas) de cada avaliação, para o relatório em PDF
const av3dFotos = {};
function av3dMalha(sx) {
  const k = sx === 'F' ? 'f' : 'm';
  return (av3dMalhas[k] =
    av3dMalhas[k] ||
    fetch(`/app/avaliacao3d/avatar-${k}.bin?v=${AV3D_VER}`)
      .then((r) => {
        if (!r.ok) throw new Error('avatar ' + r.status);
        return r.arrayBuffer();
      })
      .then((buf) => {
        const dv = new DataView(buf),
          nv = dv.getUint32(0, true),
          ni = dv.getUint32(4, true);
        const q = new Int16Array(buf, 8, nv * 3),
          pos = new Float32Array(nv * 3);
        for (let i = 0; i < q.length; i++) pos[i] = (q[i] / 30000) * AV3D_ALT;
        const idx = new Uint16Array(buf.slice(8 + nv * 6, 8 + nv * 6 + ni * 2));
        const braco = new Uint8Array(buf, 8 + nv * 6 + ni * 2, nv);
        return { pos, idx, braco, nv };
      })
      .catch((e) => {
        delete av3dMalhas[k];
        throw e;
      }));
}
// contorno da malha numa altura: centro e raios do corte (só os vértices da região pedida)
function av3dFatia(m, y, reg) {
  const p = m.pos;
  let x0 = 1e9,
    x1 = -1e9,
    z0 = 1e9,
    z1 = -1e9,
    n = 0;
  for (let i = 0; i < m.nv; i++) {
    const vy = p[i * 3 + 1];
    if (Math.abs(vy - y) > 0.012) continue;
    const vx = p[i * 3],
      b = m.braco[i] > 127;
    const ok =
      reg === 'ombro'
        ? Math.abs(vx) < 0.3
        : reg === 'tronco'
          ? !b && Math.abs(vx) < 0.24
          : reg === 'bracoD'
            ? b && vx < 0
            : reg === 'bracoE'
              ? b && vx > 0
              : reg === 'pernaD'
                ? !b && vx < -0.005 && vx > -0.2
                : !b && vx > 0.005 && vx < 0.2;
    if (!ok) continue;
    const vz = p[i * 3 + 2];
    x0 = Math.min(x0, vx);
    x1 = Math.max(x1, vx);
    z0 = Math.min(z0, vz);
    z1 = Math.max(z1, vz);
    n++;
  }
  return n > 3 ? { x: (x0 + x1) / 2, z: (z0 + z1) / 2, rx: (x1 - x0) / 2 + 0.012, rz: (z1 - z0) / 2 + 0.012 } : null;
}
function av3dHTML() {
  return `<div class="card av3d no-print" id="av3d"><div class="av3d-palco"><div class="av3d-rot" aria-hidden="true"></div></div><p class="tiny dim av3d-dica">Arraste para girar</p></div><div class="av3d-print" id="av3d-print"></div>`;
}
/** monta o avatar no relatório; av e ant são a avaliação e a anterior */
async function av3dMontar(av, ant, box = document.getElementById('av3d'), pr = document.getElementById('av3d-print')) {
  if (!box) return;
  const palco = box.querySelector('.av3d-palco'),
    rots = box.querySelector('.av3d-rot');
  let lib, m;
  try {
    [lib, m] = await Promise.all([c3dLib(), av3dMalha(av.sexo)]);
  } catch (e) {
    console.error(e);
    box.remove();
    return;
  }
  if (!box.isConnected) return;
  const { THREE } = lib;
  const W = () => palco.clientWidth,
    H = () => palco.clientHeight;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  } catch {
    box.remove();
    return;
  }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(W(), H());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  palco.prepend(renderer.domElement);
  const acc = new THREE.Color(
    (getComputedStyle(document.documentElement).getPropertyValue('--acc') || '#46d6ff').trim() || '#46d6ff',
  );
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, W() / H(), 0.1, 30);
  camera.position.set(0, 1.45, 4.6);
  camera.lookAt(0, 0.86, 0);
  scene.add(new THREE.HemisphereLight(0x9fbfff, 0x06102a, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.7);
  key.position.set(2, 3, 3);
  scene.add(key);
  const rim1 = new THREE.DirectionalLight(acc, 2.4);
  rim1.position.set(-3, 2, -3);
  scene.add(rim1);
  const rim2 = new THREE.DirectionalLight(0x2f6bff, 2);
  rim2.position.set(3, 1.5, -3);
  scene.add(rim2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3));
  g.setAttribute(
    'braco',
    new THREE.BufferAttribute(
      new Float32Array(m.braco).map((b) => b / 255),
      1,
    ),
  );
  g.setIndex(new THREE.BufferAttribute(m.idx, 1));
  g.computeVertexNormals();
  // pele de manequim acetinada, com a roupa de treino desenhada no shader (short e, no feminino, top)
  const fem = av.sexo === 'F';
  const pele = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.42,
    metalness: 0.05,
    clearcoat: 0.35,
    clearcoatRoughness: 0.4,
    sheen: 0.4,
    sheenColor: new THREE.Color('#9fd8ff'),
  });
  pele.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float braco;varying vec3 vPo;varying float vBr;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPo=position;vBr=braco;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPo;varying float vBr;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float e=.004;float ax=abs(vPo.x);float nb=1.-smoothstep(.35,.6,vBr);
        float shr=nb*smoothstep(.70-e,.70+e,vPo.y)*(1.-smoothstep(1.0-e,1.0+e,vPo.y))*(1.-smoothstep(.22-e,.22+e,ax));
        float tp=${fem ? '1.' : '0.'}*nb*smoothstep(1.16-e,1.16+e,vPo.y)*(1.-smoothstep(1.335-e,1.335+e,vPo.y));
        float bd=shr*smoothstep(.975-e,.975+e,vPo.y)+tp*(1.-smoothstep(1.185-e,1.185+e,vPo.y));
        diffuseColor.rgb=mix(mix(vec3(.81,.855,.94),vec3(.086,.227,.525),max(shr,tp)),vec3(.27,.84,1.),clamp(bd,0.,1.));`,
      );
  };
  pele.customProgramCacheKey = () => 'av3d-' + (fem ? 'f' : 'm');
  // borda acesa (fresnel) e o brilho do laser por onde ele passa
  const borda = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { ly: { value: 9 }, cor: { value: acc } },
    vertexShader:
      'varying vec3 vN;varying vec3 vV;varying float vY;void main(){vec4 w=modelMatrix*vec4(position,1.);vY=w.y;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:
      'uniform float ly;uniform vec3 cor;varying vec3 vN;varying vec3 vV;varying float vY;void main(){float f=pow(1.-abs(dot(normalize(vN),vV)),3.);float l=smoothstep(.03,.0,abs(vY-ly));gl_FragColor=vec4(cor*(f*1.1+l*1.5),1.);}',
  });
  const corpo = new THREE.Group();
  const m2 = new THREE.Mesh(g, borda);
  m2.renderOrder = 2;
  corpo.add(new THREE.Mesh(g, pele), m2);
  scene.add(corpo);
  // base de luz
  const aroB = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.004, 8, 160),
    new THREE.MeshBasicMaterial({ color: acc }),
  );
  aroB.rotation.x = Math.PI / 2;
  scene.add(aroB);
  const baseB = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 96),
    new THREE.MeshBasicMaterial({ color: 0x123a8a, transparent: true, opacity: 0.55 }),
  );
  baseB.rotation.x = -Math.PI / 2;
  baseB.position.y = -0.002;
  scene.add(baseB);
  // anéis dos perímetros medidos
  const per = av.perimetros || {},
    pAnt = (ant && ant.perimetros) || {};
  const aneis = AV3D_ANEIS.filter(([k]) => num(per[k]) != null)
    .map(([k, nome, fy, reg, lado]) => {
      const y = fy * AV3D_ALT,
        s = av3dFatia(m, y, reg);
      if (!s) return null;
      const t = new THREE.Mesh(
        new THREE.TorusGeometry(1, 0.0045, 8, 140),
        new THREE.MeshBasicMaterial({ color: 0x7fe6ff, transparent: true, depthWrite: false }),
      );
      t.rotation.x = Math.PI / 2;
      t.scale.set(s.rx, s.rz, 1);
      t.position.set(s.x, y, s.z);
      corpo.add(t);
      const d = num(pAnt[k]) != null ? num(per[k]) - num(pAnt[k]) : null;
      const el = document.createElement('div');
      el.className = 'av3d-tag ' + lado;
      el.innerHTML = `<small>${nome}</small><b>${f1(num(per[k]))} cm</b>${d != null && Math.abs(d) >= 0.05 ? `<i>${d > 0 ? '+' : '−'}${f1(Math.abs(d))}</i>` : ''}`;
      rots.appendChild(el);
      return { t, y, s, el, lado };
    })
    .filter(Boolean);
  // laser de análise
  const laser = new THREE.Group();
  {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const c = cv.getContext('2d'),
      gr = c.createRadialGradient(128, 128, 50, 128, 128, 128);
    gr.addColorStop(0, 'rgba(70,214,255,0)');
    gr.addColorStop(0.8, 'rgba(70,214,255,.35)');
    gr.addColorStop(1, 'rgba(70,214,255,0)');
    c.fillStyle = gr;
    c.fillRect(0, 0, 256, 256);
    const dsk = new THREE.Mesh(
      new THREE.CircleGeometry(0.4, 96),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(cv),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );
    dsk.rotation.x = -Math.PI / 2;
    const a = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.004, 8, 180),
      new THREE.MeshBasicMaterial({ color: 0xd8f7ff }),
    );
    a.rotation.x = Math.PI / 2;
    laser.add(dsk, a);
  }
  scene.add(laser);
  const calmo = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // arrastar para girar (o giro automático continua depois)
  let arrasto = 0,
    px = null;
  palco.addEventListener('pointerdown', (e) => {
    px = e.clientX;
    palco.setPointerCapture(e.pointerId);
  });
  palco.addEventListener('pointermove', (e) => {
    if (px == null) return;
    arrasto += (e.clientX - px) * 0.012;
    px = e.clientX;
  });
  const solta = () => (px = null);
  palco.addEventListener('pointerup', solta);
  palco.addEventListener('pointercancel', solta);
  const v3 = new THREE.Vector3();
  const desenha = (s, comLaser) => {
    const ciclo = 3.6,
      fase = (s % ciclo) / ciclo,
      ly = comLaser ? 1.78 - fase * 1.84 : 9;
    laser.visible = comLaser && fase < 0.98;
    laser.position.y = ly;
    borda.uniforms.ly.value = ly;
    const w = W(),
      h = H();
    aneis.forEach((a) => {
      const passou = !comLaser || ly < a.y,
        agora = comLaser && Math.abs(ly - a.y) < 0.05;
      a.t.material.opacity = passou ? 1 : 0.18;
      a.t.material.color.set(agora ? 0xffffff : 0x7fe6ff);
      // rótulo na altura do anel, do lado escolhido, com a linha até a borda do anel
      v3.set(a.s.x + (a.lado === 'e' ? -a.s.rx : a.s.rx), a.y, a.s.z)
        .applyMatrix4(corpo.matrixWorld)
        .project(camera);
      const sx = ((v3.x + 1) / 2) * w,
        sy = ((1 - v3.y) / 2) * h;
      a.sy = sy;
      a.el.style.setProperty('--lin', Math.max(8, a.lado === 'e' ? sx - 92 : w - 92 - sx) + 'px');
      a.el.classList.toggle('on', agora);
      a.el.classList.toggle('apagado', !passou);
    });
    // rótulos do mesmo lado não se sobrepõem: empurra para baixo quem ficou perto demais
    ['e', 'd'].forEach((lado) => {
      let ult = -1e9;
      aneis
        .filter((a) => a.lado === lado)
        .sort((a, b) => a.sy - b.sy)
        .forEach((a) => {
          const y = Math.max(a.sy, ult + 34);
          a.el.style.top = y + 'px';
          ult = y;
        });
    });
    renderer.render(scene, camera);
  };
  // fotos paradas para a impressão: de frente e de costas, sem laser
  const fotos = [];
  [0, Math.PI].forEach((r) => {
    corpo.rotation.y = r;
    corpo.updateMatrixWorld();
    desenha(0, false);
    fotos.push(renderer.domElement.toDataURL('image/png'));
  });
  av3dFotos[av.id] = fotos;
  if (pr)
    pr.innerHTML = fotos
      .map((u, i) => `<figure><img src="${u}" alt=""><figcaption>${i ? 'Costas' : 'Frente'}</figcaption></figure>`)
      .join('');
  // giro inteiro e laser; para quando a tela sai ou o app fica em segundo plano
  let visivel = true;
  const io = new IntersectionObserver((es) => (visivel = es[0].isIntersecting));
  io.observe(palco);
  const t0 = performance.now();
  const loop = () => {
    if (!box.isConnected) {
      io.disconnect();
      renderer.dispose();
      g.dispose();
      return;
    }
    requestAnimationFrame(loop);
    if (!visivel || document.hidden) return;
    if (palco.clientWidth && Math.abs(renderer.domElement.width / renderer.getPixelRatio() - palco.clientWidth) > 1) {
      renderer.setSize(W(), H());
      camera.aspect = W() / H();
      camera.updateProjectionMatrix();
    }
    const s = (performance.now() - t0) / 1000;
    corpo.rotation.y = s * (calmo ? 0.15 : 0.5) + arrasto;
    corpo.updateMatrixWorld();
    desenha(s, !calmo);
  };
  loop();
}
