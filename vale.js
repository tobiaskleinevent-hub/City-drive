const T=THREE, P=Math.PI,tau=P*2,{sin,cos}=Math,V=T.Vector3,C=T.Color,$=id=>document.getElementById(id)
let seed=68;function r(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
const scene=new T.Scene,cam=new T.PerspectiveCamera(64,1,.06,550),renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
document.body.append(renderer.domElement)
function resize(){cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<.8?72:60;cam.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.35,Math.sqrt(2350000/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight)}
onresize=resize;resize()
scene.fog=new T.FogExp2(0x8874eb,.012)
const ambient=new T.HemisphereLight(0xb9aeff,0x765590,1.35),key=new T.DirectionalLight(0xb7caff,2.1)
key.position.set(-20,35,12);scene.add(ambient,key)
function canvas(n,draw){let c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n);let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;return t}
function grain(g,n,s){let a=g.getImageData(0,0,n,n);for(let i=0;i<a.data.length;i+=4){let d=(r()-.5)*s;for(let j=0;j<3;j++)a.data[i+j]+=d}g.putImageData(a,0,0)}
function stone(rows,cols){return canvas(512,(g,n)=>{
g.fillStyle='#24212f';g.fillRect(0,0,n,n)
for(let j=0;j<rows;j++){let h=n/rows,w=n/cols,y=j*h,x=-w*(j%2)/2
for(let i=0;i<cols;i++){let b=i==cols-1?n-w*(j%2)/2-x:w*(.7+r()*.6)
for(let a of [x,x+n]){let l=45+29*r(),grad=g.createLinearGradient(a,y,a+6,y+h);[l+21,l,l-7,l-33].forEach((v,k)=>grad.addColorStop([0,.17,.78,1][k],'hsl(245,8%,'+v+'%)'));g.fillStyle=grad;g.beginPath();g.roundRect(a+1,y+1,b-2,h-2,4+r()*5);g.fill();g.strokeStyle='#ffffff38';g.stroke()}
x+=b}}
for(let i=0;i<16000;i++){g.fillStyle=r()<.5?'#120c2420':'#ffffff15';g.fillRect(r()*n,r()*n,r()*15,r()*6)}grain(g,n,64)})}
const wall=stone(10,5),road=stone(8,6),tile=stone(14,11),rough=canvas(256,(g,n)=>{g.fillStyle='#aaa';g.fillRect(0,0,n,n);for(let j=0;j<7000;j++){g.fillStyle=r()<.5?'#19152940':'#fff4';g.fillRect(r()*n,r()*n,r()*8,r()*13)}grain(g,n,95)})
const halo=canvas(128,g=>{let f=g.createRadialGradient(64,64,0,64,64,64);[1,.52,.15,0].forEach((v,i)=>f.addColorStop([0,.13,.43,1][i],'rgba(255,255,255,'+v+')'));g.fillStyle=f;g.fillRect(0,0,128,128)})
function glow(x,y,z,size,color,opacity=.65,map=halo){let s=new T.Sprite(new T.SpriteMaterial({map,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}));s.position.set(x,y,z);s.scale.setScalar(size);scene.add(s);return s}
const sky=new T.Mesh(new T.SphereGeometry(390,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{time:{value:0},day:{value:0}},vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
varying vec3 v;uniform float time,day;
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
float fb(vec2 p){float f=0.,a=.55;for(int i=0;i<6;i++){f+=a*noise(p);p=mat2(1.7,-1.2,1.2,1.7)*p;a*=.51;}return f;}
void main(){vec3 d=normalize(v);float h=max(d.y,0.);vec2 p=d.xz/(h+.16);
float f=fb(p*1.65+time*.009);vec3 c=mix(vec3(.79,.39,.78),vec3(.025,.013,.115),smoothstep(-.12,.51,h));
c+=vec3(.26,.12,.65)*smoothstep(.39,.8,f)*(.5+h);c=mix(c,vec3(.13,.25,.68)+vec3(.9,.65,.58)*smoothstep(.43,.88,f),day);
vec2 q=d.xy/(abs(d.z)+.6)*310.;float star=hash(floor(q));c+=(1.-day)*step(.983,star)*(1.-smoothstep(.02,.31,length(fract(q)-.5)))*(.8+.24*sin(time*2.+star*490.));
vec3 m=normalize(vec3(-.227,.486,-1.));float a=distance(d,m);float b=fb(d.xy*19.);c+=(1.-day)*(vec3(.32,.33,.68)*exp(-a*7.)+vec3(.5,.4,.7)*exp(-abs(a-.119)*80.));
c=mix(c,vec3(.54,.51,.89)+vec3(.51,.5,.18)*smoothstep(.27,.75,b)+(a*.8), (1.-day)*(1.-smoothstep(.117,.12,a)));
gl_FragColor=vec4(c,1.);}`}))
scene.add(sky)
// Batch static geometry with independent texture scales and vertex colours.
const batches=new Map,solid='lit',lit='light',cube=new T.BoxGeometry,ballGeo=new T.SphereGeometry(1,12,9),shapes={}
function part(geo,x,y,z,w,h,d,c,mat=solid,u=1,v=1,rx=0,ry=0,rz=0){
let b=batches.get(mat);if(!b){b={p:[],n:[],c:[],uv:[],i:[]};batches.set(mat,b)}
let q=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),a=geo.attributes,k=b.p.length/3,color=new C(c),vec=new V
for(let i=0;i<a.position.count;i++){vec.fromBufferAttribute(a.position,i);vec.set(vec.x*w,vec.y*h,vec.z*d).applyQuaternion(q);b.p.push(x+vec.x,y+vec.y,z+vec.z);vec.fromBufferAttribute(a.normal,i);vec.set(vec.x/w,vec.y/h,vec.z/d).normalize().applyQuaternion(q);b.n.push(vec.x,vec.y,vec.z);b.c.push(color.r,color.g,color.b);if(geo===cube){
let side=Math.abs(a.normal.getX(i)),top=Math.abs(a.normal.getY(i))
u=(side?d:w)/4;v=(top?d:h)/4
}else if(geo.type==='CylinderGeometry'&&Math.abs(a.normal.getY(i))>.99){u=v=w*.42}
b.uv.push(a.uv.getX(i)*u,a.uv.getY(i)*v)}
for(let i of geo.index.array)b.i.push(i+k)}
function box(x,y,z,w,h,d,c,m,rz=0,ry=0,rx=0){part(cube,x,y,z,w,h,d,c,m,Math.max(w,d)/5,(m===road?d:h)/5,rx,ry,rz)}
function orb(x,y,z,w,h,d,c,m,rz=0,ry=0){part(ballGeo,x,y,z,w,h,d,c,m,1,1,0,ry,rz)}
function cyl(x,y,z,top,bot,h,c,m,n=12,rz=0,rx=0){let a=top/bot,id=a+'_'+n;part(shapes[id]??=new T.CylinderGeometry(a,1,1,n),x,y,z,bot,h,bot,c,m,bot*1.2,h/5,rx,0,rz)}
function light(x,y,z,c,p,dist){let l=new T.PointLight(c,p,dist,1.55);l.position.set(x,y,z);scene.add(l);return l}
const slate=0x9389a5,edge=0xc0b7cc,roof=0x35316c,gold=0xffb345,wood=0x673c32
function tower(x,y,z,R,h,spire=true){
cyl(x,y+h/2,z,R,R*1.09,h,slate,wall,20)
for(let a of [0,.28,h*.52,h-1,h-.55,h])cyl(x,y+a,z,R*1.16,R*1.14,.28,edge,wall,20)
for(let j=0;j<10;j++){let a=tau*j/10,s=sin(a),c=cos(a)
box(x+s*R,y+h+.42,z+c*R,R*.4,.92,R*.35,slate,wall,0,a)
for(let k of [.31,.76]){let f=R*(1.09-.09*k);box(x+s*f,y+h*k,z+c*f,.38,1.55,.14,0x211933,solid,0,a);box(x+s*(f+.075),y+h*k,z+c*(f+.075),.19,1.28,.04,j%3?gold:0xb5caff,lit,0,a)}}
if(spire){for(let j=0;j<3;j++)cyl(x,y+h+R*(.91+j*1.14),z,R*(.52-j*.26),R*(1.29-j*.36),R*1.85,roof,tile,16)
orb(x,y+h+R*4.12,z,.2,.29,.2,gold,lit);cyl(x,y+h+R*4.12+1,z,0,.085,2,gold)}}
function island(x,y,z,R){cyl(x,y-R*.64,z,R,R*.19,R*1.28,0x55476b,rough,16);cyl(x,y-.22,z,R,R,.45,0x467354,rough,24)
for(let i=0;i<32;i++){let a=i*tau/32;cyl(x+sin(a)*R*.86,y-R*.36,z+cos(a)*R*.86,R*.16,R*.02,R*(.48+r()*.26),0x55496b,rough,6)}}
island(0,4,-30,20)
box(0,11,-19,18,14,5,slate,wall)
box(0,14,-30,16,20,14,slate,wall)
for(let x=-7;x<=7;x+=2)box(x,24.6,-23,1.2,1.5,1.2,edge,wall)
for(let s of [-1,1]){
tower(s*5,4,-16,1.8,16);tower(s*7,4,-26,2.45,22);tower(s*13,4,-27,2.2,11);tower(s*10,4,-38,3,17)
box(s*11,7,-32,3,6,12,slate,wall)}
tower(0,22,-34,3,7)
for(let i=0;i<35;i++){let x=(i-17)*.174,h=6+Math.sqrt(9-x*x);box(x,4+h/2,-16.32,.18,h,.15,0xcac1ff,lit)}
for(let i=0;i<=22;i++){let a=P*i/22;box(3.34*cos(a),10+3.34*sin(a),-16,.65,.89,1,i%2?edge:slate,wall,a-P/2)}
for(let s of [-1,1]){
box(s*3.34,7,-16,.84,6,.99,edge,wall)
for(let j=0;j<4;j++){let x=.4+j*.73,h=6+Math.sqrt(9-x*x);box(s*x,4+h/2,-16.05,.17,h,.3,roof)}
for(let j=0;j<3;j++)box(s*1.48,5.3+j*2.35,-15.86,3.55,.21,.23,roof,solid,s*(j===1?.6:-.6))}
glow(0,8,-15,16,0x826bff);light(0,8,-12,0x785aff,115,16)
const slope=.1, floor=z=>Math.max(0,(24-z)*slope)
box(0,1.25,4,7,1.5,41,slate,road,0,0,Math.atan(slope))
for(let s of [-1,1]){
box(s*3.4,2.12,4,.65,2.1,41,slate,wall,0,0,Math.atan(slope))
for(let j=0;j<=40;j++){let z=24-j,y=floor(z)
box(s*3.4,y+1.24,z,.79,.24,.99,edge,wall)
if(j%2===0)box(s*3.4,y+1.61,z,.7,.55,.72,slate,wall)
if(j%10===0)cyl(s*3.48,(y-24)/2,z,1.05,1.42,y+24,slate,wall)
if(j%4===1){for(let k=-2;k<=2;k++){let h=.42+r()*.76,x=s*(2.68+.17*k);cyl(x,y+h*.32,z+.15,.145,.12,h*.75,0x887aff,solid,5,-k*.22);cyl(x+k*.094,y+h*.81,z+.15,0,.154,h*.4,0xb5caff,lit,5,-k*.22)}
glow(s*2.62,y+.49,z+.2,4.2,0x594aff,1)}}
}
for(let z of [1,12,22])light(0,floor(z)+2.4,z,0x4233ff,12,9)
for(let i=0;i<115;i++){let z=23-r()*37,x=(r()-.5)*5.95;glow(x,floor(z)+.1,z,.1+r()*.38,0x968cff,1)}
const water=canvas(256,(g,n)=>{g.fillStyle='#7773ec';g.fillRect(0,0,n,n);for(let i=0;i<850;i++){g.fillStyle='#e7eaff36';g.fillRect(r()*n,r()*n-10,1+r()*4,10+r()*87)}})
for(let s of [-1,1]){
let geo=new T.PlaneGeometry(7,1,16,30),pos=geo.attributes.position
for(let i=0;i<pos.count;i++){let t=.5-pos.getY(i),x=pos.getX(i);pos.setXYZ(i,s*9.1+x,4.14-t*t*33,-20+17*t+Math.sqrt(400-(9.1*s+x)**2)*.52+sin(i)*.08)}
let mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map:water,side:T.DoubleSide}));scene.add(mesh)
for(let j=0;j<20;j++)glow(s*12+r()*9-4,-16-r()*6,-10+r()*6,14,0xaabaff,.5)
for(let j=0;j<6;j++){let x=s*(25+r()*48),z=-33+r()*55,y=2+r()*22;island(x,y,z,3+r()*4);tower(x,y,z,1.1,4+r()*6)}
}
water.repeat.set(2,3)
for(let j=0;j<94;j++){let a=j*tau/94,R=88+r()*70,h=25+r()*60;cyl(sin(a)*R,-34+h/2,cos(a)*R,.1,18+r()*18,h,0x423776,rough,7,r()*.48-.24)}
box(0,-25,0,350,2,350,0xafabff,lit)
for(let j=0;j<80;j++)glow(r()*160-80,-18+r()*7,r()*160-80,22+r()*37,0xada0fc,.4)
function pine(x,z,h,y=0){cyl(x,y+h*.32,z,.1,h*.041,h*.64,wood,rough,7)
for(let j=0;j<5;j++){let w=h*(.206-j*.032),Y=y+h*(.37+j*.133)
cyl(x,Y,z,0,w,h*.36,j%2?0x195352:0x154348,rough,9)
for(let k=0;k<6;k++){let a=k*tau/6;cyl(x+w*.72*sin(a),Y-h*.124,z+w*.72*cos(a),w*.32,.012,h*(.12+r()*.12),0x21544e,rough,4)}}}
island(14,0,53,36)
for(let i=0;i<145;i++){let a=r()*tau,R=7+r()*23,x=sin(a)*R,z=42+cos(a)*R;if(Math.hypot(x-14,z-53)>35||Math.abs(x)<4||Math.abs(z-44)<3||x>24)continue;pine(x,z,4+r()*13)}
for(let j=0;j<700;j++){let x=r()*35-15,z=27+r()*34;if(Math.hypot(x-14,z-53)>34||Math.abs(x)<3)continue
let h=.13+r()*.38;for(let s of [-1,0,1])cyl(x+s*.11,h*.42,z,0,.065,h,0x72974a,solid,3,-s*.55)
if(j%12===0){cyl(x,.3,z,.06,.12,.6,edge);orb(x,.59,z,.33,.23,.33,j%3?0xff7598:gold,lit);glow(x,.59,z,1.6,0xff8822)}}
function shadow(x,z,w,d,y=.018){
let m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:halo,color:0x050314,opacity:.94,transparent:true,depthWrite:false}));m.rotation.x=-P/2;m.position.set(x,y,z);scene.add(m)}
for(let j=0;j<175;j++){let a=r()*tau,R=1+r()*4.1;orb(cos(a)*R,.02,sin(a)*R+42,.16+r()*.24,.05+r()*.07,.15+r()*.2,j%2?0x82736e:0x636070,rough)}
for(let j=0;j<50;j++){let x=r()*12-6,z=37+r()*11;if(Math.hypot(x,z-42)<3.3)continue
for(let k=-2;k<=2;k++)cyl(x+k*.064,.14,z,0,.052,r()*.3+.26,0x579542,solid,3,-k*.32)}
shadow(0,42,6,6,.13)
const flames=[]
function fire(x,y,z,f){for(let j=0;j<12;j++){let a=j*tau/12
orb(x+sin(a)*f,y+.1*f,z+cos(a)*f,.32*f,.24*f,.32*f,slate,rough)
if(j%3===0)box(x,y+.31*f,z,.26*f,.25*f,1.57*f,wood,rough,0,a,.25)}
for(let j=0;j<12;j++){let m=new T.Mesh(new T.ConeGeometry((.16+r()*.22)*f,1,6),new T.MeshBasicMaterial({color:[0xff5311,0xffac20,0xffec83][j%3]}));m.position.set(x+(r()-.5)*f,y,z+(r()-.5)*f);scene.add(m);flames.push({m,f,y,j})}
glow(x,y+.95*f,z+.47*f,6*f,0xff530b,.95);glow(x,y+.84*f,z+.54*f,2.8*f,0xffba24,.85)}
fire(0,.1,42,.78);const camp=light(0,1.4,42,0xff7926,18,10)
for(let s of [-1,1]){fire(s*3.4,2.38,14,.49);fire(s*3.4,4.4,-6,.49)}
function person(x,z,a,wizard,color){
shadow(x,z,4,4,.145);let f=wizard?1.38:1,skin=0xe99568,hair=0xf5edee,hat=wizard?0x231440:0xd32327
function loc(u,v,d){return [x+f*(u*cos(a)+d*sin(a)),v*f,z+f*(d*cos(a)-u*sin(a))]}
function o(u,v,d,b,h,l,c,t=0){orb(...loc(u,v,d),b*f,h*f,l*f,c,solid,t,a)}
cyl(x,.25,z,.45,.54,.5,wood,rough)
cyl(x,1*f,z,.29*f,.59*f,1.22*f,color)
o(0,1.74,0,.49,.5,.44,skin)
o(0,1.4,.29,.45,.41,.26,hair)
for(let j=-3;j<=3;j++)cyl(...loc(j*.102,1.16+Math.abs(j)*.067,.51-.013*j*j),.125*f,.005*f,(.94-Math.abs(j)*.1)*f,hair,solid,7)
for(let s of [-1,1]){
o(.5*s,1.78,0,.19,.09,.13,skin,s*.52)
o(.17*s,1.81,.402,.101,.078,.049,0xfff9d1);o(.17*s,1.8,.447,.041,.059,.03,0x241224)
o(.18*s,1.93,.405,.16,.048,.067,hair,s*.19)
o(.18*s,1.53,.511,.24,.093,.092,hair,-s*.33)
o(.46*s,1.13,.14,.18,.38,.2,color,s*.42)
o(.59*s,.948,.36,.15,.145,.16,skin)
o(.285*s,.31,.52,.225,.21,.38,0x342136)}
o(0,1.66,.52,.16,.16,.19,skin)
o(0,2.106,0,wizard?.97:.55,.115,wizard?.87:.55,hat)
cyl(x,2.52*f,z,.197*f,.546*f,.85*f,hat,rough,16)
cyl(x-.154*f,3.21*f,z,0,.207*f,.72*f,hat,rough,16,.47)
if(wizard){let [X,Y,Z]=loc(.62,1.22,.42);cyl(X,Y,Z,.06,.087,Y*2,wood,rough);orb(X,Y*2,Z,.135,.24,.135,0xffbe47,lit);glow(X,Y*2,Z,1.4,gold)}}
person(0,39.46,0,true,0x332997);person(-2.28,41.4,1,false,0x425ab5);person(2.4,41,-.98,false,0x4c792a);person(-2.15,43.74,2.2,false,0x7f344b)
for(let s of [-1,1]){let x=s*1.52,z=43.28;orb(x,.49,z,.33,.53,.29,0x4e973a);orb(x,.94,z,.44,.28,.36,0x58ab38)
for(let k of [-1,1]){orb(x+k*.21,1.15,z,.14,.16,.145,0xfffddc);orb(x+k*.21,1.17,z-.12,.078,.09,.06,0x110e21);orb(x+k*.33,.19,z,.23,.19,.39,0x448232)}}
const rune=canvas(512,g=>{g.strokeStyle='#ffcb53';g.shadowColor='#ff6b0a';g.shadowBlur=14;g.lineWidth=4;g.beginPath();for(let j=0;j<16;j++){let a=tau*j/16,h=j%2?104:192;g.lineTo(256+h*sin(a),256+h*cos(a))}g.closePath();g.stroke();for(let h of [74,152,211]){g.beginPath();g.arc(256,256,h,0,tau);g.stroke()}g.font='90px Georgia';g.fillStyle='#ffe48d';g.fillText('☽',215,284)})
let sigil=glow(-2,5.25,39,2.7,0xffca64,1,rune)
for(let j=0;j<3;j++)glow(-3+j*.77,4.18+j*.23,40,.72,gold,1,rune)
// Village
island(46,0,46,22)
box(44,.015,46,7,.13,35,0xb4a193,road);box(32,.01,44,21,.11,4,0xb4a193,road)
function house(x,z,a,j){
shadow(x,z,14,14,.095);function b(u,y,d,w,h,l,c,m,rz=0){box(x+cos(a)*u+sin(a)*d,y,z+cos(a)*d-sin(a)*u,w,h,l,c,m,rz,a)}
b(0,2.24,0,6,4.5,6,0xfed795,rough);b(0,.52,0,6.24,1,6.23,edge,wall)
b(0,4.52,0,4.22,4.22,5.98,0xffdea6,rough,P/4)
for(let s of [-1,1]){
b(1.7*s,5.95,0,5.22,.31,7.2,[0x2d8388,0x954135,0x525284][j%3],tile,-s*.8)
b(1.7*s,5.9,3.56,5.29,.22,.21,wood,solid,-s*.8)
b(3*s,2.3,0,.21,4.6,6.1,wood,solid)
b(1.99*s,3.54,3.09,2.33,.16,.18,wood,solid,s*.66)
for(let y of [1.73,3.49]){b(s*1.74,y,3.15,1.01,1.24,.1,gold,lit);for(let t of [-1,0,1]){b(s*1.74+t*.55,y,3.24,.085,1.4,.1,wood);b(s*1.74,y+t*.65,3.24,1.19,.08,.1,wood)}}
}
for(let t of [-3,-.74,0,.74,3])b(t,2.24,3.04,.18,4.46,.21,wood)
for(let y of [2.67,4.49])b(0,y,3.07,6.3,.22,.22,wood)
b(0,1.21,3.18,1.42,2.39,.18,0x683824,rough);b(0,5.72,3.02,.16,2.45,.17,wood);b(1.54,6.84,-1,.87,3.2,.88,slate,wall)
}
for(let j=0;j<4;j++)for(let s of [-1,1])if(!(j===1&&s===-1))house(44+s*7.7,35+j*8,-s*1.57,j+(s+1))
house(44,30,0,0)
const sun=0xff651a
orb(44,19,21,8,8,6.45,sun,rough)
for(let j=0;j<24;j++){let a=j*tau/24;glow(44+sin(a)*9,19+cos(a)*9,22.3,5,0xff6711,.85);cyl(44+sin(a)*9,19+cos(a)*9,21,0,1.25,5,0xff9419,lit,8,-a)}
for(let s of [-1,1]){orb(44+s*3,19.65,26.75,2.21,1.48,1.08,0xff9634,rough);orb(44+s*3,19.15,27.72,1.88,.18,.25,0x5c2019,solid,s*.12);orb(44+s*3,21.52,26.58,2.36,.42,.36,0x922a12,rough,s*.18);orb(44+s*4,17.42,26.8,2,1.59,1.08,sun,rough)}
orb(44,18.25,27.48,.93,2,1.11,0xfe8a39,rough);orb(44,15.5,27,2.23,.52,.48,0xb53322);orb(44,15.56,27.44,2,.093,.088,0x64171a)
glow(44,19,29,39,0xff5d16,.71);light(44,20,35,0xff7025,410,25)
// The keeper faces the gate.
const steel=0x9aa2c1,iron=0x39314d
function keeper(x,z){
const y=floor(z)+.04
function piece(u,v,d,w,h,l,c=steel){orb(x+u,y+v,z+d,w,h,l,c)}
for(let s of [-1,1]){
piece(s*.18,.59,s*.1,.125,.51,.14,iron)
piece(s*.18,.32,s*.1,.14,.275,.155)
piece(s*.18,.11,s*.1-.075,.15,.11,.235,iron)
piece(s*.38,1.42,0,.218,.193,.227)
piece(s*.477,1.24,0,.112,.227,.122,iron)
piece(s*.51,1.06,0,.12,.17,.13)
piece(s*.52,.91,0,.09,.116,.111,iron)}
cyl(x,y+.91,z,.29,.41,.42,iron,rough)
piece(0,1.31,0,.384,.39,.251)
cyl(x,y+1.068,z,.34,.34,.115,wood)
piece(0,1.836,0,.234,.306,.24)
cyl(x,y+1.755,z,.241,.242,.085,iron)
cyl(x,y+2.06,z,.012,.191,.275,steel)
box(x,y+1.328,z+.247,.065,.37,.025,gold)
box(x,y+1.394,z+.247,.22,.059,.025,gold)
cyl(x+.52,y+.785,z,.022,.022,.226,iron)
cyl(x+.52,y+.613,z,.09,.118,.24,0xffd452,lit,6)
for(let v of [.47,.75])cyl(x+.52,y+v,z,.103,.15,.074,iron,solid,6)
glow(x+.52,y+.62,z+.14,1.34,0xff9f10,1)
light(x+.52,y+.71,z+.25,0xff9a27,2.4,3)
}
keeper(-.38,18.3)
const flock=[]
for(let j=0;j<7;j++){
let bat=new T.Group();scene.add(bat);flock.push(bat)
for(let s of [-1,1]){
let sh=new T.Shape();sh.moveTo(0,0);sh.quadraticCurveTo(.47,.78,1.17,.23);sh.lineTo(1.38,-.16);sh.quadraticCurveTo(.82,.09,.74,-.27);sh.quadraticCurveTo(.37,-.07,0,-.55)
let wing=new T.Mesh(new T.ShapeGeometry(sh),new T.MeshBasicMaterial({color:0x100b23,side:T.DoubleSide}));wing.scale.x=s;bat.add(wing)}}

for(let [m,b] of batches){let g=new T.BufferGeometry()
for(let [k,v] of Object.entries({position:b.p,normal:b.n,color:b.c,uv:b.uv}))g.setAttribute(k,new T.Float32BufferAttribute(v,k==='uv'?2:3))
g.setIndex(b.i);let map=m.isTexture?m:null
let material=m===lit?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshPhongMaterial({vertexColors:true,map,bumpMap:map,bumpScale:.21,shininess:14,specular:m===road?0x8980bb:0x242037})
scene.add(new T.Mesh(g,material))}
batches.clear()
const motes=new T.BufferGeometry(),dots=[]
for(let i=0;i<1100;i++)dots.push((r()-.5)*18,r()*8,r()*68-18)
motes.setAttribute('position',new T.Float32BufferAttribute(dots,3))
const dust=new T.Points(motes,new T.PointsMaterial({map:halo,color:0xffe6cc,size:.175,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));scene.add(dust)
let views=[['De Maanbrug',0,3.05,24,.121,0],['Sintelwoud',0,2.55,50,.035,0],['De Magiër',2.36,1.82,44.28,.19,.52],['Zonnedal',44,2.7,51,.355,0]],view=0,yaw=0,pitch=0
function go(i){view=(i+views.length)%views.length;let [n,x,y,z,p,a]=views[view];$('name').textContent='✧  '+n+'  ✧';cam.position.set(x,y,z);yaw=a;pitch=p}
go(+location.hash.slice(1)||0)
$('prev').onclick=()=>go(view-1);$('next').onclick=()=>go(view+1);$('name').onclick=()=>go(view)
let keys={},dx=0,dz=0,look=null,stick=null,lx,ly
onkeydown=e=>{keys[e.code]=1;if(e.key==='h')document.querySelectorAll('nav,aside,#tip,#pad').forEach(el=>el.style.visibility=el.style.visibility?'':'hidden');if(e.key==='r')go(view);if(+e.key>=1&&+e.key<=4)go(+e.key-1)}
onkeyup=e=>keys[e.code]=0
let pad=$('pad'),knob=pad.firstChild
function move(e){if(e.pointerId===stick){let b=pad.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,d=Math.max(36,Math.hypot(x,y));dx=x/d;dz=y/d;knob.style.transform='translate('+dx*33+'px,'+dz*33+'px)'}
if(e.pointerId===look){yaw-=(e.clientX-lx)*.005;pitch=T.MathUtils.clamp(pitch-(e.clientY-ly)*.005,-1.55,1.55);lx=e.clientX;ly=e.clientY}}
onpointerdown=e=>{let el=e.target;if(pad.contains(el)){stick=e.pointerId;move(e)}else if(el===renderer.domElement){look=e.pointerId;lx=e.clientX;ly=e.clientY}else if(el.id==='up'||el.id==='down')keys[el.id]=1;el.setPointerCapture(e.pointerId)}
onpointermove=move
onpointerup=onpointercancel=e=>{if(e.pointerId===stick){stick=null;dx=dz=0;knob.style.transform=''}if(e.pointerId===look)look=null;if(e.target.id)keys[e.target.id]=0}
onblur=()=>{keys={};dx=dz=0;stick=look=null;knob.style.transform=''}
let clock=new T.Clock,t=0
function draw(){
let dt=Math.min(.07,clock.getDelta());t+=dt
flock.forEach((b,j)=>{let a=t*.22+j*.84;b.position.set(17*sin(a),15+6*sin(3*a+j),-16+9*cos(a));b.rotation.y=.53*sin(a);b.children.forEach((w,i)=>w.rotation.z=(i?1:-1)*.63*sin(t*6+j))})
let speed=dt*(keys.ShiftLeft?19:6),k=c=>keys[c]||0
cam.rotation.set(pitch,yaw,0,'YXZ')
cam.translateX(speed*(dx+k('KeyD')-k('KeyA')));cam.translateZ(speed*(dz+k('KeyS')-k('KeyW')))
cam.position.y+=speed*(k('up')+k('KeyE')+k('Space')-k('KeyQ')-k('down'))
let day=T.MathUtils.smoothstep(cam.position.x,19,39)
sky.position.copy(cam.position);sky.material.uniforms.day.value=day;sky.material.uniforms.time.value=t
ambient.intensity=1.35+day;key.intensity=2.1+day*1.3;key.color.set(0xb7caff).lerp(new C(0xffe2b2),day)
water.offset.y=t*.62;dust.position.y=.6*sin(t*.71);dust.position.x=sin(t*.32);sigil.material.rotation=t*.24
camp.intensity=18+sin(t*12)*2+sin(t*17)
for(let {m,f,y,j} of flames){m.scale.y=f*(1.02+.58*sin(t*7+j*3)+.29*sin(t*11+j));m.position.y=y+.32*f+m.scale.y*.5;m.rotation.z=.23*sin(t*6+j)}
renderer.render(scene,cam);requestAnimationFrame(draw)}
draw()
