import * as THREE from 'three';

export const Z4 = {
 id: 'z4-35is', name: 'BMW Z4 sDrive35is', power: 340, topSpeed: 250,
 length: 4.244, width: 1.790, wheelbase: 2.496, mass: 1600,
 modes: [
  { n: 'NORMAL', a: 4.35, c: '#b5d7f0' },
  { n: 'SPORT', a: 5.55, c: '#ff7950' },
  { n: 'SPORT+', a: 6.522, c: '#ff453d' }
 ]
};

const shiftSpeeds = [14.5, 23.9, 33.5, 42.8, 52.8, 62.2, 76];
const clamp = THREE.MathUtils.clamp;
const smooth = THREE.MathUtils.smoothstep;

export function z4ShiftLoad(velocity) {
 return 1 - .32 * Math.exp(-((velocity - shiftSpeeds[0]) ** 2) / .31)
  - .32 * Math.exp(-((velocity - shiftSpeeds[1]) ** 2) / .31);
}

export function z4Tachometer(speed, throttle, gear, reversing) {
 const velocity = Math.abs(speed);
 const load = Math.sqrt(throttle);
 if(reversing)return {rpm:clamp(780 + velocity * 535 + throttle * 470, 780, 5300), gear:1};
 const point = .60 + .40 * load;
 // Downshift below the upshift point so a held speed does not hunt between gears.
 while(gear < 7 && velocity >= shiftSpeeds[gear-1] * point)gear++;
 while(gear > 1 && velocity < shiftSpeeds[gear-2] * (throttle > .68 ? .92 : point * .82))gear--;
 const coupled=velocity / shiftSpeeds[gear-1] * 6800;
 const slip=throttle * 1120 * Math.exp(-velocity / 4.7);
 return {rpm:clamp(Math.max(770+slip,coupled+slip),770,7050),gear};
}

