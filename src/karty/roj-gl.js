// Punkty roju na karcie graficznej. Procesor liczy, gdzie punkt stoi i jak świeci, a karta kładzie je wszystkie jednym poleceniem; wcześniej
// każda klatka układała kilkanaście tysięcy kwadratów i trójkątów w ścieżki rysunku. Kształt i barwa są te same co w ścieżkach, a światło
// punktów się dodaje, także dwóch jednakowych, które ścieżka zlewała w jeden. Kwadrat to kropka, a trójkąt
// sam obrys grubości jednego piksela strony. Gotowy obraz idzie na płótno roju. Bez WebGL albo gdy karta zabierze kontekst, `roj` jest nieczynny i rysują dawne ścieżki.
const VS = 'attribute vec2 aP; attribute vec2 aK; attribute vec4 aC; uniform vec2 uR; uniform mediump float uD; varying vec4 vC; varying vec3 vK; varying float vS;'
  + 'void main(){ gl_Position = vec4(aP.x / uR.x * 2.0 - 1.0, 1.0 - aP.y / uR.y * 2.0, 0.0, 1.0); vC = aC; float h = aK.x < 0.0 ? -aK.x : aK.x + 1.0; vS = ceil(h * uD * 2.0 + 2.0); gl_PointSize = vS; vK = vec3(aK.x * uD, cos(aK.y), sin(aK.y)); }';
const FS = 'precision mediump float; uniform mediump float uD; varying vec4 vC; varying vec3 vK; varying float vS;'
  + 'void main(){ vec2 q = (gl_PointCoord - 0.5) * vS; float a; if (vK.x < 0.0) { vec2 b = clamp(-vK.x + 0.5 - abs(q), 0.0, 1.0); a = b.x * b.y; }'
  + ' else { vec2 u = vec2(q.x * vK.y + q.y * vK.z, q.y * vK.y - q.x * vK.z); float d = max(-u.x, 0.5 * u.x + 0.8660254 * abs(u.y)) - 0.5 * vK.x; a = clamp(0.5 * uD + 0.5 - abs(d), 0.0, 1.0); }'
  + ' a *= vC.a; gl_FragColor = vec4(vC.rgb * a, a); }';

export function rojGL() {
  const cv = document.createElement('canvas');
  let gl = null, prog, buf, uR, uD, ile = 0, max = 24000, F = new Float32Array(max * 5), C = new Uint32Array(F.buffer);
  const start = () => {
    try {
      gl = cv.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, failIfMajorPerformanceCaveat: true });
      if (!gl) return;
      const sh = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); return h; };
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return; }
      gl.useProgram(prog); buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      [['aP', 2, gl.FLOAT, false, 0], ['aK', 2, gl.FLOAT, false, 8], ['aC', 4, gl.UNSIGNED_BYTE, true, 16]].forEach(([n, w, t, z, o]) => { const l = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, w, t, z, 20, o); });
      uR = gl.getUniformLocation(prog, 'uR'); uD = gl.getUniformLocation(prog, 'uD');
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    } catch (e) { gl = null; }
  };
  start();
  let czynny = !!gl;
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); czynny = false; });
  cv.addEventListener('webglcontextrestored', () => { start(); czynny = !!gl; });
  const roj = {
    get jest() { return czynny && !gl.isContextLost(); },
    od() { ile = 0; },
    // r ujemne: kwadrat o połowie boku −r; dodatnie: obrys trójkąta o promieniu r obrócony o ang. Barwa i jasność w tych samych stopniach co w ścieżkach
    punkt(x, y, r, ang, k) {
      if (ile === max) { max *= 2; const G = new Float32Array(max * 5); G.set(F); F = G; C = new Uint32Array(F.buffer); }
      const o = ile++ * 5; F[o] = x; F[o + 1] = y; F[o + 2] = r; F[o + 3] = ang;
      C[o + 4] = ((((k & 31) * 255 / 31 + 0.5) | 0) << 24 | ((k >> 5 & 31) << 3 | 4) << 16 | ((k >> 10 & 31) << 3 | 4) << 8 | ((k >> 15 & 31) << 3 | 4)) >>> 0;
    },
    rysuj(g, W, H, D, w, h) {
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (!ile) return;
      gl.uniform2f(uR, w / D, h / D); gl.uniform1f(uD, D);
      gl.bufferData(gl.ARRAY_BUFFER, F.subarray(0, ile * 5), gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS, 0, ile);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(cv, 0, 0); g.restore();   // piksel w piksel
    },
  };
  return roj;
}
