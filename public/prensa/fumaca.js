// Fumaça de chapa: fluido simulado em tempo real (método "stable fluids": advecção,
// vorticidade, divergência, pressão e gradiente) em WebGL puro, na linha do
// WebGL Fluid Simulation de Pavel Dobryakov (MIT). O vapor sobe do lanche e se
// mexe com o dedo ou o mouse.

const VERTEX = `
precision highp float;
attribute vec2 aPosition;
varying vec2 vUv;
varying vec2 vL;
varying vec2 vR;
varying vec2 vT;
varying vec2 vB;
uniform vec2 texelSize;
void main () {
  vUv = aPosition * 0.5 + 0.5;
  vL = vUv - vec2(texelSize.x, 0.0);
  vR = vUv + vec2(texelSize.x, 0.0);
  vT = vUv + vec2(0.0, texelSize.y);
  vB = vUv - vec2(0.0, texelSize.y);
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const HEAD = "precision highp float;\nprecision highp sampler2D;\nvarying vec2 vUv;\nvarying vec2 vL;\nvarying vec2 vR;\nvarying vec2 vT;\nvarying vec2 vB;\n";

const FRAGMENTS = {
  clear: `uniform sampler2D uTexture; uniform float value;
    void main () { gl_FragColor = value * texture2D(uTexture, vUv); }`,
  splat: `uniform sampler2D uTarget; uniform float aspectRatio; uniform vec3 color; uniform vec2 point; uniform float radius;
    void main () {
      vec2 p = vUv - point.xy;
      p.x *= aspectRatio;
      vec3 splat = exp(-dot(p, p) / radius) * color;
      gl_FragColor = vec4(texture2D(uTarget, vUv).xyz + splat, 1.0);
    }`,
  advection: `uniform sampler2D uVelocity; uniform sampler2D uSource; uniform sampler2D uDye;
    uniform vec2 texelSize; uniform vec2 dyeTexelSize; uniform float dt; uniform float dissipation; uniform float buoyancy;
    vec4 bilerp (sampler2D sam, vec2 uv, vec2 tsize) {
      vec2 st = uv / tsize - 0.5;
      vec2 iuv = floor(st);
      vec2 fuv = fract(st);
      vec4 a = texture2D(sam, (iuv + vec2(0.5, 0.5)) * tsize);
      vec4 b = texture2D(sam, (iuv + vec2(1.5, 0.5)) * tsize);
      vec4 c = texture2D(sam, (iuv + vec2(0.5, 1.5)) * tsize);
      vec4 d = texture2D(sam, (iuv + vec2(1.5, 1.5)) * tsize);
      return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
    }
    void main () {
    #ifdef MANUAL_FILTERING
      vec2 coord = vUv - dt * bilerp(uVelocity, vUv, texelSize).xy * texelSize;
      vec4 result = bilerp(uSource, coord, dyeTexelSize);
    #else
      vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
      vec4 result = texture2D(uSource, coord);
    #endif
      result /= 1.0 + dissipation * dt;
      // Vapor quente sobe: a densidade empurra a velocidade para cima.
      result.y += buoyancy * dt * texture2D(uDye, vUv).r;
      gl_FragColor = result;
    }`,
  divergence: `uniform sampler2D uVelocity;
    void main () {
      float L = texture2D(uVelocity, vL).x;
      float R = texture2D(uVelocity, vR).x;
      float T = texture2D(uVelocity, vT).y;
      float B = texture2D(uVelocity, vB).y;
      vec2 C = texture2D(uVelocity, vUv).xy;
      if (vL.x < 0.0) { L = -C.x; }
      if (vR.x > 1.0) { R = -C.x; }
      if (vT.y > 1.0) { T = -C.y; }
      if (vB.y < 0.0) { B = -C.y; }
      gl_FragColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
    }`,
  curl: `uniform sampler2D uVelocity;
    void main () {
      float L = texture2D(uVelocity, vL).y;
      float R = texture2D(uVelocity, vR).y;
      float T = texture2D(uVelocity, vT).x;
      float B = texture2D(uVelocity, vB).x;
      gl_FragColor = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
    }`,
  vorticity: `uniform sampler2D uVelocity; uniform sampler2D uCurl; uniform float curl; uniform float dt;
    void main () {
      float L = texture2D(uCurl, vL).x;
      float R = texture2D(uCurl, vR).x;
      float T = texture2D(uCurl, vT).x;
      float B = texture2D(uCurl, vB).x;
      float C = texture2D(uCurl, vUv).x;
      vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
      force /= length(force) + 0.0001;
      force *= curl * C;
      force.y *= -1.0;
      vec2 velocity = texture2D(uVelocity, vUv).xy + force * dt;
      velocity = min(max(velocity, -1000.0), 1000.0);
      gl_FragColor = vec4(velocity, 0.0, 1.0);
    }`,
  pressure: `uniform sampler2D uPressure; uniform sampler2D uDivergence;
    void main () {
      float L = texture2D(uPressure, vL).x;
      float R = texture2D(uPressure, vR).x;
      float T = texture2D(uPressure, vT).x;
      float B = texture2D(uPressure, vB).x;
      float divergence = texture2D(uDivergence, vUv).x;
      gl_FragColor = vec4((L + R + B + T - divergence) * 0.25, 0.0, 0.0, 1.0);
    }`,
  gradient: `uniform sampler2D uPressure; uniform sampler2D uVelocity;
    void main () {
      float L = texture2D(uPressure, vL).x;
      float R = texture2D(uPressure, vR).x;
      float T = texture2D(uPressure, vT).x;
      float B = texture2D(uPressure, vB).x;
      vec2 velocity = texture2D(uVelocity, vUv).xy;
      velocity.xy -= vec2(R - L, T - B);
      gl_FragColor = vec4(velocity, 0.0, 1.0);
    }`,
  // Densidade vira transparência: vapor claro e quente, pré-multiplicado para compor sobre a página.
  display: `uniform sampler2D uTexture; uniform float strength;
    void main () {
      float d = texture2D(uTexture, vUv).r;
      float a = clamp(d * strength, 0.0, 0.82);
      a *= smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.88, 1.0, vUv.x)) * (1.0 - smoothstep(0.8, 1.0, vUv.y));
      vec3 tint = mix(vec3(1.0, 0.86, 0.72), vec3(0.97, 0.95, 0.93), clamp(vUv.y * 1.5, 0.0, 1.0));
      gl_FragColor = vec4(tint * a, a);
    }`
};

function context(canvas, preserve) {
  const params = { alpha: true, depth: false, stencil: false, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: preserve };
  let gl = canvas.getContext("webgl2", params);
  const webgl2 = !!gl;
  if (!gl) gl = canvas.getContext("webgl", params);
  if (!gl) return null;
  let halfFloat = null;
  let linear;
  if (webgl2) {
    gl.getExtension("EXT_color_buffer_float");
    gl.getExtension("EXT_color_buffer_half_float");
    linear = true;
  } else {
    halfFloat = gl.getExtension("OES_texture_half_float");
    linear = !!gl.getExtension("OES_texture_half_float_linear");
  }
  const type = webgl2 ? gl.HALF_FLOAT : halfFloat && halfFloat.HALF_FLOAT_OES;
  if (!type) return null;
  const renders = (internal, format) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, 4, 4, 0, format, type, null);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fbo);
    gl.deleteTexture(texture);
    return ok;
  };
  const pick = (options) => {
    const found = options.find(([internal, format]) => renders(internal, format));
    return found && { internal: found[0], format: found[1] };
  };
  const rgba = webgl2 ? pick([[gl.RGBA16F, gl.RGBA]]) : pick([[gl.RGBA, gl.RGBA]]);
  const rg = webgl2 ? pick([[gl.RG16F, gl.RG], [gl.RGBA16F, gl.RGBA]]) : rgba;
  const r = webgl2 ? pick([[gl.R16F, gl.RED], [gl.RG16F, gl.RG], [gl.RGBA16F, gl.RGBA]]) : rgba;
  if (!rgba || !rg || !r) return null;
  return { gl, type, linear, formats: { rgba, rg, r } };
}

export function criarFumaca(canvas, { simulacao = 112, tinta = 320, iteracoes = 18, preservar = false } = {}) {
  const ctx = context(canvas, preservar);
  if (!ctx) return null;
  const { gl, type, linear, formats } = ctx;

  const compile = (kind, source) => {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  };
  const vertex = compile(gl.VERTEX_SHADER, VERTEX);
  const program = (name, defines = "") => {
    const p = gl.createProgram();
    gl.attachShader(p, vertex);
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, defines + HEAD + FRAGMENTS[name]));
    gl.bindAttribLocation(p, 0, "aPosition");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const uniforms = {};
    const count = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const { name: uniform } = gl.getActiveUniform(p, i);
      uniforms[uniform] = gl.getUniformLocation(p, uniform);
    }
    return { p, u: uniforms };
  };
  let programs;
  try {
    programs = Object.fromEntries(Object.keys(FRAGMENTS).map((name) => [name, program(name, name === "advection" && !linear ? "#define MANUAL_FILTERING\n" : "")]));
  } catch (error) {
    console.warn("Fumaça desligada:", error.message);
    return null;
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(0);

  const blit = (target) => {
    if (target) {
      gl.viewport(0, 0, target.width, target.height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    } else {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
  };
  const fbo = (width, height, { internal, format }, filter) => {
    gl.activeTexture(gl.TEXTURE0);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, width, height, 0, format, type, null);
    const buffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return {
      texture, fbo: buffer, width, height, tx: 1 / width, ty: 1 / height,
      attach(unit) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture); return unit; },
      dispose() { gl.deleteTexture(texture); gl.deleteFramebuffer(buffer); }
    };
  };
  const double = (width, height, format, filter) => {
    let read = fbo(width, height, format, filter);
    let write = fbo(width, height, format, filter);
    return {
      width, height, tx: read.tx, ty: read.ty,
      get read() { return read; },
      get write() { return write; },
      swap() { [read, write] = [write, read]; },
      dispose() { read.dispose(); write.dispose(); }
    };
  };

  let aspect = 1;
  let velocity, dye, pressure, divergence, curl;
  const filter = linear ? gl.LINEAR : gl.NEAREST;
  const grid = (resolution) => {
    const ratio = Math.max(aspect, 1 / aspect);
    const min = Math.round(resolution);
    const max = Math.round(resolution * ratio);
    return aspect >= 1 ? [max, min] : [min, max];
  };
  const allocate = () => {
    [velocity, dye, pressure, divergence, curl].forEach((item) => item?.dispose());
    const [sw, sh] = grid(simulacao);
    const [dw, dh] = grid(tinta);
    velocity = double(sw, sh, formats.rg, filter);
    dye = double(dw, dh, formats.r, filter);
    pressure = double(sw, sh, formats.r, gl.NEAREST);
    divergence = fbo(sw, sh, formats.r, gl.NEAREST);
    curl = fbo(sw, sh, formats.r, gl.NEAREST);
  };

  const use = (name) => {
    const prog = programs[name];
    gl.useProgram(prog.p);
    return prog.u;
  };

  const resize = () => {
    const width = Math.max(1, Math.round(canvas.clientWidth * Math.min(1, devicePixelRatio || 1)));
    const height = Math.max(1, Math.round(canvas.clientHeight * Math.min(1, devicePixelRatio || 1)));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const next = width / height;
    if (!velocity || Math.abs(next - aspect) > 0.02) {
      aspect = next;
      allocate();
    }
  };

  // x, y em 0..1 (y para cima); dx, dy em células da simulação por segundo.
  const splat = (x, y, dx, dy, amount, radius = 0.0035) => {
    gl.disable(gl.BLEND);
    let u = use("splat");
    gl.uniform1i(u.uTarget, velocity.read.attach(0));
    gl.uniform1f(u.aspectRatio, aspect);
    gl.uniform2f(u.point, x, y);
    gl.uniform3f(u.color, dx, dy, 0);
    gl.uniform1f(u.radius, radius * (aspect > 1 ? aspect : 1));
    blit(velocity.write);
    velocity.swap();
    u = use("splat");
    gl.uniform1i(u.uTarget, dye.read.attach(0));
    gl.uniform3f(u.color, amount, amount, amount);
    blit(dye.write);
    dye.swap();
  };

  const step = (dt) => {
    gl.disable(gl.BLEND);
    let u = use("curl");
    gl.uniform2f(u.texelSize, velocity.tx, velocity.ty);
    gl.uniform1i(u.uVelocity, velocity.read.attach(0));
    blit(curl);

    u = use("vorticity");
    gl.uniform2f(u.texelSize, velocity.tx, velocity.ty);
    gl.uniform1i(u.uVelocity, velocity.read.attach(0));
    gl.uniform1i(u.uCurl, curl.attach(1));
    gl.uniform1f(u.curl, 22);
    gl.uniform1f(u.dt, dt);
    blit(velocity.write);
    velocity.swap();

    u = use("divergence");
    gl.uniform2f(u.texelSize, velocity.tx, velocity.ty);
    gl.uniform1i(u.uVelocity, velocity.read.attach(0));
    blit(divergence);

    u = use("clear");
    gl.uniform1i(u.uTexture, pressure.read.attach(0));
    gl.uniform1f(u.value, 0.8);
    blit(pressure.write);
    pressure.swap();

    u = use("pressure");
    gl.uniform2f(u.texelSize, velocity.tx, velocity.ty);
    gl.uniform1i(u.uDivergence, divergence.attach(0));
    for (let i = 0; i < iteracoes; i++) {
      gl.uniform1i(u.uPressure, pressure.read.attach(1));
      blit(pressure.write);
      pressure.swap();
    }

    u = use("gradient");
    gl.uniform2f(u.texelSize, velocity.tx, velocity.ty);
    gl.uniform1i(u.uPressure, pressure.read.attach(0));
    gl.uniform1i(u.uVelocity, velocity.read.attach(1));
    blit(velocity.write);
    velocity.swap();

    u = use("advection");
    gl.uniform2f(u.texelSize, velocity.tx, velocity.ty);
    gl.uniform2f(u.dyeTexelSize, velocity.tx, velocity.ty);
    const v = velocity.read.attach(0);
    gl.uniform1i(u.uVelocity, v);
    gl.uniform1i(u.uSource, v);
    gl.uniform1i(u.uDye, dye.read.attach(1));
    gl.uniform1f(u.dt, dt);
    gl.uniform1f(u.dissipation, 0.25);
    gl.uniform1f(u.buoyancy, 26);
    blit(velocity.write);
    velocity.swap();

    gl.uniform2f(u.dyeTexelSize, dye.tx, dye.ty);
    gl.uniform1i(u.uVelocity, velocity.read.attach(0));
    gl.uniform1i(u.uSource, dye.read.attach(1));
    gl.uniform1i(u.uDye, dye.read.attach(1));
    gl.uniform1f(u.dissipation, 0.75);
    gl.uniform1f(u.buoyancy, 0);
    blit(dye.write);
    dye.swap();
  };

  const render = (strength = 1) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const u = use("display");
    gl.uniform1i(u.uTexture, dye.read.attach(0));
    gl.uniform1f(u.strength, strength);
    blit(null);
  };

  resize();
  return { resize, splat, step, render, get aspect() { return aspect; } };
}
