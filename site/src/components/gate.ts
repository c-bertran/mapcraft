import model from './gate.bin?url';
import { withKnight } from './knight';

// The camera stays in the positive octant, so only three faces per block are visible.
const vertex = `#version 300 es
layout(location=0) in vec3 origin;
layout(location=1) in vec3 size;
layout(location=2) in vec4 paint;
uniform float time;
uniform vec2 orbit;
uniform vec3 walk;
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
  if (kind >= 11) {
    tint *= light;
    if (kind > 11) {
      bool arm = kind >= 14;
      float pivot = arm ? 1.93 : 1.06;
      float angle = walk.y * (arm ? -.48 : .45) * (kind % 2 == 0 ? 1. : -1.);
      float c = cos(angle), s = sin(angle);
      position.yz = mat2(c,s,-s,c) * (position.yz - vec2(pivot,0.)) + vec2(pivot,0.);
    }
    position *= walk.z;
    position.y += .02 + .06 * abs(walk.y);
    position.z += walk.x;
  }
  float yaw = orbit.x;
  float tilt = orbit.y;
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

function chime(audio: AudioContext, frequency: number) {
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  const now = audio.currentTime;
  tone.frequency.value = frequency;
  volume.gain.setValueAtTime(0, now);
  volume.gain.linearRampToValueAtTime(.055, now + .015);
  volume.gain.exponentialRampToValueAtTime(.0001, now + .65);
  tone.connect(volume).connect(audio.destination);
  tone.start(now);
  tone.stop(now + .66);
}

export async function animateGate(canvas: HTMLCanvasElement, button: HTMLButtonElement) {
  const gl = canvas.getContext('webgl2', { antialias: true });
  if (!gl) return;
  const response = await fetch(model);
  if (!response.ok) return;
  const terrain = await response.arrayBuffer();
  if (!terrain.byteLength || terrain.byteLength % 16) return;
  const blocks = withKnight(terrain);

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
  const walk = gl.getUniformLocation(program, 'walk');
  const figure = canvas.closest('figure')!;
  const overhead = figure.querySelector<HTMLElement>('.overhead')!;
  const bubble = overhead.querySelector<HTMLElement>('.speech')!;
  const notes = overhead.querySelectorAll<SVGElement>('.note');
  const sound = figure.querySelector<HTMLButtonElement>('.sound')!;
  let audio: AudioContext | undefined;
  sound.hidden = !window.AudioContext;
  sound.onclick = () => {
    if (audio) {
      void audio.close();
      audio = undefined;
    } else {
      audio = new AudioContext();
    }
    sound.setAttribute('aria-pressed', String(!!audio));
  };
  const nodes = figure.querySelectorAll('figcaption a');
  const wires = figure.querySelectorAll<HTMLElement>('.wire');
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
    const dt = Math.min(now - last, 60) / 1000;
    elapsed += dt;
    last = now;
    x += (targetX - x) * .12;
    y += (targetY - y) * .12;
    const speed = 1.25;
    const distance = speed * (elapsed % 8.5);
    const z = distance - 3;
    const stride = Math.sin(distance * Math.PI);
    const scale = Math.max(0, Math.min(1, (7 - z) / 1.4));
    // Seconds since crossing the zone's front edge at z = -1.
    const event = (z + 1) / speed;
    const yaw = .60 + .24 * Math.sin(elapsed * .39) + x;
    const tilt = .52 + .036 * Math.sin(elapsed * .62) + y;
    gl.uniform1f(time, elapsed);
    gl.uniform2f(orbit, yaw, tilt);
    gl.uniform3f(walk, z, stride, scale);
    nodes.forEach((node, i) => {
      node.classList.toggle('lit', event >= i * 1.2 && event < 6);
      node.classList.toggle('active', event >= i * 1.2 && event < i * 1.2 + 1.2);
    });
    wires.forEach((wire, i) => {
      const progress = event < 6 ? Math.max(0, Math.min(1, (event - i * 1.2 - .45) / .75)) : 0;
      wire.style.setProperty('--progress', String(progress));
    });
    const music = event - 2.4;
    overhead.hidden = event < 1.2 || music >= 2.6;
    if (!overhead.hidden) {
      bubble.hidden = music >= 0;
      const up = 3.7 * Math.cos(tilt) - z * Math.cos(yaw) * Math.sin(tilt);
      overhead.style.left = (50 - z * Math.sin(yaw) * 50 / 13.6) + '%';
      overhead.style.top = (0.5 - (up - .75) / 23.8) * canvas.clientHeight + 'px';
      notes.forEach((note, i) => {
        const age = music - i * .42;
        if (audio && age >= 0 && age < dt) chime(audio, [523.25, 659.25, 783.99][i]);
        const drift = (i - 1) * (12 + age * 16) + 5 * Math.sin(age * 5);
        note.style.opacity = String(Math.max(0, Math.min(1, age * 8, (1.75 - age) * 2)));
        note.style.transform = `translate(calc(-50% + ${drift}px), calc(-100% - ${10 + age * 38}px)) rotate(${drift * .45}deg)`;
      });
    }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 18, blocks.byteLength / 16);
    if (!canvas.classList.contains('ready')) canvas.classList.add('ready');
  };
  function update() {
    cancelAnimationFrame(frame);
    button.setAttribute('aria-label', paused ? button.dataset.play! : button.dataset.pause!);
    button.classList.toggle('paused', paused);
    if (visible && !paused) {
      if (audio?.state === 'suspended') void audio.resume();
      frame = requestAnimationFrame(draw);
    } else if (audio?.state === 'running') {
      void audio.suspend();
    }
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
    overhead.hidden = true;
    sound.hidden = true;
    void audio?.close();
    nodes.forEach(node => node.classList.remove('lit', 'active'));
    wires.forEach(wire => wire.style.removeProperty('--progress'));
    button.hidden = true;
  });
}
