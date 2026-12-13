import model from './gate.bin?url';

// The camera stays in the positive octant, so only three faces per block are visible.
const vertex = `#version 300 es
layout(location=0) in vec3 origin;
layout(location=1) in vec3 size;
layout(location=2) in vec4 paint;
uniform float time;
uniform vec2 orbit;
out vec3 position;
flat out vec3 tint;
flat out int kind;
const int corners[18] = int[](1,5,7,1,7,3, 4,5,7,4,7,6, 2,3,7,2,7,6);
void main() {
  int index = corners[gl_VertexID];
  vec3 corner = vec3(ivec3(index) >> ivec3(0,1,2) & ivec3(1));
  position = (origin + corner * size) / 256.;
  kind = int(paint.a);
  float light = gl_VertexID < 6 ? .65 : gl_VertexID < 12 ? .89 : 1.1;
  tint = paint.rgb / 255. * (kind >= 8 ? 1. : light);
  if (kind == 9) {
    float life = fract(origin.y / 1536. + time * .24);
    position.y = life * 6.;
    position.x += .3 * sin(time * 1.4 + origin.y);
    position.z += life * life;
    tint *= .8 + .5 * sin(life * 3.14);
  }
  float yaw = .60 + .24 * sin(time * .39) + orbit.x;
  float tilt = .52 + .036 * sin(time * .62) + orbit.y;
  vec2 facing = vec2(sin(yaw), cos(yaw));
  float depth = dot(position.xz, facing);
  float right = dot(position.xz, vec2(facing.y, -facing.x));
  float up = position.y * cos(tilt) - depth * sin(tilt);
  gl_Position = vec4(right / 13.6, (up - .75) / 11.9,
    -(depth * cos(tilt) + position.y * sin(tilt)) / 24., 1.);
}`;

const fragment = `#version 300 es
precision highp float;
uniform float time;
in vec3 position;
flat in vec3 tint;
flat in int kind;
out vec4 color;
void main() {
  vec3 rgb = tint;
  vec3 pixel = floor(position * 8.);
  if (kind == 8) {
    vec2 p = pixel.xy / 8. - vec2(0., 3.);
    float wave = sin(6. * length(p) - 3. * time + atan(p.y, p.x + .001) * 2.);
    rgb += vec3(.32, .20, .22) * pow(.5 + .5 * wave, 3.);
  } else if (kind == 6 || kind == 7) {
    float flow = kind == 6 ? pixel.z : -pixel.y;
    float stream = floor(pixel.x * .5);
    float ripple = sin(flow * .54 - time * (kind == 6 ? 3. : 9.) + 2. * sin(stream * 2.3));
    rgb += vec3(.32,.23,.16) * smoothstep(.87,1.,ripple);
  } else if (kind == 10) {
    rgb += .12 * sin(time * 2. - position.y);
  } else if (kind > 0 && kind < 6) {
    float grain = fract(dot(fract(pixel * .1031), pixel.yzx + 33.33));
    if (grain < .12) rgb *= .84 + grain * 2.8;
  }
  color = vec4(rgb, 1.);
}`;

export async function animateGate(canvas: HTMLCanvasElement, button: HTMLButtonElement) {
  const gl = canvas.getContext('webgl2', { antialias: true });
  if (!gl) return;
  const response = await fetch(model);
  if (!response.ok) return;
  const blocks = await response.arrayBuffer();
  if (!blocks.byteLength || blocks.byteLength % 16) return;

  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program) || 'WebGL');
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, blocks, gl.STATIC_DRAW);
  // Each instance packs XYZ and dimensions in 1/256 blocks, then RGB and material.
  gl.vertexAttribPointer(0, 3, gl.SHORT, false, 16, 0);
  gl.vertexAttribPointer(1, 3, gl.SHORT, false, 16, 6);
  gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, false, 16, 12);
  for (const index of [0, 1, 2]) {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribDivisor(index, 1);
  }
  const time = gl.getUniformLocation(program, 'time');
  const orbit = gl.getUniformLocation(program, 'orbit');
  let x = 0, y = 0, targetX = 0, targetY = 0;
  canvas.onpointermove = (event) => {
    targetX = (event.offsetX / canvas.clientWidth - .5) * .44;
    targetY = (.5 - event.offsetY / canvas.clientHeight) * .18;
  };
  canvas.onpointerleave = () => { targetX = targetY = 0; };

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false, paused = motion.matches;
  let frame = 0, last = 0, elapsed = 0;
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    if (now - last < 32) return;
    elapsed += Math.min(now - last, 60) / 1000;
    last = now;
    x += (targetX - x) * .12;
    y += (targetY - y) * .12;
    gl.uniform1f(time, elapsed);
    gl.uniform2f(orbit, x, y);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 18, blocks.byteLength / 16);
    if (!canvas.classList.contains('ready')) canvas.classList.add('ready');
  };
  function update() {
    cancelAnimationFrame(frame);
    button.setAttribute('aria-label', paused ? button.dataset.play! : button.dataset.pause!);
    button.classList.toggle('paused', paused);
    if (visible && !paused) frame = requestAnimationFrame(draw);
  }
  const followMotion = () => { paused = motion.matches; update(); };
  motion.addEventListener('change', followMotion);
  const resize = new ResizeObserver(() => {
    const width = Math.min(1200, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2)));
    if (!width || width === canvas.width || paused) return;
    canvas.width = width;
    canvas.height = Math.round(width * 7 / 8);
    gl.viewport(0, 0, canvas.width, canvas.height);
  });
  resize.observe(canvas);
  update();
  button.hidden = false;
  button.onclick = () => { paused = !paused; update(); };
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
  observer.observe(canvas);
  canvas.addEventListener('webglcontextlost', () => {
    motion.removeEventListener('change', followMotion);
    resize.disconnect();
    observer.disconnect();
    cancelAnimationFrame(frame);
    canvas.classList.remove('ready');
    button.hidden = true;
  });
}
