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

const shiftSpeeds = [14.5, 23.9, 33.5, 42.8, 52.8, 62.2];

export function z4ShiftLoad(velocity) {
 return 1 - .32 * Math.exp(-((velocity - shiftSpeeds[0]) ** 2) / .31)
  - .32 * Math.exp(-((velocity - shiftSpeeds[1]) ** 2) / .31);
}

export function z4Tachometer(speed, throttle) {
 const velocity = Math.abs(speed);
 const index = shiftSpeeds.findIndex(limit => velocity < limit);
 const gear = index < 0 ? 7 : index + 1;
 const redlineSpeed = shiftSpeeds[index] ?? 76;
 const rpm = THREE.MathUtils.clamp(velocity / redlineSpeed * 6800 + throttle * 690 * Math.exp(-velocity / 4), 720, 7000);
 return { rpm, gear };
}

const smoothing = THREE.MathUtils.smoothstep;
const clamp = THREE.MathUtils.clamp;

export function createZ4() {
 const root = new THREE.Group();
 root.name = 'BMW Z4 sDrive35is (E89)';
 const standard = (color, roughness=.54, metalness=0) => new THREE.MeshStandardMaterial({color,roughness,metalness});
 const paint = new THREE.MeshPhysicalMaterial({
  color:0xb36436, roughness:.25, metalness:.61, clearcoat:1, clearcoatRoughness:.16, envMapIntensity:1.55,
  side:THREE.DoubleSide
 });
 const rubber = standard(0x1d1b19,.94), tire = standard(0x242526,.91), black = standard(0x141519,.77);
 const dark = standard(0x23252a,.55), leather = standard(0x69402c,.74), burgundy = standard(0x83573d,.67);
 const silver = standard(0xb9c2c8,.35,.76), grey = standard(0x636b73,.48,.54);
 const chrome = standard(0xe4e8e7,.23,.90), floor = standard(0x282423,.93);
 const bulb = new THREE.MeshStandardMaterial({color:0xe6f3ff,emissive:0xc2dcff,emissiveIntensity:1.8});
 const tail = new THREE.MeshStandardMaterial({color:0x9b1920,emissive:0xff1622,emissiveIntensity:.75});
 const glass = new THREE.MeshPhysicalMaterial({
  color:0x9bc7df, roughness:.13, metalness:.19, transparent:true, opacity:.22, depthWrite:false,
  clearcoat:1, side:THREE.DoubleSide
 });
 const darkGlass = glass.clone();
 darkGlass.opacity=.64;
 darkGlass.color.setHex(0x304550);

 function add(parent,geo,material,x=0,y=0,z=0,shadow=true) {
  const mesh = new THREE.Mesh(geo,material);
  mesh.position.set(x,y,z);
  mesh.castShadow=shadow;
  mesh.receiveShadow=shadow;
  parent.add(mesh);
  return mesh;
 }
 function box(parent,m,x,y,z,w,h,d,r=0) {
  const mesh=add(parent,new THREE.BoxGeometry(w,h,d),m,x,y,z);
  mesh.rotation.x=r;
  return mesh;
 }
 function padded(parent,m,x,y,z,w,h,d,r){
  const shape=new THREE.Shape(),a=w/2-r,b=h/2-r;
  shape.moveTo(-a,-b-r);
  shape.lineTo(a,-b-r);shape.quadraticCurveTo(a+r,-b-r,a+r,-b);
  shape.lineTo(a+r,b);shape.quadraticCurveTo(a+r,b+r,a,b+r);
  shape.lineTo(-a,b+r);shape.quadraticCurveTo(-a-r,b+r,-a-r,b);
  shape.lineTo(-a-r,-b);shape.quadraticCurveTo(-a-r,-b-r,-a,-b-r);
  const geo=new THREE.ExtrudeGeometry(shape,{depth:d-.018,bevelEnabled:true,
   bevelSegments:2,steps:1,bevelSize:.009,bevelThickness:.009,curveSegments:5});
  geo.translate(0,0,-(d-.018)/2);
  return add(parent,geo,m,x,y,z);
 }
 function ell(parent,m,x,y,z,w,h,d) {
  const mesh=add(parent,new THREE.SphereGeometry(1,20,12),m,x,y,z);
  mesh.scale.set(w,h,d);
  return mesh;
 }
 function face(parent,m,points,indices=null,shadow=true) {
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));
  geo.setIndex(indices??Array.from({length:points.length-2},(_,i)=>[0,i+1,i+2]).flat());
  geo.computeVertexNormals();
  return add(parent,geo,m,0,0,0,shadow);
 }
 function tube(parent,m,points,r=.013) {
  const curve = new THREE.CatmullRomCurve3(points.map(point=>new THREE.Vector3(...point)));
  return add(parent,new THREE.TubeGeometry(curve,Math.max(8,points.length*3),r,6),m);
 }
 function ring(parent,m,x,y,z,r,thickness) {
  return add(parent,new THREE.TorusGeometry(r,thickness,9,38),m,x,y,z);
 }

 // Cross sections follow the long bonnet, flared arches, low doors and short rear deck.
 const stations=[
  [-2.122,.52,.45,.54],[-2.08,.72,.56,.63],[-1.95,.81,.65,.69],[-1.64,.857,.69,.74],
  [-1.34,.894,.73,.756],[-1.08,.88,.745,.774],[-.83,.834,.733,.80],[-.65,.819,.72,.815],
  [-.44,.813,.706,.797],[-.23,.818,.685,.75],[.08,.821,.679,.744],[.45,.839,.706,.755],
  [.74,.879,.747,.778],[1.10,.893,.792,.819],[1.39,.888,.796,.85],[1.67,.848,.758,.817],
  [1.93,.783,.727,.771],[2.075,.696,.661,.724],[2.122,.571,.559,.626]
 ];
 const frontAxle=-1.263, rearAxle=frontAxle+Z4.wheelbase;
 const positions=[], indices=[];
 const samples=[];
 for(let i=0;i<stations.length-1;i++){
  const a=stations[i],b=stations[i+1];
  for(let n=0;n<4;n++){
   const t=n/4;
   samples.push(a.map((value,j)=>THREE.MathUtils.lerp(value,b[j],t)));
  }
 }
 samples.push(stations.at(-1));
 const outline=[
  [-1,.15],[-1,.35],[-1,.65],[-.975,.87],[-.91,1],[-.72,1.02],
  [-.51,1.04],[-.27,1.055],[0,1.063],[.27,1.055],[.51,1.04],
  [.72,1.02],[.91,1],[.975,.87],[1,.65],[1,.35],[1,.15]
 ];
 const columns=outline.length;
 for(let row=0;row<samples.length;row++){
  const [z,w,rail,top]=samples[row];
  const axleDistance=Math.min(Math.abs(z-frontAxle),Math.abs(z-rearAxle));
  const opening=.397;
  const edge=axleDistance<opening?.329+Math.sqrt(opening**2-axleDistance**2):.145;
  const cut=z>=-.51&&z<1.944;
  for(let j=0;j<columns;j++){
   const [across,shape]=outline[j];
   let y=shape>=1?THREE.MathUtils.lerp(rail,top,1-Math.abs(across))+(shape-1)*.18
    :THREE.MathUtils.lerp(Math.min(rail-.014,edge),rail,(shape-.15)/.85);
   let x=w*across;
   if(shape===.15&&axleDistance>=opening)x*=.917;
   positions.push([x,y,z]);
   if(row===0||j===0||cut&&j>=6&&j<=11)continue;
   const c=row*columns+j,b=c-columns;
   indices.push(b-1,c-1,b,b,c-1,c);
  }
 }
 face(root,paint,positions,indices);
 box(root,rubber,0,.225,.02,1.40,.15,3.8);
 box(root,dark,0,.399,-2.066,1.29,.35,.09);
 box(root,paint,0,.263,-2.11,1.27,.085,.067);
 box(root,paint,0,.481,-2.081,1.41,.115,.10);
 box(root,rubber,0,.313,2.035,1.45,.22,.11);
 box(root,paint,0,.48,2.068,1.46,.20,.12);
 box(root,silver,0,.546,2.134,.40,.093,.027);
 box(root,black,0,.344,-2.157,.64,.15,.033);
 function kidney(side,material,width,height,z){
  const shape=new THREE.Shape(),x=side*.189,y=.561;
  const point=(u,v)=>[x+side*u*width,y+v*height];
  shape.moveTo(...point(-.48,-.38));
  shape.quadraticCurveTo(...point(-.55,-.03),...point(-.46,.40));
  shape.quadraticCurveTo(...point(.04,.60),...point(.51,.43));
  shape.quadraticCurveTo(...point(.56,-.11),...point(.29,-.40));
  shape.quadraticCurveTo(...point(-.09,-.54),...point(-.48,-.38));
  const outline=new THREE.ShapeGeometry(shape,16);
  outline.rotateY(Math.PI);
  const trim=add(root,outline,material,0,0,z);
  trim.scale.x=-1;
 }
 for(const side of [-1,1]){
  const x=side*.189;
  kidney(side,chrome,.336,.169,-2.131);
  kidney(side,black,.302,.138,-2.137);
  for(let blade=-4;blade<=4;blade++){
   const h=.125-Math.abs(blade)*.01;
   box(root,grey,x+blade*.027,.554,-2.143,.007,h,.009);
  }
  box(root,black,side*.557,.346,-2.071,.37,.19,.09);
  for(let grilleBar=0;grilleBar<3;grilleBar++)box(root,grey,side*.557,.28+grilleBar*.041,-2.119,.32,.009,.012);
  const head=[[side*.386,.612,-2.117],[side*.673,.637,-2.084],[side*.815,.686,-1.827],[side*.788,.706,-1.621],[side*.647,.697,-1.723],[side*.532,.657,-1.943]];
  face(root,dark,side>0?head:head.slice().reverse());
  tube(root,bulb,[[side*.48,.632,-2.112],[side*.63,.647,-2.096],[side*.748,.681,-1.964],[side*.802,.704,-1.751]],.014);
  for(const [hx,hz,hy] of [[.59,-2.017,.648],[.703,-1.924,.667]]){
   const lamp=ring(root,bulb,side*hx,hy,hz,.041,.009);
   lamp.rotation.x=-.58;lamp.scale.y=.68;
  }
  tube(root,tail,[[side*.43,.702,2.121],[side*.64,.722,2.10],[side*.767,.727,1.957],[side*.816,.742,1.783]],.041);
  tube(root,tail,[[side*.55,.668,2.111],[side*.70,.688,2.047],[side*.783,.702,1.921]],.011);
  const exhaust=ring(root,chrome,side*.599,.334,2.108,.061,.013);
  exhaust.scale.y=.78;
  ell(root,black,side*.599,.334,2.099,.054,.04,.031);
  const arch=(axle)=>Array.from({length:17},(_,i)=>{
   const a=i/16*Math.PI;
   return [side*.886,.325+Math.sin(a)*.398,axle+Math.cos(a)*.398];
  });
  for(const axle of [frontAxle,rearAxle])tube(root,dark,arch(axle),.013);
  tube(root,rubber,[[side*.827,.718,-.60],[side*.824,.56,-.44],[side*.828,.306,-.31],
   [side*.852,.29,.51],[side*.864,.49,.70],[side*.871,.741,.75]],.008);
  tube(root,paint,[[side*.811,.766,-1.81],[side*.77,.79,-1.18],[side*.66,.811,-.748]],.015);
  tube(root,grey,[[side*.863,.627,-.75],[side*.859,.62,-.52],[side*.85,.633,-.43]],.011);
  box(root,chrome,side*.856,.683,.53,.031,.026,.13);
  ell(root,paint,side*.97,.816,-.483,.153,.071,.106);
  box(root,dark,side*.962,.801,-.399,.207,.079,.025);
  box(root,chrome,side*.964,.805,-.382,.173,.060,.019);
  box(root,dark,side*.855,.244,.21,.062,.105,1.19);
 }
 const badgeCanvas=document.createElement('canvas');
 badgeCanvas.width=badgeCanvas.height=128;
 const badge=badgeCanvas.getContext('2d');
 badge.fillStyle='#18202a';badge.beginPath();badge.arc(64,64,61,0,Math.PI*2);badge.fill();
 badge.font='bold 22px sans-serif';badge.textAlign='center';badge.fillStyle='#e2e7ec';badge.fillText('BMW',64,29);
 for(let i=0;i<4;i++){badge.fillStyle=i%2?'#e7edf3':'#4692c4';badge.beginPath();badge.moveTo(64,67);badge.arc(64,67,31,i*Math.PI/2,(i+1)*Math.PI/2);badge.fill();}
 const badgeMap=new THREE.CanvasTexture(badgeCanvas);badgeMap.colorSpace=THREE.SRGBColorSpace;
 const badgeMat=new THREE.MeshBasicMaterial({map:badgeMap,transparent:true});
 const hoodBadge=add(root,new THREE.PlaneGeometry(.080,.080),badgeMat,0,.617,-2.063,false);
 hoodBadge.rotation.x=-Math.PI*.38;

 const wheels=[];
 for(const side of [-1,1])for(const axle of [frontAxle,rearAxle]){
  const front=axle===frontAxle;
  const pivot=new THREE.Group(), spin=new THREE.Group();
  pivot.position.set(side*.761,.333,axle);
  root.add(pivot);pivot.add(spin);
  const tireWidth=front?.219:.25;
  const wheel=add(spin,new THREE.CylinderGeometry(.331,.331,tireWidth,40),tire);
  wheel.rotation.z=Math.PI/2;
  for(const lip of [-1,1]){
   const edge=ring(spin,tire,lip*(tireWidth/2-.012),0,0,.302,.026);
   edge.rotation.y=Math.PI/2;
  }
  const rotor=add(pivot,new THREE.CylinderGeometry(.194,.194,.035,30),grey,side*.062,0,0);
  rotor.rotation.z=Math.PI/2;
  box(pivot,standard(0x5c2c2d,.6,.3),side*.085,.132,.095,.044,.094,.069);
  const outer=side*(tireWidth/2+.011);
  for(const r of [.251,.234]){
   const rim=ring(spin,silver,outer,0,0,r,.014);
   rim.rotation.y=Math.PI/2;
  }
  ell(spin,silver,outer,0,0,.024,.063,.063);
  for(let spoke=0;spoke<10;spoke++){
   const a=spoke*Math.PI/5;
   const bar=box(spin,spoke%2===0?silver:grey,outer,Math.cos(a)*.143,Math.sin(a)*.143,.029,.173,.026);
   bar.rotation.x=a+.13;
  }
  wheels.push({pivot,spin,front});
 }

 const cockpit=new THREE.Group();
 root.add(cockpit);
 box(cockpit,floor,0,.395,.27,1.37,.15,1.55);
 box(cockpit,leather,0,.634,1.004,1.32,.405,.24);
 for(const side of [-1,1]){
  const x=side*.405;
  ell(cockpit,leather,x,.555,.387,.232,.095,.291);
  for(const edge of [-1,1])ell(cockpit,burgundy,x+edge*.153,.595,.37,.077,.092,.271);
  const seat=ell(cockpit,leather,x,.77,.673,.214,.303,.096);
  seat.rotation.x=-.23;
  ell(cockpit,burgundy,x,.824,.598,.147,.223,.04).rotation.x=-.23;
  ell(cockpit,leather,x,1.058,.752,.133,.123,.082);
  const hoop=ring(cockpit,grey,x,.91,.896,.147,.036);
  hoop.scale.y=1.46;
  tube(cockpit,burgundy,[[side*.73,.645,-.395],[side*.763,.619,.13],[side*.77,.665,.595]],.086);
  tube(cockpit,dark,[[side*.721,.724,-.429],[side*.777,.697,.17],[side*.783,.744,.696]],.035);
  box(cockpit,silver,side*.707,.701,-.04,.031,.036,.16,-.05);
 }
 const windshield=[[-.735,.778,-.702],[.735,.778,-.702],[.619,1.254,-.217],[-.619,1.254,-.217]];
 face(root,glass,windshield,null,false);
 tube(root,rubber,[windshield[0],windshield[3],[-.35,1.271,-.204],[0,1.274,-.199],
  [.35,1.271,-.204],windshield[2],windshield[1]],.024);
 padded(cockpit,dark,0,.84,-.505,1.35,.17,.398,.061).rotation.x=-.08;
 padded(cockpit,black,-.389,.945,-.416,.453,.183,.192,.053);
 tube(cockpit,silver,[[-.657,.814,-.285],[-.27,.818,-.283],[.11,.817,-.286],
  [.49,.814,-.298],[.66,.814,-.329]],.013);
 for(const x of [-.589,-.057,.110,.573]){
  padded(cockpit,black,x,.872,-.30,.117,.048,.036,.012);
  for(let slat=0;slat<3;slat++)box(cockpit,grey,x,.858+slat*.013,-.278,.095,.004,.009);
 }
 padded(cockpit,dark,.02,.714,-.313,.303,.21,.107,.041).rotation.x=-.19;
 padded(cockpit,black,.028,.76,-.246,.218,.048,.023,.011);
 const radio=document.createElement('canvas');
 radio.width=256;radio.height=56;
 const radioContext=radio.getContext('2d');
 radioContext.fillStyle='#1b1715';radioContext.fillRect(0,0,256,56);
 radioContext.fillStyle='#eda371';radioContext.font='25px monospace';radioContext.fillText('FM   98.6',42,36);
 const radioMap=new THREE.CanvasTexture(radio);radioMap.colorSpace=THREE.SRGBColorSpace;
 add(cockpit,new THREE.PlaneGeometry(.178,.033),new THREE.MeshBasicMaterial({map:radioMap}),.029,.761,-.229,false);
 for(let knob=0;knob<6;knob++)box(cockpit,grey,-.065+knob*.037,.72,-.245,.021,.015,.022);
 for(const x of [-.071,.112])ring(cockpit,silver,x,.677,-.244,.031,.006);
 box(cockpit,leather,.007,.523,.188,.245,.21,.855,-.11);
 box(cockpit,grey,.012,.641,.039,.217,.024,.427,-.11);
 const shifter=box(cockpit,dark,.010,.704,.015,.055,.12,.083,-.18);
 shifter.rotation.z=-.064;
 box(cockpit,chrome,.010,.765,.015,.051,.019,.067,-.17);
 const dial=add(cockpit,new THREE.CylinderGeometry(.040,.049,.022,22),dark,.082,.658,.218);
 dial.rotation.x=-.089;
 box(cockpit,dark,0,1.122,-.3,.201,.057,.036);
 box(cockpit,grey,0,1.122,-.277,.174,.046,.006);

 const steering=new THREE.Group();
 steering.position.set(-.397,.875,-.226);
 steering.rotation.x=-.28;
 cockpit.add(steering);
 const wheelHub=new THREE.Group();steering.add(wheelHub);
 ring(wheelHub,rubber,0,0,.017,.154,.019);
 ell(wheelHub,dark,0,-.013,.028,.074,.067,.039);
 for(const a of [-1.57,1.57,Math.PI]){
  const spoke=padded(wheelHub,grey,Math.sin(a)*.103,Math.cos(a)*.103,.022,.044,.116,.031,.012);
  spoke.rotation.z=-a;
 }
 add(wheelHub,new THREE.PlaneGeometry(.043,.043),badgeMat,0,0,.068,false);
 for(const [x,y] of [[-.31,.51],[-.442,.51]])box(cockpit,silver,x,y,-.502,.039,.105,.020,-.3);

 const clusterCanvas=document.createElement('canvas');
 clusterCanvas.width=768;clusterCanvas.height=302;
 const cluster=clusterCanvas.getContext('2d');
 const clusterTexture=new THREE.CanvasTexture(clusterCanvas);
 clusterTexture.colorSpace=THREE.SRGBColorSpace;
 const screen=add(cockpit,new THREE.PlaneGeometry(.438,.172),new THREE.MeshBasicMaterial({map:clusterTexture,toneMapped:false}),-.389,.961,-.304,false);
 screen.rotation.x=-.11;

 const deck=new THREE.Group();
 deck.position.set(0,.775,1.982);
 root.add(deck);
 const roofFront=new THREE.Group(),roofRear=new THREE.Group();
 root.add(roofFront,roofRear);
 face(deck,paint,[[-.697,-.002,0],[.697,-.002,0],[.763,.017,-.73],[.65,.040,-.94],[-.65,.040,-.94],[-.763,.017,-.73]]);
 tube(deck,rubber,[[-.695,.012,-.015],[-.759,.038,-.5],[-.714,.054,-.855],[0,.055,-.95],
  [.714,.054,-.855],[.759,.038,-.5],[.695,.012,-.015]],.009);
 // Roof panels share the folding hinge at the rear edge of the painted front panel.
 const roofRows=[[-.746,.618,-.018],[-.58,.643,.014],[-.327,.64,.049],[-.07,.614,.044],[.108,.579,.005]];
 const rp=[];
 for(const [z,w,y] of roofRows)rp.push([-w,y-.027,z],[-w*.53,y+.022,z],[0,y+.034,z],[w*.53,y+.022,z],[w,y-.027,z]);
 const ri=[];
 for(let row=1;row<roofRows.length;row++)for(let col=1;col<5;col++){
  const i=row*5+col;ri.push(i-6,i-5,i-1,i-5,i,i-1);
 }
 face(roofFront,paint,rp,ri);
 for(const side of [-1,1])tube(roofFront,rubber,roofRows.map(([z,w,y])=>[side*w,y-.03,z]),.018);
 const rearWindow=[[-.48,-.028,.105],[.48,-.028,.105],[.574,-.355,.538],[-.574,-.355,.538]];
 face(roofRear,darkGlass,rearWindow,null,false);
 tube(roofRear,rubber,[...rearWindow,rearWindow[0]],.018);
 for(const side of [-1,1]){
  face(roofRear,paint,[[side*.465,-.025,.092],[side*.585,-.033,.094],
   [side*.745,-.372,.579],[side*.567,-.368,.546]]);
  tube(roofRear,paint,[[side*.547,-.026,.092],[side*.607,-.196,.294],[side*.685,-.359,.542]],.047);
 }
 const windows=[];
 for(const side of [-1,1]){
  const window=new THREE.Group();root.add(window);windows.push(window);
  face(window,glass,[[side*.758,.745,-.654],[side*.617,1.228,-.212],[side*.588,1.236,.574],
   [side*.710,.800,.762]],null,false);
 }
 let roofProgress=0, roofOpen=false, lastCluster='';
 function updateRoof(dt) {
  const target=Number(roofOpen);
  roofProgress+=Math.sign(target-roofProgress)*Math.min(Math.abs(target-roofProgress),dt/3.5);
  const p=roofProgress;
  const folding=smoothing(p,.14,.53), stowing=smoothing(p,.43,.83);
  const lid=smoothing(p,.0,.23)*(1-smoothing(p,.78,1));
  deck.rotation.x=lid*1.12;
  roofFront.position.set(0,1.272+.116*folding-.539*stowing,.530+.354*folding+.643*stowing);
  roofRear.position.set(0,1.272+.142*folding-.492*stowing,.530+.302*folding+.594*stowing);
  roofFront.rotation.x=folding*2.83-stowing*.47;
  roofRear.rotation.x=folding*.80-stowing*.21;
  roofFront.visible=roofRear.visible=p<.806;
  for(const window of windows){window.position.y=-.23*smoothing(p,0,.21);window.visible=p<.205;}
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
 updateCluster(0,720,'P',100,true,null);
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
    wheel.spin.rotation.x-=speed*dt/.331;
    if(wheel.front)wheel.pivot.rotation.y=angle;
   }
   wheelHub.rotation.z=steer*1.18;
   tail.emissiveIntensity=brake?3.5:night?.87:.22;
   bulb.emissiveIntensity=night?2.45:.88;
   if(inside)updateCluster(Math.abs(speed)*3.6,rpm,gear,fuel,night,sprint);
  }
 };
}

