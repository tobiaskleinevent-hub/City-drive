import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function seededRandom(seed) {
 return () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
 };
}

function canvas(size, height = size) {
 const image = document.createElement('canvas');
 image.width = size;
 image.height = height;
 return image.getContext('2d');
}

function texture(context, color = true) {
 const map = new THREE.CanvasTexture(context.canvas);
 if (color) map.colorSpace = THREE.SRGBColorSpace;
 map.wrapS = map.wrapT = THREE.RepeatWrapping;
 map.anisotropy = 4;
 return map;
}

function grain(context, random, amount, streaks = false) {
 const { width, height } = context.canvas;
 const image = context.getImageData(0, 0, width, height);
 for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
   const index = (x + y * width) * 4;
   const deviation = (random() - .5) * amount +
    Math.sin(x * Math.PI / (streaks ? 4 : 32)) * Math.cos(y * Math.PI / 64) * amount * .19;
   for (let channel = 0; channel < 3; channel++) image.data[index + channel] += deviation;
  }
 }
 context.putImageData(image, 0, 0);
}

export function createArchitecture() {
 const windows = new Map(), surfaces = new Map(), facades = new Map();
 const random = seededRandom(4781);

 function drawWindow(context, emission, x, y, w, h, style, lit, variant) {
  const warm = ['#eacfa2', '#d2a872', '#fff2d6', '#dbb58a'][variant % 4];
  context.fillStyle = '#292c2e';
  context.fillRect(x, y, w, h);
  const glazing = context.createLinearGradient(x, y, x + w * .26, y + h);
  glazing.addColorStop(0, style === 'tower' ? '#8aafb9' : '#718995');
  glazing.addColorStop(.58, style === 'tower' ? '#3d6170' : '#3c5059');
  glazing.addColorStop(1, '#1c252b');
  context.fillStyle = glazing;
  context.fillRect(x + w * .05, y + h * .045, w * .9, h * .875);
  if (lit) {
   context.fillStyle = warm;
   context.globalAlpha = .45;
   context.fillRect(x + w * .1, y + h * .31, w * .8, h * .59);
   context.globalAlpha = 1;
   emission.fillStyle = warm;
   emission.fillRect(x + w * .11, y + h * .19, w * .78, h * .67);
  }
  for (const layer of lit ? [context, emission] : [context]) {
   layer.fillStyle = layer === context ? '#232a2c' : '#332f2c';
   layer.fillRect(x + w * .49, y + h * .045, Math.max(1, w * .032), h * .88);
   layer.fillRect(x + w * .05, y + h * .64, w * .9, Math.max(1, h * .035));
   if (variant % 3 === 0) {
    layer.fillStyle = layer === context ? '#889293' : '#544d43';
    layer.fillRect(x + w * .07, y + h * .065, w * .15, h * .84);
    layer.fillRect(x + w * .77, y + h * .065, w * .15, h * .84);
   }
  }
  context.fillStyle = '#a4a7a4';
  context.fillRect(x, y + h * .93, w, h * .07);
 }

 function glass(style, variant) {
  const key = style + variant;
  if (!windows.has(key)) {
   const image = canvas(128), emission = canvas(128);
   const panes = style === 'tower' ? 8 : style === 'shop' ? 4 : 1;
   for (let index = 0; index < panes; index++) {
    drawWindow(image, emission, index * 128 / panes, 0, 128 / panes, 128, style,
     (variant + index * 3) % 7 < (style === 'shop' ? 6 : 3), variant + index);
   }
   windows.set(key, new THREE.MeshStandardMaterial({
    map: texture(image), emissive: 0xffffff, emissiveMap: texture(emission), roughness: .28, metalness: .18
   }));
  }
  return windows.get(key);
 }

 function surface(style) {
  if (surfaces.has(style)) return surfaces.get(style);
  const image = canvas(128);
  image.fillStyle = '#d5d3ca';
  image.fillRect(0, 0, 128, 128);
  if (style === 'metal' || style === 'wood') {
   const spacing = style === 'metal' ? 16 : 32;
   for (let x = 0; x < 128; x += spacing) {
    image.fillStyle = '#99968d';
    image.fillRect(x, 0, 2, 128);
    image.fillStyle = '#efede6';
    image.fillRect(x + 2, 0, 2, 128);
   }
  } else {
   const spacing = style === 'brick' ? 16 : style === 'paving' ? 32 : 64;
   for (let y = 0; y < 128; y += spacing) {
    image.fillStyle = '#a19c90';
    image.fillRect(0, y, 128, 1.6);
    for (let x = (y / spacing % 2) * spacing; x < 128; x += spacing * 2) {
     image.fillRect(x, y, 1.6, spacing);
     image.fillStyle = '#dedbd2';
     image.fillRect(x + 2, y + 2, spacing * 2 - 3, spacing - 3);
     image.fillStyle = '#a19c90';
    }
   }
  }
  grain(image, random, 28, style === 'wood');
  const map = texture(image);
  const material = new THREE.MeshStandardMaterial({
   map, bumpMap: texture(image, false), bumpScale: style === 'metal' ? .016 : .036,
   roughness: style === 'metal' ? .57 : .88, metalness: style === 'metal' ? .19 : 0
  });
  const tileSize = style === 'brick' ? 1.9 : style === 'wood' ? .9 : style === 'metal' ? 2.4 : style === 'paving' ? 1.45 : 4;
  material.onBeforeCompile = shader => {
   shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
    #include <uv_vertex>
    #ifdef USE_INSTANCING
     vec3 dimensions = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
     vec2 face = abs(normal.y) > 0.5 ? dimensions.xz : (abs(normal.x) > 0.5 ? dimensions.zy : dimensions.xy);
     vMapUv *= face / ${tileSize.toFixed(2)};
     vBumpMapUv *= face / ${tileSize.toFixed(2)};
    #endif
   `);
  };
  material.customProgramCacheKey = () => style;
  surfaces.set(style, material);
  return material;
 }

 function facade(kind, height) {
  const floors = Math.max(2, Math.round(height / (kind === 1 ? 4 : 3.2)));
  const key = kind + ':' + floors;
  if (!facades.has(key)) {
   const image = canvas(192, 384), emission = canvas(192, 384);
   image.fillStyle = ['#817f87', '#69747a', '#c4ae96'][kind];
   image.fillRect(0, 0, 192, 384);
   grain(image, seededRandom(floors * 31 + kind), 17);
   const row = 384 / floors;
   const columns = kind === 0 ? 5 : 4;
   for (let level = 0; level < floors; level++) {
    const y = level * row;
    image.fillStyle = '#00000028';
    image.fillRect(0, y, 192, Math.max(1, row * .08));
    for (let column = 0; column < columns; column++) {
     const cell = 192 / columns;
     const variant = (level * 13 + column * 7 + floors) % 23;
     drawWindow(image, emission, column * cell + cell * .17, y + row * .19,
      cell * .68, row * (kind === 1 ? .43 : .65), kind === 0 ? 'tower' : 'house',
      variant < (kind === 1 ? 6 : 9), variant);
    }
   }
   const wall = new THREE.MeshStandardMaterial({
    map: texture(image), emissiveMap: texture(emission), emissive: 0xffffff, roughness: .71
   });
   const roof = surface('concrete');
   facades.set(key, [wall, wall, roof, roof, wall, wall]);
  }
  return facades.get(key);
 }

 return {
  facade, glass, surface,
  setNight(night) {
   for (const material of windows.values()) material.emissiveIntensity = night ? .73 : .045;
   for (const [material] of facades.values()) material.emissiveIntensity = night ? .74 : .035;
  }
 };
}

function colored(geometry, color, random, warmth = .14) {
 const pos = geometry.getAttribute('position');
 const colors = new Float32Array(pos.count * 3);
 const base = new THREE.Color(color);
 for (let i = 0; i < pos.count; i++) {
  const shade = .91 + Math.min(.19, Math.max(0, pos.getY(i) * .043)) + (random() - .5) * warmth;
  colors[i * 3] = base.r * shade;
  colors[i * 3 + 1] = base.g * shade;
  colors[i * 3 + 2] = base.b * shade;
 }
 geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
 return geometry;
}

function plantGeometry(species, variant, detail) {
 const random = seededRandom(1821 + variant * 47 + species.length * 19);
 const tint = seededRandom(7103 + variant * 31 + species.length * 11);
 const geometry = [], leafPositions = [], leafColors = [], leafUVs = [];
 const canopy = species === 'sakura' || species === 'maple' || species === 'shrub';
 const leafColor = new THREE.Color();
 function leaves(x, y, z, w, h, d, color) {
  leafColor.setHex(color);
  for (let i = 0; i < 13; i++) {
   const a = i * 2.39996 + tint() * .28, vertical = (i + .5) / 13 * 1.9 - .8;
   const spread = Math.sqrt(1 - vertical * vertical) * (1 + tint() * .19);
   const cx = x + Math.cos(a) * spread * w, cy = y + vertical * h;
   const cz = z + Math.sin(a) * spread * d;
   const size = (.055 + tint() * .12) * Math.max(w, .55);
   const ux = -Math.sin(a) * size, uz = Math.cos(a) * size;
   const tipX = Math.cos(a) * size, tipZ = Math.sin(a) * size, tipY = size * (tint() - .2);
   leafPositions.push(cx-ux, cy, cz-uz, cx, cy+size, cz,
    cx+ux, cy, cz+uz, cx-ux, cy, cz-uz, cx+ux, cy, cz+uz,
    cx+tipX, cy+tipY-size*.62, cz+tipZ);
   leafUVs.push(0,.5,.5,1,1,.5,0,.5,1,.5,.5,0);
   const shade = .86 + tint() * .28;
   for (let j = 0; j < 6; j++) leafColors.push(leafColor.r*shade, leafColor.g*shade, leafColor.b*shade);
  }
 }
 const lobe = (x, y, z, w, h, d, color) => {
  const mesh = new THREE.IcosahedronGeometry(1, detail ? 1 : 0);
  const positions = mesh.getAttribute('position'), normals = mesh.getAttribute('normal');
  for (let i = 0; i < positions.count; i++) {
   const a = positions.getX(i), b = positions.getY(i), c = positions.getZ(i);
   const variation = 1 + .11 * Math.sin(a * 19 + b * 6 + c * 11 + variant);
   positions.setXYZ(i, a * variation, b * variation, c * variation);
   normals.setXYZ(i, a, b, c);
  }
  mesh.scale(w, h, d).translate(x, y, z);
  geometry.push(colored(mesh, color, tint, .18));
  if (canopy && detail) leaves(x, y, z, w, h, d, color);
 };
 const limb = (start, end, width, color = 0x705349) => {
  const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
  const line = b.clone().sub(a);
  const solid = new THREE.CylinderGeometry(width * .36, width, line.length(), detail ? 7 : 4);
  solid.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), line.normalize()));
  const middle = a.add(b).multiplyScalar(.5);
  solid.translate(middle.x, middle.y, middle.z);
  geometry.push(colored(solid.toNonIndexed(), color, tint));
  solid.dispose();
 };
 const palette = {
  sakura: [0x9e577d, 0xcf83a9, 0xe9a9c5, 0xf0c7d7],
  maple: [0x2d503b, 0x447251, 0x628b56, 0x86a465],
  pine: [0x294638, 0x365b46, 0x4b7053, 0x688760],
  shrub: [0x395339, 0x50724c, 0x71905a, 0x92a872],
  flowers: [0x36563a, 0x6e8e56, 0xe0b7bc, 0xece1c4],
  grass: [0x4f6340, 0x677d4a, 0x859660, 0xa2a979]
 }[species];
 const angle = variant * 2.4;
 const pick = index => palette[index % palette.length];
 if (species === 'grass') {
  // Thin tapered blades in crossing planes. One shared mesh covers each clump.
  const positions = [], colors = [], color = new THREE.Color();
  for (let i = 0; i < (detail ? 11 : 5); i++) {
   const a = i * 2.39996, x = Math.cos(a) * random() * .28, z = Math.sin(a) * random() * .28;
   const w = .032 + random() * .024, h = .16 + random() * .28;
   const u = Math.cos(a) * w, v = Math.sin(a) * w;
   positions.push(x - u, 0, z - v, x + u, 0, z + v, x + v * 3, h, z - u * 3);
   color.setHex(pick(i));
   for (const shade of [.60, .72, 1.1]) colors.push(color.r * shade, color.g * shade, color.b * shade);
  }
  const blades = new THREE.BufferGeometry();
  blades.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  blades.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  blades.computeVertexNormals();
  return blades;
 }
 if (species === 'shrub' || species === 'flowers') {
  for (let i = 0; i < (detail ? 7 : 4); i++) {
   const a = i * 2.4 + angle, r = i ? .34 + random() * .42 : 0;
   lobe(Math.cos(a) * r, .32 + random() * .23, Math.sin(a) * r, .47, .34, .41,
    species === 'flowers' ? pick(i % 2) : pick(i));
  }
  if (species === 'flowers') for (let i = 0; i < (detail ? 11 : 4); i++) {
   const a = i * 2.4 + angle, r = .22 + random() * .50;
   const x = Math.cos(a) * r, z = Math.sin(a) * r, y = .63 + random() * .29;
   if (detail) limb([x * .75, .35, z * .75], [x, y, z], .015, 0x597346);
   lobe(x, y, z, .093, .045, .082, pick(2 + i % 2));
  }
 } else if (species === 'pine') {
  const height = 6.7 + variant * .34;
  limb([0, 0, 0], [.05, height, .04], .22);
  for (let level = 0; level < (detail ? 6 : 4); level++) {
   const progress = level / (detail ? 6 : 4);
   const y = 1.8 + progress * (height - 1.75), radius = 1.62 * (1 - progress * .86);
   const branches = detail ? 5 : 3;
   for (let j = 0; j < branches; j++) {
    const a = angle + level * 1.22 + j * Math.PI * 2 / branches;
    const x = Math.cos(a) * radius * .62, z = Math.sin(a) * radius * .62;
    if (detail && level < 3) limb([0, y + .24, 0], [x * 1.5, y - .12, z * 1.5], .067);
    lobe(x, y, z, radius * .69, .54, radius * .65, pick(level + j % 2));
   }
  }
  lobe(.05, height - .1, .04, .38, .85, .42, pick(3));
 } else {
  const height = 4.65 + variant * .37;
  const stem = [.14 * Math.cos(angle), height * .74, .29 * Math.sin(angle)];
  limb([0, 0, 0], stem, .24);
  for (let i = 0; i < (detail ? 9 : 6); i++) {
   const a = i * 2.39996 + angle, r = i === 0 ? .29 : .65 + random() * 1.45;
   const x = Math.cos(a) * r, z = Math.sin(a) * r, y = height - r * .34 + random() * .52;
   limb([stem[0], height * (.40 + random() * .23), stem[2]], [x, y - .17, z], .108 - (i % 3) * .022);
   lobe(x, y, z, 1.02, .78, .96, pick(i));
   if (detail) lobe(x * 1.19, y + .33, z * 1.19, .58, .48, .54, pick(i + 1));
  }
 }
 if (leafPositions.length) {
  const leaves = new THREE.BufferGeometry();
  leaves.setAttribute('position', new THREE.Float32BufferAttribute(leafPositions, 3));
  leaves.setAttribute('color', new THREE.Float32BufferAttribute(leafColors, 3));
  leaves.setAttribute('uv', new THREE.Float32BufferAttribute(leafUVs, 2));
  leaves.computeVertexNormals();
  geometry.push(leaves);
 }
 const merged = mergeGeometries(geometry);
 for (const part of geometry) part.dispose();
 return merged;
}

export function createPlanting(scene) {
 const batches = new Map(), shapes = new Map();
 const group = new THREE.Group();
 group.name = 'Sakura vegetation';
 scene.add(group);
 const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide });
 const grass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .94, side: THREE.DoubleSide });
 const dummy = new THREE.Object3D();
 const cells = [];
 return {
  add(species, x, z, size = 1, aspect = 1) {
   const random = seededRandom(Math.floor(x * 1237) + Math.floor(z * 3943));
   const cx = Math.floor(x / 96), cz = Math.floor(z / 96);
   const variant = Math.abs(cx * 11 + cz * 7) % 3;
   const key = [species, variant, cx, cz].join(':');
   if (!batches.has(key)) batches.set(key, { species, variant, cx, cz, matrices: [] });
   dummy.position.set(x, .01, z);
   dummy.rotation.y = random() * Math.PI * 2;
   dummy.scale.set(size * (.87 + random() * .27), size * aspect, size * (.87 + random() * .27));
   dummy.updateMatrix();
   batches.get(key).matrices.push(dummy.matrix.clone());
  },
  build() {
   for (const { species, variant, cx, cz, matrices } of batches.values()) {
    const key = species + variant;
    if (!shapes.has(key)) shapes.set(key, [plantGeometry(species, variant, false), plantGeometry(species, variant, true)]);
    const [far, near] = shapes.get(key);
    const mesh = new THREE.InstancedMesh(far, species === 'grass' ? grass : material, matrices.length);
    matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    mesh.boundingSphere.radius += 2;
    group.add(mesh);
    cells.push({ mesh, far, near, cx: (cx + .5) * 96, cz: (cz + .5) * 96, species });
   }
   batches.clear();
  },
  update(position, quality) {
   const range = quality === 'low' ? 91 : quality === 'high' ? 186 : 139;
   for (const cell of cells) {
    const distance = Math.max(Math.abs(position.x - cell.cx), Math.abs(position.z - cell.cz));
    const visible = distance < (cell.species === 'grass' ? range + 26 : 760);
    if (cell.mesh.visible !== visible) cell.mesh.visible = visible;
    cell.mesh.castShadow = quality !== 'low' && distance < 86 &&
     (cell.species === 'maple' || cell.species === 'pine' || cell.species === 'sakura');
    const geometry = distance < range ? cell.near : cell.far;
    if (cell.mesh.geometry !== geometry) cell.mesh.geometry = geometry;
   }
  }
 };
}

export function createCoast(poly, kind) {
 const dry = new THREE.Color(kind === 2 ? 0xb0976d : 0x746e5f);
 const wet = new THREE.Color(kind === 2 ? 0x796f51 : 0x494b43);
 const land = new THREE.Color(kind === 2 ? 0xa4916f : 0x59654c);
 const positions = [], colors = [], indices = [], shoreUV = [];
 const surf = [], surfUV = [], surfIndices = [];
 let length = 0;
 for (let i = 0; i < poly.length; i++) {
  const [x, z] = poly[i];
  const a = poly[(i + poly.length - 1) % poly.length], b = poly[(i + 1) % poly.length];
  const l = Math.hypot(b[1] - a[1], b[0] - a[0]);
  const nx = (b[1] - a[1]) / l, nz = (a[0] - b[0]) / l;
  const scale = (kind === 2 ? 2.1 : 1) * (1 + Math.sin(i * 1.64 + kind) * .26);
  for (const [out, y, color] of [[-.16, -.013, land], [3.4, -.35, dry], [7, -1.02, wet], [12, -1.8, wet]]) {
   positions.push(x + nx * out * scale, y, z + nz * out * scale);
   shoreUV.push((x + nx * out * scale) / 3, (z + nz * out * scale) / 3);
   colors.push(color.r, color.g, color.b);
  }
  for (let row = 0; row < 3; row++) {
   const a = i * 4 + row, b = ((i + 1) % poly.length) * 4 + row;
   indices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  for (const side of [0,1]) {
   const out = (7 + side * 2.6) * scale;
   surf.push(x + nx * out, -1.038, z + nz * out);
   surfUV.push(length, side);
  }
  if (i < poly.length - 1) surfIndices.push(i*2,i*2+2,i*2+1,i*2+2,i*2+3,i*2+1);
  length += Math.hypot(b[0]-x,b[1]-z);
 }
 surf.push(...surf.slice(0,6));
 surfUV.push(length,0,length,1);
 const end=(poly.length-1)*2;
 surfIndices.push(end,end+2,end+1,end+2,end+3,end+1);
 const geo = new THREE.BufferGeometry();
 geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
 geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
 geo.setAttribute('uv', new THREE.Float32BufferAttribute(shoreUV, 2));
 geo.setIndex(indices);
 geo.computeVertexNormals();

 const sand = canvas(128);
 sand.fillStyle = '#dbd6ca';
 sand.fillRect(0,0,128,128);
 grain(sand,seededRandom(kind*19+714),36);
 const shore = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
  map: texture(sand), vertexColors: true, roughness: .95, side: THREE.DoubleSide
 }));
 shore.receiveShadow = true;
 const edges = new THREE.BufferGeometry();
 edges.setAttribute('position', new THREE.Float32BufferAttribute(surf, 3));
 edges.setAttribute('uv', new THREE.Float32BufferAttribute(surfUV, 2));
 edges.setIndex(surfIndices);
 const foam = new THREE.Mesh(edges, new THREE.ShaderMaterial({
  uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
  transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
  vertexShader: `
   #include <fog_pars_vertex>
   varying vec2 shoreUv;
   void main(){
    shoreUv=uv;
    vec4 mvPosition=modelViewMatrix*vec4(position,1.0);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader: `
   varying vec2 shoreUv;
   #include <fog_pars_fragment>
   ${noise}
   void main(){
    float crest=.19+.18*sin(shoreUv.x*.22)+noise(shoreUv*vec2(.12,2.0))*.21;
    float grain=noise(shoreUv*vec2(1.7,16.0));
    float foam=(1.0-smoothstep(.015,.18,abs(shoreUv.y-crest)))*smoothstep(.26,.71,grain);
    float distanceFade=1.0;
    #if defined(USE_FOG) && !defined(FOG_EXP2)
     distanceFade=1.0-smoothstep(fogNear*.6,fogFar*.64,vFogDepth);
    #endif
    gl_FragColor=vec4(.59,.68,.69,foam*.51*distanceFade);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }));
 const coast = new THREE.Group();
 coast.add(shore,foam);
 return coast;
}

const noise = `
 float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
 float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  vec2 s=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),s.x),mix(hash(i+vec2(0,1)),hash(i+1.0),s.x),s.y);
 }
