import type { SectionMesh } from '../../core/world/mesh.ts';

type Tile = { vao: WebGLVertexArrayObject; buffer: WebGLBuffer; count: number; opaque: number; origin: number[]; bounds: number[] };

const VERTEX = `layout(location=0) in vec3 pos;
layout(location=1) in vec2 uv;
layout(location=2) in vec3 material;
uniform mat4 view;
uniform vec3 origin;
uniform vec2 scale;
out vec2 tex;
flat out int layer;
out vec3 color;
const vec3 tints[6]=vec3[](vec3(255),vec3(145,189,89),vec3(119,171,47),vec3(128,167,85),vec3(97,153,97),vec3(63,118,228));
void main(){
	vec4 p=view*vec4(origin+pos/256.,1.);
	gl_Position=vec4(p.xy*scale,-1.0004*p.z-.20004,-p.z);
	tex=uv/256.; layer=int(material.x); color=tints[int(material.y)]*material.z/65025.;
}`;

const FRAGMENT = `precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray blocks;
in vec2 tex; flat in int layer; in vec3 color;
out vec4 frag;
void main(){
	vec4 pixel=texture(blocks,vec3(tex,float(layer)));
	if(pixel.a<.1) discard;
	frag=vec4(pixel.rgb*color,pixel.a);
}`;

// Players (NPCs) with their skin: 6 floats a vertex (x y z in blocks, u v in 0..1, shade), same projection as the blocks.
const FIGURE_VERTEX = `layout(location=0) in vec3 pos;
layout(location=1) in vec2 uv;
layout(location=2) in float shade;
uniform mat4 view;
uniform vec2 scale;
out vec2 tex;
out float light;
void main(){
	vec4 p=view*vec4(pos,1.);
	gl_Position=vec4(p.xy*scale,-1.0004*p.z-.20004,-p.z);
	tex=uv; light=shade;
}`;

const FIGURE_FRAGMENT = `precision highp float;
uniform sampler2D skin;
in vec2 tex; in float light;
out vec4 frag;
void main(){
	vec4 pixel=texture(skin,tex);
	if(pixel.a<.1) discard;
	frag=vec4(pixel.rgb*light,1.);
}`;

export type Figure = { vertices: Float32Array; rgba: Uint8Array };
type DrawnFigure = { vao: WebGLVertexArrayObject; buffer: WebGLBuffer; texture: WebGLTexture; count: number };

// vertex attributes: location, components, byte offset (16-byte vertices)
const ATTRIBUTES = [
	[0, 3, 0],
	[1, 2, 6],
	[2, 3, 10],
];