export function createZ4Audio(context) {
 const output=context.createGain();
 const filter=context.createBiquadFilter();
 filter.type='lowpass';
 filter.Q.value=.55;
 output.gain.value=0;
 filter.connect(output);
 output.connect(context.destination);

 const base=context.createOscillator(), hum=context.createGain();
 base.type='triangle';
 hum.gain.value=.032;
 base.connect(hum);
 hum.connect(filter);
 base.start();

 const layers=[{name:'cabin',reference:1340},{name:'track',reference:1400}];
 for(const layer of layers){
  const gain=context.createGain();
  gain.gain.value=0;
  gain.connect(filter);
  layer.gain=gain;
  fetch(new URL('assets/z4-'+layer.name+'.m4a',import.meta.url))
   .then(response=>{
    if(!response.ok)throw new Error('Audiobestand ontbreekt');
    return response.arrayBuffer();
   })
   .then(data=>context.decodeAudioData(data))
   .then(buffer=>{
    const source=context.createBufferSource();
    source.buffer=buffer;source.loop=true;source.connect(gain);source.start();
    layer.source=source;
   }).catch(error=>console.warn('Z4 audio',layer.name,error.message));
 }

 return {
  update(rpm,load,roof,volume){
   const t=context.currentTime;
   base.frequency.setTargetAtTime(rpm/20,t,.043);
   filter.frequency.setTargetAtTime(640+roof*1560+load*1020,t,.095);
   output.gain.setTargetAtTime(volume*(.27+load*.37),t,.095);
   const amounts=[.55-roof*.23,.08+roof*.36];
   for(let i=0;i<layers.length;i++){
    const layer=layers[i];
    if(!layer.source)continue;
    layer.source.playbackRate.setTargetAtTime(clamp(rpm/layer.reference,.54,3.25),t,.048);
    layer.gain.gain.setTargetAtTime(amounts[i],t,.095);
   }
  },
  mute(){output.gain.setTargetAtTime(0,context.currentTime,.075);}
 };
}
