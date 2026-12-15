// Nachtgetij • an original, looping score for Vespervale
(()=>{
 const button=document.getElementById('sound'),pick=document.getElementById('song'),player=new Audio()
 let ctx,out,echo,time,beat=0,on=false,url,custom=false
 const chords=[[38,45,53,60,64],[34,41,50,57,60],[41,48,55,57,64],[36,43,52,55,62],[38,45,53,57,65],[31,38,46,53,57],[34,41,50,53,60],[33,40,52,58,61]]
 const tune=[76,77,81,76,74,72,69,72,77,81,84,83,79,76,74,72,74,76,77,81,79,77,74,69,72,74,77,76,73,69,64,73]
 function tone(note,at,duration,amp,wave='sine',attack=.02,detune=0){
  let o=ctx.createOscillator(),v=ctx.createGain()
  o.type=wave;o.frequency.value=440*2**((note-69)/12);o.detune.value=detune
  v.gain.setValueAtTime(.0001,at);v.gain.exponentialRampToValueAtTime(amp,at+attack)
  v.gain.exponentialRampToValueAtTime(.0001,at+duration)
  o.connect(v);v.connect(out);v.connect(echo);o.start(at);o.stop(at+duration+.01)}
 function tick(){
  if(!on||custom||!ctx)return
  if(time<ctx.currentTime)time=ctx.currentTime+.04
  while(time<ctx.currentTime+.52){
   let bar=Math.floor(beat/8)%8,i=beat%8,c=chords[bar]
   if(!i)c.forEach((n,j)=>{tone(n,time,8,.112,'triangle',1.31,-5);tone(n,time,7.8,.112,'sine',1.16,6)})
   if(i%2===0){let m=tune[bar*4+i/2]
    tone(m,time,3.8,.083,'sine',.055);tone(m+12,time,2,.017);tone(m+19,time,1.3,.011)}
   tone(c[[1,2,3,4,2,3,4,3][i]]+12,time,1.83,.038,'triangle')
   beat++;time+=.433
  }}
 function create(){
  ctx=new (window.AudioContext||window.webkitAudioContext)()
  out=ctx.createGain();out.gain.value=.49;out.connect(ctx.destination)
  echo=ctx.createConvolver()
  let b=ctx.createBuffer(2,ctx.sampleRate*4,ctx.sampleRate)
  for(let ch=0;ch<2;ch++){let a=b.getChannelData(ch);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length)**3}
  echo.buffer=b;echo.connect(out);time=ctx.currentTime+.06;setInterval(tick,160)}
 function label(){button.textContent=on?'♫  Aan':'♫  Uit';button.setAttribute('aria-pressed',String(on))}
 function failed(){on=false;custom=false;label();button.textContent='Opnieuw'}
 button.onclick=async()=>{try{
  on=!on;label()
  if(custom){if(on)await player.play();else player.pause();return}
  if(!ctx)create()
  if(on){await ctx.resume();tick()}else await ctx.suspend()
 }catch{failed()}}
 pick.onchange=async()=>{let file=pick.files[0];if(!file)return
  if(ctx)ctx.suspend()
  player.pause();if(url)URL.revokeObjectURL(url)
  url=URL.createObjectURL(file);player.src=url;player.loop=true;custom=true;on=true;label()
  try{await player.play()}catch{failed()}}
})()
