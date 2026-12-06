const W=1920,H=1080,CW=420,GAP=60,SPEEDS=[26,20,32,23],DIRS=[-1,1,-1,1];
const stage=document.getElementById('stage'),colsEl=document.getElementById('cols'),msg=document.getElementById('msg'),hint=document.getElementById('hint');
let speedK=1,paused=false,cols=[];
function fit(){const s=Math.min(innerWidth/W,innerHeight/H);stage.style.transform='translate('+(innerWidth-W*s)/2+'px,'+(innerHeight-H*s)/2+'px) scale('+s+')'}
addEventListener('resize',fit);fit();
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const QS=new URLSearchParams(location.search);
const SINCE=QS.get('since')?Date.parse(QS.get('since')):null,UNTIL=QS.get('until')?Date.parse(QS.get('until')):null;
function inRange(id){const t=Number((BigInt(id)>>22n)+1288834974657n);return (SINCE===null||t>=SINCE)&&(UNTIL===null||t<=UNTIL)}
function parse(data){
  let tag,sub;if(data&&!Array.isArray(data)){tag=data.tag;sub=data.subtitle;data=data.posts||[]}
  const seen=new Set(),out=[];
  for(const x of data){const s=typeof x==='string'?x:(x.id||x.url||'');const m=String(s).match(/status\/(\d{15,20})/)||String(s).match(/^(\d{15,20})$/);
    if(m&&!seen.has(m[1])&&inRange(m[1])){seen.add(m[1]);out.push({id:m[1]})}}
  return {posts:out,tag,sub};
}
async function load(){
  const q=new URLSearchParams(location.search).get('src');
  if(q){try{return parse(await (await fetch(q)).json())}catch(e){}}
  for(const u of ['data/posts.json']){try{const r=await fetch(u+'?t='+Date.now(),{cache:'no-store'});if(r.ok)return parse(await r.json())}catch(e){}}
  return null;
}
function ask(){
  msg.innerHTML='投稿データ(JSON)をドロップするか、貼り付けてください<small>データを自動で読み込めませんでした</small><textarea id="ta" placeholder="[{&quot;id&quot;:&quot;…&quot;}, …] または URL の一覧"></textarea><button id="go">表示する</button>';
  const go=txt=>{try{start(parse(JSON.parse(txt)))}catch(e){alert('JSONを読み込めませんでした')}};
  document.getElementById('go').onclick=()=>go(document.getElementById('ta').value);
  addEventListener('dragover',e=>e.preventDefault());
  addEventListener('drop',async e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f)go(await f.text())});
}
function ready(){return new Promise(r=>{const t=setInterval(()=>{if(window.twttr&&twttr.widgets&&twttr.widgets.createTweet){clearInterval(t);r()}},100)})}
const OPT={width:CW,dnt:true,lang:'ja',conversation:'none',theme:'light'};
function makeSet(list){const s=document.createElement('div');
  list.forEach(p=>{const w=document.createElement('div');w.className='wrap';s.appendChild(w);
    twttr.widgets.createTweet(p.id,w,OPT).then(e=>{if(!e)w.remove()}).catch(()=>w.remove())});
  return s}
async function start(d){
  if(d.tag)document.getElementById('tag').textContent=d.tag;if(d.sub)document.getElementById('sub').textContent=d.sub;
  const mx=QS.get('max'),MAX=mx==='all'?Infinity:(parseInt(mx,10)>0?parseInt(mx,10):40);
  d.posts.sort((x,y)=>BigInt(y.id)>BigInt(x.id)?1:-1);
  d.posts=d.posts.slice(0,MAX);
  if(!d.posts.length){msg.textContent='投稿が空でした';return}
  msg.textContent='投稿を読み込み中…';await ready();
  document.getElementById('count').textContent='全 '+d.posts.length+' 件の投稿';
  const N=Math.min(4,d.posts.length),lists=Array.from({length:N},()=>[]);
  d.posts.forEach((p,i)=>lists[i%N].push(p));
  const left0=(W-(N*CW+(N-1)*GAP))/2;
  cols=lists.map((l,i)=>{
    const el=document.createElement('div');el.className='col';el.style.left=(left0+i*(CW+GAP))+'px';
    const c={el,list:l,sets:[makeSet(l),makeSet(l)],dir:DIRS[i],speed:SPEEDS[i%4],pos:0,hover:false,L:0};
    c.sets.forEach(s=>el.appendChild(s));colsEl.appendChild(el);
    el.addEventListener('mouseenter',()=>c.hover=true);el.addEventListener('mouseleave',()=>c.hover=false);
    return c});
  await sleep(6000);msg.remove();
  cols.forEach(c=>{c.L=c.sets[0].offsetHeight;while(c.L>0&&c.L*(c.sets.length-1)<H+300){const s=makeSet(c.list);c.sets.push(s);c.el.appendChild(s)}c.pos=c.dir>0?-c.L:0});
  last=performance.now();requestAnimationFrame(tick);
}
let last=0;
function tick(now){
  const dt=Math.min(.1,(now-last)/1000);last=now;
  cols.forEach(c=>{
    const L=c.sets[0].offsetHeight;if(!L)return;c.L=L;
    if(!paused&&!c.hover)c.pos+=c.dir*c.speed*speedK*dt;
    if(c.dir<0&&c.pos<=-L)c.pos+=L;
    if(c.dir>0&&c.pos>=0)c.pos-=L;
    c.el.style.transform='translate3d(0,'+c.pos.toFixed(2)+'px,0)';
  });
  requestAnimationFrame(tick);
}
function toggleFs(){try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}catch(_){}}
addEventListener('keydown',e=>{
  if(e.key===' '){paused=!paused;e.preventDefault()}
  else if(e.key==='f'||e.key==='F')toggleFs();
  else if(e.key==='+'||e.key==='='){speedK=Math.min(3,speedK+.25)}
  else if(e.key==='-'){speedK=Math.max(.25,speedK-.25)}
  else if(e.key==='h'||e.key==='H')hint.classList.toggle('off');
});
setTimeout(()=>hint.classList.add('off'),9000);
load().then(d=>d?start(d):ask());
