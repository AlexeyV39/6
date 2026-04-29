const $=s=>document.querySelector(s);
const boardEl=$('#board'), scoreEl=$('#score'), bestEl=$('#best'), overlay=$('#overlay');
let grid, score, best=+(localStorage.getItem('p2048_best')||0), won=false, keepPlaying=false;
let stats2048=JSON.parse(localStorage.getItem('p2048_stats')||'{"games":0,"wins":0,"maxTile":0}');

function emptyGrid(){return Array.from({length:4},()=>Array(4).fill(0))}
function save(){localStorage.setItem('p2048_state',JSON.stringify({grid,score,won,keepPlaying}));localStorage.setItem('p2048_best',best)}
function load(){try{const s=JSON.parse(localStorage.getItem('p2048_state')||'null'); if(s&&s.grid){grid=s.grid;score=s.score||0;won=!!s.won;keepPlaying=!!s.keepPlaying;return true}}catch(e){} return false}
function start(){grid=emptyGrid();score=0;won=false;keepPlaying=false;stats2048.games++;localStorage.setItem('p2048_stats',JSON.stringify(stats2048));addTile();addTile();save();render()}
function cells(){boardEl.innerHTML='';for(let r=0;r<4;r++)for(let c=0;c<4;c++){let d=document.createElement('div');d.className='cell';boardEl.appendChild(d)}}
function addTile(){let free=[];for(let r=0;r<4;r++)for(let c=0;c<4;c++)if(!grid[r][c])free.push([r,c]);if(!free.length)return;let [r,c]=free[Math.floor(Math.random()*free.length)];grid[r][c]=Math.random()<.9?2:4}
function render(){
  cells();
  const rect=boardEl.getBoundingClientRect(), gap=parseFloat(getComputedStyle(boardEl).gap)||10, pad=parseFloat(getComputedStyle(boardEl).paddingLeft)||10;
  const size=(rect.width-pad*2-gap*3)/4;
  for(let r=0;r<4;r++)for(let c=0;c<4;c++){let v=grid[r][c];if(!v)continue;let t=document.createElement('div');t.className='tile v'+v;t.textContent=v;t.style.width=size+'px';t.style.height=size+'px';t.style.left=(pad+c*(size+gap))+'px';t.style.top=(pad+r*(size+gap))+'px';boardEl.appendChild(t)}
  scoreEl.textContent=score;bestEl.textContent=best;
  stats2048.maxTile=Math.max(stats2048.maxTile, ...grid.flat());
  const gp=document.getElementById('gamesPlayed'), w=document.getElementById('wins2048'), mt=document.getElementById('maxTile');
  if(gp)gp.textContent=stats2048.games; if(w)w.textContent=stats2048.wins; if(mt)mt.textContent=stats2048.maxTile;
  localStorage.setItem('p2048_stats', JSON.stringify(stats2048));
}
function slideLine(line){
  let arr=line.filter(Boolean), gained=0, out=[];
  for(let i=0;i<arr.length;i++){
    if(arr[i]===arr[i+1]){let v=arr[i]*2;out.push(v);gained+=v;i++}
    else out.push(arr[i])
  }
  while(out.length<4)out.push(0);
  return {line:out,gained}
}
function move(dir){
  let before=JSON.stringify(grid), gained=0;
  if(dir==='left'||dir==='right'){
    for(let r=0;r<4;r++){let line=grid[r].slice(); if(dir==='right')line.reverse();let res=slideLine(line);if(dir==='right')res.line.reverse();grid[r]=res.line;gained+=res.gained}
  }else{
    for(let c=0;c<4;c++){let line=[];for(let r=0;r<4;r++)line.push(grid[r][c]);if(dir==='down')line.reverse();let res=slideLine(line);if(dir==='down')res.line.reverse();for(let r=0;r<4;r++)grid[r][c]=res.line[r];gained+=res.gained}
  }
  if(JSON.stringify(grid)!==before){
    score+=gained;if(score>best)best=score;addTile();save();render();checkEnd();
    if(navigator.vibrate)navigator.vibrate(12);
  }
}
function canMove(){
  for(let r=0;r<4;r++)for(let c=0;c<4;c++){if(!grid[r][c])return true;if(c<3&&grid[r][c]===grid[r][c+1])return true;if(r<3&&grid[r][c]===grid[r+1][c])return true}return false
}
function checkEnd(){
  if(!won&&!keepPlaying&&grid.flat().includes(2048)){won=true;stats2048.wins++;localStorage.setItem('p2048_stats',JSON.stringify(stats2048));showOverlay('Победа!','Ты собрал 2048. Продолжить?');return}
  if(!canMove())showOverlay('Игра окончена','Ходов больше нет.')
}
function showOverlay(title,text){$('#overlayTitle').textContent=title;$('#overlayText').textContent=text;overlay.hidden=false}
function hideOverlay(){overlay.hidden=true}
$('#newBtn').onclick=()=>{hideOverlay();start()}
$('#restartBtn').onclick=()=>{hideOverlay();start()}
$('#continueBtn').onclick=()=>{keepPlaying=true;hideOverlay();save()}
$('#themeBtn').onclick=()=>{document.body.classList.toggle('theme-light');localStorage.setItem('p2048_theme',document.body.classList.contains('theme-light')?'light':'dark')}
$('#homeBtn').onclick=()=>{location.href='./index.html'}
document.querySelectorAll('[data-dir]').forEach(b=>b.onclick=()=>move(b.dataset.dir));
document.addEventListener('keydown',e=>{const m={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'};if(m[e.key]){e.preventDefault();move(m[e.key])}});
let sx=0,sy=0;
boardEl.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
boardEl.addEventListener('touchend',e=>{let dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.max(Math.abs(dx),Math.abs(dy))<18)return;move(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'))},{passive:true});
if(localStorage.getItem('p2048_theme')==='light')document.body.classList.add('theme-light');
bestEl.textContent=best;
if(!load())start(); else render();

/* V12_2048_STATS */
