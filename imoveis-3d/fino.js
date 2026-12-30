// Imagem fina: quando a câmera para, soma várias versões da cena com a luz vindo de cada ponto do céu.
// O resultado tem sombra macia, canto escurecido e contorno liso. Volta ao desenho normal ao primeiro toque.
import * as THREE from 'three';
export function criarFino(R, cena, cam, { luz, volta }) {
  const N = 48, op = { type: THREE.HalfFloatType, depthBuffer: true, samples: 0 }, A = new THREE.WebGLRenderTarget(4, 4, op), S = new THREE.WebGLRenderTarget(4, 4, { ...op, depthBuffer: false }), P = new THREE.WebGLRenderTarget(4, 4, { ...op, samples: 4 }), tam = new THREE.Vector2();
  const pode = !!(R.extensions.get('EXT_color_buffer_float') || R.extensions.get('EXT_color_buffer_half_float')), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), ce = new THREE.Scene(); ce.add(q); q.frustumCulled = false;
  const vs = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', base = { depthTest: false, depthWrite: false, vertexShader: vs };
  const soma = new THREE.ShaderMaterial({ ...base, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: { value: A.texture }, k: { value: 1 } }, fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform float k; void main(){ gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(12.)),k); }' });
  const fim = new THREE.ShaderMaterial({ ...base, uniforms: { a: { value: P.texture }, b: { value: S.texture }, k: { value: 0 } }, fragmentShader: 'varying vec2 u; uniform sampler2D a,b; uniform float k; void main(){ gl_FragColor=vec4(mix(texture2D(a,u).rgb,texture2D(b,u).rgb,k),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const passa = (m, alvo) => { q.material = m; R.setRenderTarget(alvo); const s = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false; R.render(ce, oc); R.shadowMap.needsUpdate = s; }; let n = -1, lento = 0, t0 = 0, espera = 0;
  const ac = R.autoClear;
  function amostra(i) {
    const v = cam.view, ox = v?.enabled ? v.offsetX : 0, oy = v?.enabled ? v.offsetY : 0, tinha = !!v?.enabled, w = tinha ? v.fullWidth : tam.x, h = tinha ? v.fullHeight : tam.y, px = w / tam.x;
    cam.setViewOffset(w, h, ox + (((i * .7548777) % 1) - .5) * px, oy + (((i * .5698403) % 1) - .5) * px, w, h);
    luz((i * 29) % N, N); R.setRenderTarget(A); R.render(cena, cam); tinha ? cam.setViewOffset(w, h, ox, oy, w, h) : cam.clearViewOffset();
    soma.uniforms.k.value = 1 / (i + 1); R.autoClear = false; passa(soma, S); R.autoClear = ac;
  }
  const mede = () => { R.getDrawingBufferSize(tam); for (const t of [A, S, P]) if (t.width !== tam.x || t.height !== tam.y) t.setSize(tam.x, tam.y); };
  const mostra = (k) => { fim.uniforms.k.value = k; passa(fim, null); };
  return {
    segura(n) { espera = Math.max(espera, n); },
    zera() { if (n > 0) volta(); n = -1; espera = Math.max(espera, 10); }, get n() { return n; },
    passo() { if (!pode || lento > 5 || n >= N || espera-- > 0) return; const t = performance.now(); if (n > 1 && n < 12) lento += t - t0 > 220 ? 1 : 0; t0 = t; // aparelho lento fica no desenho normal
      if (n < 0) { mede(); R.setRenderTarget(P); R.render(cena, cam); n = 0; R.setRenderTarget(null); return; }
      amostra(n++); mostra(THREE.MathUtils.smoothstep(n, 6, 30)); if (n >= N) volta(); if (lento > 5) { volta(); R.setRenderTarget(null); R.render(cena, cam); } },
    agora(m = N) { if (!pode) return R.render(cena, cam); mede(); for (let i = 0; i < N; i += N / m) amostra(Math.round(i * m / N)); mostra(1); volta(); n = -1; } };
}
