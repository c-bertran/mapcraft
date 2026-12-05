import type { SectionMesh } from '../../../core/world/mesh.ts';

type Tile = { vao: WebGLVertexArrayObject; buffer: WebGLBuffer; count: number; opaque: number; origin: number[]; bounds: number[] };

export function worldRenderer(canvas: HTMLCanvasElement) {
	const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
	if (!gl) throw new Error('WebGL2 unavailable');
	const maxLayers = gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS) as number;
	const program = gl.createProgram()!;
	function shader(type: number, source: string) {
		const s = gl!.createShader(type)!;
		gl!.shaderSource(s, '#version 300 es\n' + source);
		gl!.compileShader(s);
		if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS)) throw new Error(gl!.getShaderInfoLog(s) ?? 'Shader compilation failed');
		gl!.attachShader(program, s);
		gl!.deleteShader(s);
	}
	shader(gl.VERTEX_SHADER, `layout(location=0) in vec3 pos;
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
	}`);
	shader(gl.FRAGMENT_SHADER, `precision highp float;
	precision highp sampler2DArray;
	uniform sampler2DArray blocks;
	in vec2 tex; flat in int layer; in vec3 color;
	out vec4 frag;
	void main(){
		vec4 pixel=texture(blocks,vec3(tex,float(layer)));
		if(pixel.a<.1) discard;
		frag=vec4(pixel.rgb*color,pixel.a);
	}`);
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'Program link failed');
	gl.useProgram(program);
	const uniform = (name: string) => gl.getUniformLocation(program,name);
	const view = uniform('view'), origin = uniform('origin'), scale = uniform('scale');
	let texture: WebGLTexture | undefined;
	const tiles = new Map<string,Tile>();
	gl.enable(gl.DEPTH_TEST);
	gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
	function remove(tile: Tile) { gl!.deleteVertexArray(tile.vao); gl!.deleteBuffer(tile.buffer); }
	// Every quad is 0 1 2 0 2 3 from its first vertex: one index buffer serves all sections.
	const indices = gl.createBuffer()!;
	let capacity = 0;
	function reserve(quads: number) {
		if (quads <= capacity) return;
		capacity = Math.max(quads, capacity * 2, 16384);
		const data = new Uint32Array(capacity * 6);
		for (let q = 0, v = 0; q < capacity; q++, v += 4) {
			const o = q * 6;
			data[o] = v; data[o + 1] = v + 1; data[o + 2] = v + 2; data[o + 3] = v; data[o + 4] = v + 2; data[o + 5] = v + 3;
		}
		gl!.bindVertexArray(null);
		gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, indices);
		gl!.bufferData(gl!.ELEMENT_ARRAY_BUFFER, data, gl!.STATIC_DRAW);
		// A VAO keeps its element buffer binding: rebind it in the ones made before.
		for (const tile of tiles.values()) { gl!.bindVertexArray(tile.vao); gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, indices); }
		gl!.bindVertexArray(null);
	}
	function clear() { for (const tile of tiles.values()) remove(tile); tiles.clear(); }
	return {
		clear,
		size: () => tiles.size,
		/** Free a section by its origin key ("x,y,z" in blocks). */
		remove(key: string) { const tile = tiles.get(key); if (tile) { remove(tile); tiles.delete(key); } },
		texture(pixels: Uint8Array) {
			const layers = pixels.length / 1024;
			// shortcut: one texture array, so at most MAX_ARRAY_TEXTURE_LAYERS (2048 on desktop GPUs, vanilla needs ~1300); split it if a GPU ever reports less
			if (layers > maxLayers) throw new Error(`${layers} block textures, this GPU holds ${maxLayers}`);
			if (texture) gl.deleteTexture(texture);
			texture = gl.createTexture()!;
			gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
			gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 5, gl.RGBA8, 16, 16, layers);
			gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, 16, 16, layers, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
			gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_LINEAR);
			gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
			gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
		},
		add(mesh: SectionMesh) {
			const key=mesh.origin.join(','), old=tiles.get(key);
			if(old) remove(old);
			reserve(mesh.quads);
			const vao=gl.createVertexArray()!, vbo=gl.createBuffer()!;
			gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER,vbo); gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
			for (const [loc,size,offset] of [[0,3,0],[1,2,6],[2,3,10]]) {
				gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,size,gl.SHORT,false,16,offset);
			}
			gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices); gl.bindVertexArray(null);
			tiles.set(key,{vao,buffer:vbo,count:mesh.quads*6,opaque:mesh.opaqueQuads*6,origin:mesh.origin,bounds:mesh.bounds});
		},
		background(r:number,g:number,b:number) { gl.clearColor(r/255,g/255,b/255,1); },
		draw(matrix:Float32Array) {
			gl.viewport(0,0,canvas.width,canvas.height); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
			const sy=1/Math.tan(35*Math.PI/180), sx=sy*canvas.height/canvas.width;
			gl.uniformMatrix4fv(view,false,matrix); gl.uniform2f(scale,sx,sy);
			const planes = [[sx,0,-1,0],[-sx,0,-1,0],[0,sy,-1,0],[0,-sy,-1,0],[0,0,-1,-.1],[0,0,1,500]].map(([a,b,c,d]) =>
				[0,4,8,12].map(i=>a*matrix[i]+b*matrix[i+1]+c*matrix[i+2]+(i===12?d:0)));
			const water:Tile[]=[];
			for (const t of tiles.values()) {
				if(planes.some(([a,b,c,d])=>a*t.bounds[a<0?0:3]+b*t.bounds[b<0?1:4]+c*t.bounds[c<0?2:5]+d<0)) continue;
				gl.bindVertexArray(t.vao); gl.uniform3fv(origin,t.origin);
				gl.drawElements(gl.TRIANGLES,t.opaque,gl.UNSIGNED_INT,0);
				if(t.count>t.opaque) water.push(t);
			}
			const depth=(t:Tile)=>matrix[2]*t.origin[0]+matrix[6]*t.origin[1]+matrix[10]*t.origin[2];
			water.sort((a,b)=>depth(a)-depth(b));
			gl.enable(gl.BLEND); gl.depthMask(false);
			for(const t of water) { gl.bindVertexArray(t.vao); gl.uniform3fv(origin,t.origin); gl.drawElements(gl.TRIANGLES,t.count-t.opaque,gl.UNSIGNED_INT,t.opaque*4); }
			gl.depthMask(true); gl.disable(gl.BLEND);
		},
		dispose() { clear(); gl.deleteBuffer(indices); if (texture) gl.deleteTexture(texture); gl.deleteProgram(program); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
	};
}

