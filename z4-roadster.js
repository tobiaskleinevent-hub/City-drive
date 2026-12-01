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

// Continuous phase-coherent inline-six engine synthesis.
// All harmonics share a single oscillator, so no recorded loop resets or beating between layers.
export function createZ4Audio(context) {
 const engine=context.createOscillator(),exhaust=context.createBiquadFilter(),intake=context.createBiquadFilter();
 const exhaustGain=context.createGain(),intakeGain=context.createGain(),cabin=context.createBiquadFilter();
 const body=context.createBiquadFilter(),mix=context.createGain(),compressor=context.createDynamicsCompressor(),output=context.createGain();
 const harmonicCount=22,real=new Float32Array(harmonicCount+1),imag=new Float32Array(harmonicCount+1);
 // Fundamental = crank rotation / 2; 6 evenly spaced combustion pulses per cycle.
 // Small non-sixth-order components simulate cylinder-to-cylinder differences.
 const amplitudes={1:.036,2:.055,3:.13,4:.025,5:.046,6:.72,7:.035,8:.045,9:.085,10:.022,11:.035,12:.34,13:.023,14:.026,15:.055,16:.018,17:.022,18:.17,19:.014,20:.017,21:.035,22:.009};
 for(let k=1;k<=harmonicCount;k++){
  const phase=-.28*k+Math.sin(k*1.7)*.14;
  real[k]=amplitudes[k]*Math.cos(phase);imag[k]=amplitudes[k]*Math.sin(phase);
 }
 engine.setPeriodicWave(context.createPeriodicWave(real,imag));
 engine.frequency.value=780/120;
 exhaust.type='lowpass';exhaust.frequency.value=440;exhaust.Q.value=.55;
 intake.type='bandpass';intake.frequency.value=1100;intake.Q.value=.85;
 cabin.type='lowpass';cabin.frequency.value=2100;cabin.Q.value=.6;
 body.type='lowshelf';body.frequency.value=170;body.gain.value=2;
 exhaustGain.gain.value=.5;intakeGain.gain.value=0;
 compressor.threshold.value=-16;compressor.knee.value=18;compressor.ratio.value=3;
 compressor.attack.value=.012;compressor.release.value=.15;
 mix.gain.value=.55;output.gain.value=0;
 engine.connect(exhaust).connect(exhaustGain).connect(mix);
 engine.connect(intake).connect(intakeGain).connect(mix);
 mix.connect(cabin).connect(body).connect(compressor).connect(output).connect(context.destination);
 engine.start();
 const noise=addRoadNoise(context,output);
 let lastGear=0,shiftTime=-Infinity,downshift=false;
 return {
  update({rpm,gear,speed,load,roof,inside,volume}){
   const t=context.currentTime;
   const safeRpm=clamp(Number(rpm)||780,650,7600);
   const pedal=clamp(Number(load)||0,0,1);
   const open=inside?clamp(Number(roof)||0,0,1):1;
   if(lastGear&&lastGear!==gear){shiftTime=t;downshift=gear<lastGear;}
   lastGear=gear;
   const shifting=clamp((t-shiftTime)/.23,0,1);
   const shiftDip=Math.sin(Math.PI*shifting);
   const tone=safeRpm+(downshift?120*shiftDip:0);
   const rev=smooth(tone,1000,7000);
   const movement=smooth(Math.abs(speed),8,65);
   engine.frequency.setTargetAtTime(tone/120,t,.045);
   exhaust.frequency.setTargetAtTime(230+tone*.20+pedal*520,t,.075);
   intake.frequency.setTargetAtTime(650+tone*.32,t,.085);
   exhaustGain.gain.setTargetAtTime(.48+.20*pedal,t,.08);
   intakeGain.gain.setTargetAtTime(.02+(.08+.27*rev)*pedal,t,.08);
   cabin.frequency.setTargetAtTime(1350+open*3300+pedal*950,t,.085);
   body.gain.setTargetAtTime(inside?2.8:1.6,t,.13);
   mix.gain.setTargetAtTime((.20+.40*pedal+.10*rev)*(1-(downshift?.10:.33)*shiftDip),t,.055);
   output.gain.setTargetAtTime(clamp(Number(volume)||0,0,1)*.92,t,.065);
   noise.filter.frequency.setTargetAtTime(430+movement*1260,t,.18);
   noise.gain.gain.setTargetAtTime(movement*(.012+open*.035),t,.18);
  },
  mute(){
   lastGear=0;shiftTime=-Infinity;
   output.gain.setTargetAtTime(0,context.currentTime,.075);
  }
 };
}
