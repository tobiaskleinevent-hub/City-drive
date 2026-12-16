// One metre lattice. The river bed and building pads constrain the surrounding slopes.
function makeRelief(river){
 const W=265,H=413,N=W*H,index=(x,z)=>x+123+z*W
 let field=new Float32Array(N),next=new Float32Array(N)
 for(let z=0;z<H;z++)for(let x=-123;x<=141;x++){
 let h=5+2.6*sin(.073*x+.045*z)+2.5*cos(.107*z-.033*x)+1.4*sin(.17*x+.09*z)
 for(let [u,v,rise,radius] of [[-56,133,10,26],[69,145,9,26],[-47,219,8,22],[85,284,10,27],[-79,358,11,25],[53,376,12,30],[2,62,3,14]])
 h+=rise*Math.exp(-((x-u)**2+(z-v)**2)/(radius*radius))
 field[index(x,z)]=Math.max(1,h)
 }
 const pads=[]
 function pad(x,z,w,d,y){pads.push([x,z,w,d,y])}

 // Heights in metres above the waterline.

 pad(0,22,10,7,0);pad(0,42,8,7,0)
 pad(-44,30,7,7,4.2);pad(-44,57,7,4,3.8);pad(-57,44,5,5,5.3)
 pad(48,44,17,21,5);pad(62,46,6,6,5)
 pad(14,106,20,22,0);pad(14,137,5,16,0)
 pad(14,87,5,10,0);pad(-21,44,8,4,0)
 pad(17,214,11,20,0)
 for(let [x,z,h] of [[51,71,5],[51,99,.55],[-32,74,3.8],[-24,102,4.6],[23,153,0],[45,256,0]])pad(x,z,6,7,h)
 pad(-5,196,10,17,0);pad(-33,267,15,17,5.5)
 pad(-48,364,14,24,5.6);pad(8,325,11,15,2)
 pad(64,222,20,15,0);pad(79,336,14,21,14)
 pad(-75,302,15,14,10);pad(41,281,14,13,2.8)
 for(let [x,z,w,d,y] of pads){
 let r=Math.ceil(y/.33)+4
 for(let v=Math.max(2,z-d-r);v<=Math.min(H-2,z+d+r);v++)
 for(let u=Math.max(-120,x-w-r);u<=Math.min(138,x+w+r);u++){
 let dist=Math.hypot(Math.max(0,Math.abs(u-x)-w),Math.max(0,Math.abs(v-z)-d))
 let i=index(u,v)
 field[i]=Math.max(field[i],y-.33*dist)
 }}
 for(let [x,z,w,d,y] of pads)
 for(let v=z-d;v<=z+d;v++)field.fill(y,index(x-w,v),index(x+w+1,v))
 for(let {x,z} of river)for(let v=Math.floor(z-6);v<=z+6;v++)for(let u=Math.floor(x-6);u<=x+6;u++)
 if((x-u)**2+(z-v)**2<36)field[index(u,v)]=0
 // Bound gradients from each direction, then soften ridgelines.
 for(let dir of [1,-1]){
 for(let z=dir>0?1:H-2;z>0&&z<H-1;z+=dir)
 for(let x=dir>0?1:W-2;x>0&&x<W-1;x+=dir){
 let i=x+z*W,j=i-dir*W
 field[i]=Math.min(field[i],field[i-dir]+.37,field[j]+.37,field[j-1]+.52,field[j+1]+.52)
 }}
 for(let j=0;j<7;j++){
 for(let i=W+1;i<N-W-1;i++)next[i]=(field[i]*4+field[i-W]+field[i+W]+field[i-1]+field[i+1])*.125
 ;[field,next]=[next,field]}
 // Spread the climb between the potion hall and the high castle over the full saddle.
 for(let z=281;z<390;z++)for(let x=34;x<128;x++){
 let dist=Math.hypot(Math.max(0,Math.abs(x-79)-13),Math.max(0,Math.abs(z-336)-20))
 let i=index(x,z);field[i]=Math.max(field[i],14-.49*dist)
 }
 // Keep foundations level and the entire water ribbon clear after smoothing.
 for(let [x,z,w,d,y] of pads)
 for(let v=z-d-2;v<=z+d+2;v++)for(let u=x-w-2;u<=x+w+2;u++){
 let blend=T.MathUtils.smoothstep(Math.max(Math.abs(u-x)-w,Math.abs(v-z)-d),-2,3)
 let i=index(u,v)
 field[i]=y+(field[i]-y)*blend
 }
 for(let {x,z} of river)for(let v=Math.floor(z-5);v<=z+5;v++)for(let u=Math.floor(x-5);u<=x+5;u++)
 if((x-u)**2+(z-v)**2<22)field[index(u,v)]=0
 return (x,z)=>{
 if(z<16||z>410||x< -120||x>138)return 0
 let u=Math.floor(x),v=Math.floor(z),i=index(u,v),a=x-u,b=z-v
 return a+b<=1?field[i]*(1-a-b)+field[i+1]*a+field[i+W]*b:
 field[i+W+1]*(a+b-1)+field[i+1]*(1-b)+field[i+W]*(1-a)
 }
}

