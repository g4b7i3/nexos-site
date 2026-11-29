// Gera as figuras 3D das 4 posições do Scan corporal (app/scan3d/*.webp) a partir do manequim da avaliação física.
// Uso: servidor na porta 8765 na raiz do site, depois 'node render-scan.js 16' (16 = graus para trazer os braços junto do corpo).
// Precisa de um mock do Supabase (variável MOCK com o caminho do arquivo) para abrir o app sem login.
const { chromium } = require('playwright');
const fs = require('fs');
const D = __dirname + '/';
const MOCK = fs.readFileSync(process.env.MOCK || D + 'mock-supabase.js', 'utf8');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 400, height: 600 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.addInitScript(() => (window.__staff = false));
  await p.route('**/supabase.js', (r) => r.fulfill({ contentType: 'application/javascript', body: MOCK }));
  await p.goto('http://localhost:8765/app/index.html#/');
  await p.waitForTimeout(5000);
  const out = await p.evaluate(
    async (ANG) => {
      const { THREE } = await c3dLib();
      const W = 480,
        H = 720;
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setPixelRatio(1);
      r.setSize(W, H);
      r.outputColorSpace = THREE.SRGBColorSpace;
      r.toneMapping = THREE.ACESFilmicToneMapping;
      r.setClearColor(0x000000, 0);
      const res = {};
      for (const sx of ['F', 'M']) {
        const m = await av3dMalha(sx);
        const fem = sx === 'F';
        const scene = new THREE.Scene();
        const cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 30);
        cam.position.set(0, 1.0, 5.2);
        cam.lookAt(0, 0.88, 0);
        scene.add(new THREE.HemisphereLight(0x9fbfff, 0x06102a, 0.7));
        const key = new THREE.DirectionalLight(0xffffff, 1.8);
        key.position.set(2, 3, 4);
        scene.add(key);
        const r1 = new THREE.DirectionalLight(0x46d6ff, 2.6);
        r1.position.set(-3, 2, -3);
        scene.add(r1);
        const r2 = new THREE.DirectionalLight(0x2f6bff, 2.2);
        r2.position.set(3, 1.5, -3);
        scene.add(r2);
        // braços junto do corpo também de lado: gira o braço para trás no ombro, pelo peso do braço de cada vértice
        const pos = new Float32Array(m.pos);
        let ymax = 0;
        for (let i = 1; i < pos.length; i += 3) ymax = Math.max(ymax, pos[i]);
        const yS = ymax * 0.815,
          zS = -0.01 * ymax,
          ang = (ANG * Math.PI) / 180;
        for (let i = 0; i < pos.length; i += 3) {
          const w = Math.min(1, Math.max(0, (m.braco[i / 3] / 255 - 0.3) / 0.4));
          if (!w) continue;
          const a2 = ang * w,
            y = pos[i + 1] - yS,
            z = pos[i + 2] - zS;
          pos[i + 1] = yS + y * Math.cos(a2) - z * Math.sin(a2);
          pos[i + 2] = zS + y * Math.sin(a2) + z * Math.cos(a2);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        g.setAttribute(
          'braco',
          new THREE.BufferAttribute(
            new Float32Array(m.braco).map((v) => v / 255),
            1,
          ),
        );
        g.setIndex(new THREE.BufferAttribute(m.idx, 1));
        g.computeVertexNormals();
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
            .replace(
              '#include <common>',
              '#include <common>\nattribute float braco;varying vec3 vPo;varying float vBr;',
            )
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
        pele.customProgramCacheKey = () => 'sc3d-' + sx;
        const borda = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          vertexShader:
            'varying vec3 vN;varying vec3 vV;void main(){vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
          fragmentShader:
            'varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.-abs(dot(normalize(vN),vV)),3.);gl_FragColor=vec4(vec3(.27,.84,1.)*f*1.1,1.);}',
        });
        const corpo = new THREE.Group();
        const m2 = new THREE.Mesh(g, borda);
        m2.renderOrder = 2;
        corpo.add(new THREE.Mesh(g, pele), m2);
        scene.add(corpo);
        const aro = new THREE.Mesh(
          new THREE.TorusGeometry(0.42, 0.005, 8, 160),
          new THREE.MeshBasicMaterial({ color: 0x46d6ff }),
        );
        aro.rotation.x = Math.PI / 2;
        scene.add(aro);
        const base = new THREE.Mesh(
          new THREE.CircleGeometry(0.42, 96),
          new THREE.MeshBasicMaterial({ color: 0x123a8a, transparent: true, opacity: 0.55 }),
        );
        base.rotation.x = -Math.PI / 2;
        base.position.y = -0.002;
        scene.add(base);
        for (const [k, a] of [
          ['frente', 0],
          ['costas', Math.PI],
          ['esq', -Math.PI / 2],
          ['dir', Math.PI / 2],
        ]) {
          corpo.rotation.y = a;
          r.render(scene, cam);
          res[sx + '-' + k] = r.domElement.toDataURL('image/png');
        }
      }
      return res;
    },
    +(process.argv[2] || 0),
  );
  for (const [k, v] of Object.entries(out)) fs.writeFileSync(D + k + '.png', Buffer.from(v.split(',')[1], 'base64'));
  await b.close();
})();