`;

export function createAtmosphere(skyGroup, scene) {
 const night = { value: 1 }, time = { value: 0 };
 const light = { value: new THREE.Vector3() };
 const fog = THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
 const sky = new THREE.Mesh(new THREE.SphereGeometry(1140, 28, 16), new THREE.ShaderMaterial({
  uniforms: { night, time, light }, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `
   varying vec3 direction;
   void main() {
    direction=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
    gl_Position.z=gl_Position.w*.9999;
   }`,
  fragmentShader: `
   uniform float night,time;
   uniform vec3 light;
   varying vec3 direction;
   ${noise}
   void main() {
    vec3 ray=normalize(direction);
    float up=max(0.0,ray.y);
    vec3 day=mix(vec3(.48,.66,.77),vec3(.11,.35,.64),pow(up,.46));
    vec3 dark=mix(vec3(.048,.067,.104),vec3(.007,.016,.034),pow(up,.38));
    vec3 sky=mix(day,dark,night);
    float halo=pow(max(0.0,dot(ray,light)),12.0);
    sky+=halo*mix(vec3(.28,.155,.05),vec3(.035,.06,.11),night);
    vec2 p=ray.xz/(up+.28)*2.8+vec2(time*.004,time*.002);
    float pattern=noise(p)*.62+noise(p*2.35)*.27+noise(p*5.2)*.11;
    float cover=smoothstep(.47,.75,pattern)*smoothstep(.005,.16,up);
    sky=mix(sky,mix(vec3(.69,.75,.80)+halo*.13,vec3(.041,.058,.103),night),cover*mix(.78,.32,night));
    gl_FragColor=vec4(sky,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }));
 sky.renderOrder = -100;
 skyGroup.add(sky);

 const water = new THREE.Mesh(new THREE.PlaneGeometry(4600, 4600), new THREE.ShaderMaterial({
  uniforms: { ...fog, night, time, light }, fog: true,
  vertexShader: `
   #include <fog_pars_vertex>
   varying vec3 point;
   void main() {
    point=(modelMatrix*vec4(position,1.0)).xyz;
    vec4 mvPosition=modelViewMatrix*vec4(position,1.0);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader: `
   uniform float night,time;
   uniform vec3 light;
   varying vec3 point;
   #include <fog_pars_fragment>
   void main() {
    vec2 p=point.xz;
    float a=sin(dot(p,vec2(.31,.18))+time*.68);
    float b=sin(dot(p,vec2(-.66,.47))+time*1.03);
    float c=sin(dot(p,vec2(1.42,.84))-time*1.62);
    float detail=1.0-smoothstep(.35,2.5,length(fwidth(p)));
    c*=detail;
    float d=sin(dot(p,vec2(-2.2,2.4))+time*2.3)*detail;
    vec3 normal=normalize(vec3(a*.055-b*.034+c*.020,1.0,b*.043+a*.031+d*.018));
    vec3 viewDirection=normalize(cameraPosition-point);
    float fresnel=pow(1.0-max(0.0,dot(normal,viewDirection)),4.0);
    vec3 base=mix(vec3(.026,.145,.164),vec3(.007,.028,.045),night);
    vec3 reflected=mix(vec3(.29,.48,.62),vec3(.037,.072,.126),night);
    float glint=max(0.0,dot(reflect(-light,normal),viewDirection));
    vec3 shine=mix(vec3(.68,.58,.42),vec3(.20,.29,.45),night);
    vec3 color=mix(base,reflected,fresnel*.87)+base*(a+b+c)*.075;
    color+=shine*(pow(glint,94.0)*.62+pow(glint,15.0)*.16);
    gl_FragColor=vec4(color,1.0);
    #include <fog_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }));
 water.rotation.x = -Math.PI / 2;
 water.position.set(0, -1.05, 100);
 scene.add(water);
 return {
  setNight(enabled, direction) {
   night.value = Number(enabled);
   light.value.copy(direction).normalize();
  },
  update(dt) { time.value += dt; }
 };
}

export function createRock(variant) {
 const geometry = new THREE.IcosahedronGeometry(1, 3);
 const points = geometry.getAttribute('position'), colors = [];
 const slate = new THREE.Color(0x5b625b), stone = new THREE.Color(0x7d7a70);
 const tint = new THREE.Color();
 for (let i = 0; i < points.count; i++) {
  const x = points.getX(i), y = points.getY(i), z = points.getZ(i);
  const a = 1 + .21 * Math.sin(x * 11 + y * 7 + variant) * Math.cos(z * 8 + variant * 2);
  const peak = THREE.MathUtils.clamp((y + .52) / 1.53, 0, 1);
  const shape = 1 - peak * .44;
  const px = x * a * shape + .19 * peak * Math.sin(variant * 3);
  const pz = z * a * shape + .24 * peak * Math.cos(variant * 2);
  const py = Math.pow(peak, .93) * (.85 + .15 * Math.sin(x * 10 + z * 7 + 1.5)) - .13;
  points.setXYZ(i, px, py, pz);
  tint.copy(slate).lerp(stone, THREE.MathUtils.clamp(peak * 1.14 + .14 * Math.sin(py * 28 + x * 2), 0, 1));
  colors.push(tint.r, tint.g, tint.b);
 }
 geometry.computeVertexNormals();
 geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
 return geometry;
}