// Split paving along the exact same triangle edges as the terrain.
function pave(rows,y,color,texture){
 const pos=[],uv=[],ix=[]
 function cut(poly,axis){
 if(axis===3){
 let k=pos.length/3
 for(let [x,z] of poly){pos.push(x,y+elevation(x,z),z);uv.push(x/4,z/4)}
 for(let i=2;i<poly.length;i++)ix.push(k,k+i-1,k+i)
 return}
 const coord=p=>axis===2?p[0]+p[1]:p[axis]
 let a=poly.at(-1),line=Math.floor(Math.min(...poly.map(coord))+1e-6)+1
 if(Math.max(...poly.map(coord))<=line+1e-6)return cut(poly,axis+1)
 let left=[],right=[]
 for(let b of poly){
 let u=coord(a)-line,v=coord(b)-line
 if(u*v<0){
 let f=u/(u-v),p=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]
 left.push(p);right.push(p)}
 if(v<=0)left.push(b)
 if(v>=0)right.push(b)
 a=b}
 cut(left,axis+1);cut(right,axis)
 }
 for(let i=1;i<rows.length;i++){
 let [a,b]=rows[i-1],[c,d]=rows[i]
 cut([a,c,b],0);cut([b,c,d],0)}
 let g=new T.BufferGeometry()
 g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
 part(g,0,0,0,1,1,1,color,texture)
}

function buildHills(){
 // Share interior vertices. Extend the last few centimetres to a solid cliff face.
 const pos=[],uv=[],colors=[],ix=[],tint=new C(),cache=new Map()
 function vertex(x,z){
 let key=z*300+x
 if(cache.has(key))return cache.get(key)
 let i=pos.length/3,h=elevation(x,z)
 pos.push(x,h-.018,z);uv.push(x/4,z/4)
 let slope=Math.hypot(elevation(x+1,z)-h,elevation(x,z+1)-h)
 tint.setHex(0x345843).lerp(new C(0x71628a),T.MathUtils.smoothstep(slope,.18,.39)*.84)
 tint.multiplyScalar(.94+.1*sin(x*.32+z*.13)+.085*cos(z*.41)+h*.017)
 colors.push(tint.r,tint.g,tint.b);cache.set(key,i);return i}
 function cliff(x,z,u,v){
 let a=elevation(x,z)-.018,b=elevation(u,v)-.018,k=pos.length/3,w=Math.hypot(u-x,v-z)/4
 pos.push(x,a,z,u,b,v,x,-27,z,u,-27,v)
 uv.push(0,a/4,w,b/4,0,-6.75,w,-6.75)
 for(let j=0;j<4;j++)colors.push(.085,.061,.17)
 ix.push(k,k+1,k+2,k+2,k+1,k+3)}
 for(let z=18;z<400;z++){
 let [l,r]=shore(z),[m,s]=shore(z+1)
 let a=Math.ceil(l),b=Math.ceil(m),c=Math.floor(r),d=Math.floor(s)
 if(a>l)ix.push(vertex(l,z),vertex(m,z+1),vertex(a,z))
 if(b>m)ix.push(vertex(a,z),vertex(m,z+1),vertex(b,z+1))
 while(a<c||b<d){
 let i=vertex(a,z),j=vertex(b,z+1)
 if(a<c&&(a<=b||b===d))ix.push(i,j,vertex(++a,z))
 else ix.push(i,j,vertex(++b,z+1))}
 if(c<r)ix.push(vertex(c,z),vertex(d,z+1),vertex(r,z))
 if(d<s)ix.push(vertex(r,z),vertex(d,z+1),vertex(s,z+1))
 cliff(m,z+1,l,z);cliff(r,z,s,z+1)}
 for(let z of [18,400]){
 let [l,r]=shore(z)
 for(let x=l;x<r;x++)z===18?cliff(x,z,x+1,z):cliff(x+1,z,x,z)}
 let g=new T.BufferGeometry()
 g.setIndex(ix)
 for(let [name,data,size] of [['position',pos,3],['uv',uv,2],['color',colors,3]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
 g.computeVertexNormals()
 let mat=new T.MeshPhongMaterial({map:rough,vertexColors:true,shininess:5,specular:0x151322,side:T.DoubleSide})
 embellish(mat)
 let mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;land.add(mesh)
}