export function worldRenderer(canvas: HTMLCanvasElement) {
	const context = canvas.getContext('webgl2', { alpha: false, antialias: false });
	if (!context) {
		throw new Error('WebGL2 unavailable');
	}
	const gl: WebGL2RenderingContext = context;
	const maxLayers = gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS) as number;
	const link = (vertex: string, fragment: string) => {
		const p = gl.createProgram()!;
		for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
			const s = gl.createShader(type)!;
			gl.shaderSource(s, '#version 300 es\n' + source);
			gl.compileShader(s);
			if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
				throw new Error(gl.getShaderInfoLog(s) ?? 'Shader compilation failed');
			}
			gl.attachShader(p, s);
			gl.deleteShader(s);
		}
		gl.linkProgram(p);
		if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
			throw new Error(gl.getProgramInfoLog(p) ?? 'Program link failed');
		}
		return p;
	};
	const program = link(VERTEX, FRAGMENT);
	const figureProgram = link(FIGURE_VERTEX, FIGURE_FRAGMENT);
	const figureView = gl.getUniformLocation(figureProgram, 'view');
	const figureScale = gl.getUniformLocation(figureProgram, 'scale');
	gl.useProgram(figureProgram);
	gl.uniform1i(gl.getUniformLocation(figureProgram, 'skin'), 1);
	gl.useProgram(program);
	const view = gl.getUniformLocation(program, 'view');
	const origin = gl.getUniformLocation(program, 'origin');
	const scale = gl.getUniformLocation(program, 'scale');
	gl.enable(gl.DEPTH_TEST);
	gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

	let texture: WebGLTexture | undefined;
	const tiles = new Map<string, Tile>();
	let figures: DrawnFigure[] = [];
	const dropFigures = () => {
		for (const f of figures) {
			gl.deleteVertexArray(f.vao);
			gl.deleteBuffer(f.buffer);
			gl.deleteTexture(f.texture);
		}
		figures = [];
	};
	const indices = gl.createBuffer()!;
	let capacity = 0;

	const free = (tile: Tile) => {
		gl.deleteVertexArray(tile.vao);
		gl.deleteBuffer(tile.buffer);
	};
	const clear = () => {
		for (const tile of tiles.values()) {
			free(tile);
		}
		tiles.clear();
	};

	// one shared index buffer of quads (two triangles each), grown on demand
	function reserve(quads: number) {
		if (quads <= capacity) {
			return;
		}
		capacity = Math.max(quads, capacity * 2, 16384);
		const data = new Uint32Array(capacity * 6);
		for (let q = 0, v = 0; q < capacity; q++, v += 4) {
			data.set([v, v + 1, v + 2, v, v + 2, v + 3], q * 6);
		}
		gl.bindVertexArray(null);
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data, gl.STATIC_DRAW);
		for (const tile of tiles.values()) {
			gl.bindVertexArray(tile.vao);
			gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
		}
		gl.bindVertexArray(null);
	}

	return {
		clear,
		size: () => tiles.size,
		remove(key: string) {
			const tile = tiles.get(key);
			if (tile) {
				free(tile);
				tiles.delete(key);
			}
		},
		texture(pixels: Uint8Array) {
			const layers = pixels.length / 1024;
			if (layers > maxLayers) {
				throw new Error(`${layers} block textures, this GPU holds ${maxLayers}`);
			}
			if (texture) {
				gl.deleteTexture(texture);
			}
			texture = gl.createTexture()!;
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
			gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 5, gl.RGBA8, 16, 16, layers);
			gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, 16, 16, layers, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
			gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_LINEAR);
			gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
			gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
		},
		add(mesh: SectionMesh) {
			const key = mesh.origin.join(',');
			const old = tiles.get(key);
			if (old) {
				free(old);
			}
			reserve(mesh.quads);
			const vao = gl.createVertexArray()!;
			const buffer = gl.createBuffer()!;
			gl.bindVertexArray(vao);
			gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
			gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
			for (const [loc, size, offset] of ATTRIBUTES) {
				gl.enableVertexAttribArray(loc);
				gl.vertexAttribPointer(loc, size, gl.SHORT, false, 16, offset);
			}
			gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
			gl.bindVertexArray(null);
			tiles.set(key, { vao, buffer, count: mesh.quads * 6, opaque: mesh.opaqueQuads * 6, origin: mesh.origin, bounds: mesh.bounds });
		},
		// replaces every figure: there are few, and they only change when an NPC moves or changes skin
		figures(list: Figure[]) {
			dropFigures();
			reserve(Math.max(...list.map((f) => f.vertices.length / 24), 0));
			gl.activeTexture(gl.TEXTURE1);
			for (const f of list) {
				const vao = gl.createVertexArray()!;
				const buffer = gl.createBuffer()!;
				gl.bindVertexArray(vao);
				gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
				gl.bufferData(gl.ARRAY_BUFFER, f.vertices, gl.STATIC_DRAW);
				for (const [loc, size, offset] of [[0, 3, 0], [1, 2, 12], [2, 1, 20]]) {
					gl.enableVertexAttribArray(loc);
					gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 24, offset);
				}
				gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
				gl.bindVertexArray(null);
				const t = gl.createTexture()!;
				gl.bindTexture(gl.TEXTURE_2D, t);
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, f.rgba);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
				figures.push({ vao, buffer, texture: t, count: (f.vertices.length / 24) * 6 });
			}
			gl.activeTexture(gl.TEXTURE0);
		},
		background(r: number, g: number, b: number) {
			gl.clearColor(r / 255, g / 255, b / 255, 1);
		},
		draw(matrix: Float32Array) {
			gl.viewport(0, 0, canvas.width, canvas.height);
			gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
			const sy = 1 / Math.tan((35 * Math.PI) / 180);
			const sx = (sy * canvas.height) / canvas.width;
			gl.uniformMatrix4fv(view, false, matrix);
			gl.uniform2f(scale, sx, sy);
			const planes = [
				[sx, 0, -1, 0],
				[-sx, 0, -1, 0],
				[0, sy, -1, 0],
				[0, -sy, -1, 0],
				[0, 0, -1, -0.1],
				[0, 0, 1, 500],
			].map(([a, b, c, d]) => [0, 4, 8, 12].map((i) => a * matrix[i] + b * matrix[i + 1] + c * matrix[i + 2] + (i === 12 ? d : 0)));
			const water: Tile[] = [];
			for (const t of tiles.values()) {
				const outside = planes.some(([a, b, c, d]) => a * t.bounds[a < 0 ? 0 : 3] + b * t.bounds[b < 0 ? 1 : 4] + c * t.bounds[c < 0 ? 2 : 5] + d < 0);
				if (outside) {
					continue;
				}
				gl.bindVertexArray(t.vao);
				gl.uniform3fv(origin, t.origin);
				gl.drawElements(gl.TRIANGLES, t.opaque, gl.UNSIGNED_INT, 0);
				if (t.count > t.opaque) {
					water.push(t);
				}
			}
			if (figures.length) {
				gl.useProgram(figureProgram);
				gl.uniformMatrix4fv(figureView, false, matrix);
				gl.uniform2f(figureScale, sx, sy);
				gl.activeTexture(gl.TEXTURE1);
				for (const f of figures) {
					gl.bindTexture(gl.TEXTURE_2D, f.texture);
					gl.bindVertexArray(f.vao);
					gl.drawElements(gl.TRIANGLES, f.count, gl.UNSIGNED_INT, 0);
				}
				gl.activeTexture(gl.TEXTURE0);
				gl.useProgram(program);
			}
			const depth = (t: Tile) => matrix[2] * t.origin[0] + matrix[6] * t.origin[1] + matrix[10] * t.origin[2];
			water.sort((a, b) => depth(a) - depth(b));
			gl.enable(gl.BLEND);
			gl.depthMask(false);
			for (const t of water) {
				gl.bindVertexArray(t.vao);
				gl.uniform3fv(origin, t.origin);
				gl.drawElements(gl.TRIANGLES, t.count - t.opaque, gl.UNSIGNED_INT, t.opaque * 4);
			}
			gl.depthMask(true);
			gl.disable(gl.BLEND);
		},
		dispose() {
			clear();
			dropFigures();
			gl.deleteProgram(figureProgram);
			gl.deleteBuffer(indices);
			if (texture) {
				gl.deleteTexture(texture);
			}
			gl.deleteProgram(program);
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		},
	};
}