export async function createZ4() {
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 const asset=new URL('./assets/z4-e89.glb',import.meta.url);
 const {scene:root}=await new GLTFLoader().loadAsync(asset.href);
 const part=name=>{
  const object=root.getObjectByName(name);
  if(!object)throw new Error('Z4-model mist '+name);
  return object;
 };
 const front=part('RoofFront'),rear=part('RoofRear'),boot=part('BootLid');
 const frontRest=front.position.clone(),rearRest=rear.position.clone();
 const windows=[part('WindowL'),part('WindowR')];
 const steering=part('Steering');
 part('InstrumentFace').visible=false;
 const wheels=['WheelFL','WheelFR','WheelRL','WheelRR'].map((name,index)=>{
  const pivot=part(name),spin=new THREE.Group();
  spin.add(...pivot.children.slice());
  pivot.add(spin);
  return {pivot,spin,front:index<2};
 });

 const glazing=new Set(['WindscreenSurface','RoofGlassSurface','WindowLSurface','WindowRSurface','HeadlightGlassSurface']);
 const lights={front:[],rear:[]},paint=new Set(),cabinMaterials=new Map();
 function cabinMaterial(original){
  if(cabinMaterials.has(original))return cabinMaterials.get(original);
  const material=original.clone();
  material.roughness=.67;
  material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader
    .replace('#include <map_fragment>',`
     #include <map_fragment>
     diffuseColor.rgb=mix(vec3(.046,.044,.043),diffuseColor.rgb,.83);
    `)
    .replace('#include <emissivemap_fragment>',`
     #include <emissivemap_fragment>
     totalEmissiveRadiance+=diffuseColor.rgb*.24+vec3(.008,.009,.011);
    `);
  };
  material.customProgramCacheKey=()=>'z4-interior';
  cabinMaterials.set(original,material);
  return material;
 }
 root.traverse(object=>{
  if(!object.isMesh)return;
  object.castShadow=object.receiveShadow=!glazing.has(object.name);
  if(glazing.has(object.name)){
   const material=object.material.clone();
   material.opacity=object.name==='WindscreenSurface'?.095:object.name==='RoofGlassSurface'?.31:.21;
   material.color.setHex(0x9caeba);
   material.roughness=.24;
   material.envMapIntensity=.40;
   material.depthWrite=false;
   object.material=material;
  }else if(object.name==='TailLightsSurface'||object.name==='HeadlampsSurface'){
   object.material=object.material.clone();
   lights[object.name==='TailLightsSurface'?'rear':'front'].push(object.material);
  }
  if(object.name==='CockpitSurface'||object.name==='SteeringSurface')object.material=cabinMaterial(object.material);
  if(object.material.name==='Bmwe890161Mtl'&&!paint.has(object.material)){
   paint.add(object.material);
   object.material.color.multiplyScalar(1.09);
   object.material.roughness=.32;
   object.material.clearcoatRoughness=.19;
  }
 });
 const trunkLining=new THREE.Mesh(new THREE.BoxGeometry(1.26,.052,.57),
  new THREE.MeshStandardMaterial({color:0x20242a,roughness:.95}));
 trunkLining.position.set(0,.723,1.56);
 root.add(trunkLining);

 const clusterCanvas=document.createElement('canvas');
 clusterCanvas.width=768;clusterCanvas.height=302;
 const cluster=clusterCanvas.getContext('2d');
 const clusterTexture=new THREE.CanvasTexture(clusterCanvas);
 clusterTexture.colorSpace=THREE.SRGBColorSpace;
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(.295,.084),
  new THREE.MeshBasicMaterial({map:clusterTexture,toneMapped:false,polygonOffset:true,
   polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
 screen.position.set(.338,.816,-.134);
 screen.rotation.x=-.66;
 root.add(screen);

 let roofProgress=0,roofOpen=false,lastCluster='';
 function updateRoof(dt){
  const next=Number(roofOpen);
  roofProgress+=Math.sign(next-roofProgress)*Math.min(Math.abs(next-roofProgress),dt/3.5);
  const position=roofProgress;
  const fold=smooth(position,.18,.56);
  const stow=smooth(position,.52,.86);
  boot.rotation.x=1.09*smooth(position,.035,.28)*(1-smooth(position,.81,1));
  front.position.copy(frontRest);
  front.position.y+=.21*fold-.56*stow;
  front.position.z+=.24*fold+.67*stow;
  front.rotation.x=2.69*fold-.20*stow;
  rear.position.copy(rearRest);
  rear.position.y+=.28*fold-.61*stow;
  rear.position.z+=.30*fold+.49*stow;
  rear.rotation.x=-.94*fold+1.26*stow;
  front.visible=rear.visible=position<.84;
  for(const window of windows){
   window.position.y=-.34*smooth(position,0,.24);
   window.visible=position<.235;
  }
 }
 function updateCluster(kph,rpm,gear,fuel,night,sprint) {
  const key=[Math.round(kph),Math.round(rpm/80),gear,Math.ceil(fuel),night,sprint].join('/');
  if(key===lastCluster)return;
  lastCluster=key;
  cluster.fillStyle='#121415';cluster.fillRect(0,0,768,302);
  for(const [x,maximum,step,value,unit] of [[201,280,20,kph,'km/h'],[567,8000,1000,rpm,'×1000 rpm']]){
   const y=144,r=114,start=Math.PI*.77,arc=Math.PI*1.46;
   cluster.lineWidth=7;cluster.strokeStyle='#b8b5a9';cluster.beginPath();cluster.arc(x,y,r,0,Math.PI*2);cluster.stroke();
   cluster.fillStyle='#f6eadb';cluster.textAlign='center';cluster.font='18px sans-serif';
   for(let n=0;n<=maximum;n+=step){
    const a=start+n/maximum*arc;
    cluster.strokeStyle=n>=7000?'#ef4e36':'#e9dfcc';cluster.lineWidth=3;
    cluster.beginPath();cluster.moveTo(x+Math.cos(a)*97,y+Math.sin(a)*97);
    cluster.lineTo(x+Math.cos(a)*106,y+Math.sin(a)*106);cluster.stroke();
    if(step===1000||n%40===0)cluster.fillText(step===1000?n/1000:n,x+Math.cos(a)*81,y+Math.sin(a)*81+6);
   }
   const a=start+clamp(value/maximum,0,1)*arc;
   cluster.strokeStyle=night?'#ff8b38':'#ea543c';cluster.lineWidth=4;
   cluster.beginPath();cluster.moveTo(x,y);cluster.lineTo(x+Math.cos(a)*93,y+Math.sin(a)*93);cluster.stroke();
   cluster.fillStyle='#c2b9a3';cluster.beginPath();cluster.arc(x,y,7,0,Math.PI*2);cluster.fill();
   cluster.font='15px sans-serif';cluster.fillText(unit,x,y+59);
  }
  cluster.fillStyle='#ffaf6d';cluster.font='bold 34px monospace';cluster.fillText(gear,384,146);
  cluster.font='22px monospace';cluster.fillText(Math.round(kph),384,182);
  cluster.font='16px monospace';cluster.fillText('TANK '+Math.ceil(fuel)+'%',384,218);
  if(sprint!==null)cluster.fillText('0–100 '+sprint.toFixed(2)+' s',384,252);
  clusterTexture.needsUpdate=true;
 }
 updateRoof(0);
 updateCluster(0,770,'P',100,true,null);
 return {
  root,
  get roofOpen(){return roofOpen;},
  get roofMoving(){return Math.abs(roofProgress-Number(roofOpen))>1e-5;},
  get roofPosition(){return roofProgress;},
  toggleRoof(){roofOpen=!roofOpen;},
  reset(){roofOpen=false;roofProgress=0;updateRoof(0);},
  update(dt,{speed,angle,steer,brake,night,rpm,gear,fuel,inside,sprint}){
   updateRoof(dt);
   for(const wheel of wheels){
    wheel.spin.rotation.x-=speed*dt/.289;
    if(wheel.front)wheel.pivot.rotation.y=angle;
   }
   steering.rotation.z=steer*1.14;
   for(const material of lights.rear)material.emissiveIntensity=brake?4.7:night?1.52:.48;
   for(const material of lights.front)material.emissiveIntensity=night?2.45:.90;
   screen.visible=inside;
   if(inside)updateCluster(Math.abs(speed)*3.6,rpm,gear,fuel,night,sprint);
  }
 };
}

function addRoadNoise(context,destination){
 const length=Math.floor(context.sampleRate*1.2);
 const buffer=context.createBuffer(1,length,context.sampleRate);
 const wave=buffer.getChannelData(0);
 let seed=8127,smoothed=0;
 for(let i=0;i<length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  smoothed=.33*(seed/2147483648-1)+.67*smoothed;
  wave[i]=smoothed;
 }
 // Soften the seam before looping the noise bed.
 for(let i=0;i<384;i++)wave[length-384+i]=THREE.MathUtils.lerp(wave[length-384+i],wave[0],i/383);
 const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();
 source.buffer=buffer;
 source.loop=true;
 filter.type='bandpass';
 filter.Q.value=.49;
 gain.gain.value=0;
 source.connect(filter).connect(gain).connect(destination);
 source.start();
 return {filter,gain};
}

// Bake a phase-aligned overlap into each recording once, rather than jumping at the loop boundary.
function seamlessZ4Loop(context, input, reference) {
 const n=input.length,sr=input.sampleRate;
 const base=Math.min(Math.round(sr*.14),Math.floor(n*.23));
 if(base<32)return input;
 const probe=input.getChannelData(0);
 // A four-stroke inline six has three firing pulses per crank revolution.
 const search=Math.min(Math.round(sr*60/(Math.max(500,reference)*3)*2),Math.floor(base*.25));
 let overlap=base,best=-Infinity;
 for(let k=base-search;k<=base+search;k+=Math.max(1,Math.floor(sr/12000))){
  if(k<16||k*2>=n)continue;
  let xy=0,xx=0,yy=0;
  for(let j=0;j<k;j+=Math.max(1,Math.floor(sr/6000))){
   const a=probe[j],b=probe[n-k+j];xy+=a*b;xx+=a*a;yy+=b*b;
  }
  const score=xy/Math.sqrt(Math.max(1e-20,xx*yy));
  if(score>best){best=score;overlap=k;}
 }
 const length=n-overlap;
 const result=context.createBuffer(input.numberOfChannels,length,sr);
 for(let c=0;c<input.numberOfChannels;c++){
  const src=input.getChannelData(c),dst=result.getChannelData(c);
  const middle=n-2*overlap;
  dst.set(src.subarray(overlap,n-overlap));
  for(let j=0;j<overlap;j++){
   const w=.5-.5*Math.cos(Math.PI*j/(overlap-1));
   dst[middle+j]=src[n-overlap+j]*(1-w)+src[j]*w;
  }
 }
 return result;
}

export function createZ4Audio(context) {
 const mix=context.createGain(),cabinFilter=context.createBiquadFilter(),body=context.createBiquadFilter();
 const presence=context.createBiquadFilter(),compressor=context.createDynamicsCompressor();
 const peakRounder=context.createWaveShaper(),output=context.createGain();
 cabinFilter.type='lowpass';cabinFilter.Q.value=.57;
 body.type='lowshelf';body.frequency.value=220;body.gain.value=2;
 presence.type='peaking';presence.frequency.value=2550;presence.Q.value=.75;presence.gain.value=-2.5;
 compressor.threshold.value=-17;compressor.knee.value=14;compressor.ratio.value=3.6;
 compressor.attack.value=.003;compressor.release.value=.14;
 // Round the remaining brief peaks while keeping the lower part of the waveform linear.
 peakRounder.curve=Float32Array.from({length:2049},(_,i)=>{
  const sample=i/1024-1,magnitude=Math.abs(sample);
  const knee=.19,headroom=.112;
  return magnitude<=knee?sample:Math.sign(sample)*(knee+headroom*Math.tanh((magnitude-knee)/headroom));
 });
 peakRounder.oversample='2x';
 output.gain.value=0;
 mix.connect(cabinFilter).connect(presence).connect(body).connect(compressor).connect(peakRounder).connect(output).connect(context.destination);
 const noise=addRoadNoise(context,output);

 const layers=[{name:'idle',reference:915},{name:'mid',reference:2400},{name:'high',reference:4900}];
 for(const layer of layers){
  layer.gain=context.createGain();
  layer.gain.gain.value=0;
  layer.gain.connect(mix);
  fetch(new URL('./assets/z4-'+layer.name+'.m4a',import.meta.url))
   .then(response=>{
    if(!response.ok)throw new Error('Audiobestand ontbreekt');
    return response.arrayBuffer();
   })
   .then(data=>context.decodeAudioData(data))
   .then(buffer=>{
    const source=context.createBufferSource();
    source.buffer=seamlessZ4Loop(context,buffer,layer.reference);source.loop=true;source.connect(layer.gain);source.start();
    layer.source=source;
   }).catch(error=>console.warn('Z4 audio',layer.name,error.message));
 }

 let lastGear=0,shiftTime=-Infinity,downshift=false;
 return {
  update({rpm,gear,speed,load,roof,inside,volume}){
   const t=context.currentTime;
   if(lastGear&&lastGear!==gear){
    shiftTime=t;
    downshift=gear<lastGear;
   }
   lastGear=gear;
   const shift=clamp((t-shiftTime)/.22,0,1);
   const easing=Math.sin(Math.PI*shift);
   const tone=rpm+(downshift?155*easing:0);
   const open=inside?roof:1;
   const speedMix=smooth(Math.abs(speed),8,65);
   const mid=smooth(tone,1050,2150);
   const high=smooth(tone,3000,5350);
   const weights=[Math.sqrt(1-mid),Math.sqrt(mid*(1-high)),Math.sqrt(high)];
   const strength=(.29+.48*load+.06*smooth(tone,1700,6800))*(1-(downshift?.16:.35)*easing);
   cabinFilter.frequency.setTargetAtTime(1750+open*3900+load*1100,t,.072);
   body.gain.setTargetAtTime(inside?2.7:1.6,t,.12);
   mix.gain.setTargetAtTime(strength,t,.046);
   output.gain.setTargetAtTime(volume*.93,t,.065);
   noise.filter.frequency.setTargetAtTime(430+speedMix*1260,t,.18);
   noise.gain.gain.setTargetAtTime(speedMix*(.017+open*.055),t,.18);
   for(let i=0;i<layers.length;i++){
    const layer=layers[i];
    if(!layer.source)continue;
    layer.source.playbackRate.setTargetAtTime(tone/layer.reference,t,easing>.05?.055:.085);
    layer.gain.gain.setTargetAtTime(weights[i]*[.69,.67,.59][i],t,.10);
   }
  },
  mute(){
   lastGear=0;
   shiftTime=-Infinity;
   output.gain.setTargetAtTime(0,context.currentTime,.075);
  }
 };
}
