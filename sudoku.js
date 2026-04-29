const $=s=>document.querySelector(s),board=$('#board'),nums=$('#numbers');
const base=[[5,3,4,6,7,8,9,1,2],[6,7,2,1,9,5,3,4,8],[1,9,8,3,4,2,5,6,7],[8,5,9,7,6,1,4,2,3],[4,2,6,8,5,3,7,9,1],[7,1,3,9,2,4,8,5,6],[9,6,1,5,3,7,2,8,4],[2,8,7,4,1,9,6,3,5],[3,4,5,2,8,6,1,7,9]];
const names={quick:'Быстрое',easy:'Лёгкий',normal:'Средний',hard:'Сложный',expert:'Эксперт',extreme:'Экстремальный'}, holes={quick:28,easy:36,normal:45,hard:52,expert:58,extreme:62};
let mode=localStorage.sudoku_mode||'easy',sol=[],grid=[],fixed=[],notes=[],sel=-1,active=0,err=0,note=false,start=Date.now(),timer=null,hist=[];
function sh(a){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function make(){let mp={};sh([1,2,3,4,5,6,7,8,9]).forEach((v,i)=>mp[i+1]=v);let r=[...sh([0,1,2]),...sh([3,4,5]),...sh([6,7,8])],c=[...sh([0,1,2]),...sh([3,4,5]),...sh([6,7,8])];let out=[];for(let y of r)for(let x of c)out.push(mp[base[y][x]]);return out}
function fmt(t){return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')} function elapsed(){return Math.floor((Date.now()-start)/1000)}
function save(){localStorage.sudoku_state=JSON.stringify({mode,sol,grid,fixed,notes:notes.map(s=>[...s]),sel,active,err,note,elapsed:elapsed(),hist})}
function load(){try{let s=JSON.parse(localStorage.sudoku_state||'null');if(!s||!s.grid||s.grid.length!==81)return false;mode=s.mode;sol=s.sol;grid=s.grid;fixed=s.fixed;notes=s.notes.map(a=>new Set(a));sel=s.sel;active=s.active;err=s.err;note=s.note;hist=s.hist||[];start=Date.now()-(s.elapsed||0)*1000;return true}catch(e){return false}}
function newGame(m=mode){mode=m;localStorage.sudoku_mode=mode;sol=make();grid=sol.slice();fixed=Array(81).fill(true);notes=Array.from({length:81},()=>new Set());sel=-1;active=0;err=0;note=false;hist=[];sh([...Array(81).keys()]).slice(0,holes[mode]||45).forEach(i=>{grid[i]=0;fixed[i]=false});start=Date.now();tick();render();save()}
function tick(){clearInterval(timer);$('#timer').textContent=fmt(elapsed());timer=setInterval(()=>{$('#timer').textContent=fmt(elapsed());save()},1000)}
function rel(a,b){let ar=Math.floor(a/9),ac=a%9,br=Math.floor(b/9),bc=b%9;return ar===br||ac===bc||(Math.floor(ar/3)===Math.floor(br/3)&&Math.floor(ac/3)===Math.floor(bc/3))}

function validCandidate(i,n){
  const row=Math.floor(i/9), col=i%9;
  for(let c=0;c<9;c++) if(grid[row*9+c]===n) return false;
  for(let r=0;r<9;r++) if(grid[r*9+col]===n) return false;
  const br=Math.floor(row/3)*3, bc=Math.floor(col/3)*3;
  for(let r=0;r<3;r++) for(let c=0;c<3;c++){
    if(grid[(br+r)*9+(bc+c)]===n) return false;
  }
  return true;
}

function render(){if(!grid.length)return newGame(mode);$('#modeText').textContent=names[mode];$('#mistakes').textContent=err+'/3';$('#score').textContent=Math.max(0,grid.filter(Boolean).length*10-err*50);$('#streak').textContent=+(localStorage.sudoku_streak||0);$('#noteState').textContent=note?'ON':'OFF';$('#noteBtn').classList.toggle('active',note);board.innerHTML='';let hn=active||(sel>=0?grid[sel]:0);for(let i=0;i<81;i++){let d=document.createElement('div');d.className='cell';if(i===sel)d.classList.add('selected');if(sel>=0&&rel(i,sel)&&i!==sel)d.classList.add('related');if(hn&&grid[i]===hn)d.classList.add('same');if(grid[i])d.textContent=grid[i];else if(notes[i].size){
      d.classList.add('note');
      let box=document.createElement('div');
      box.className='noteGrid';
      for(let nn=1;nn<=9;nn++){
        let s=document.createElement('span');
        s.textContent=notes[i].has(nn)?nn:'';
        box.appendChild(s);
      }
      d.appendChild(box);
    }d.onclick=()=>{sel=i;if(grid[i])active=grid[i];render()};board.appendChild(d)}nums.innerHTML='';for(let n=1;n<=9;n++){let left=Math.max(0,9-grid.filter(v=>v===n).length),b=document.createElement('button');b.innerHTML=n+'<small>'+left+'</small>';if(active===n)b.classList.add('active');if(left<=0)b.classList.add('done');b.onclick=()=>{
  active=n;
  if(sel>=0 && !fixed[sel]){
    input(n);
  }else{
    sel=-1;
    render();
  }
};nums.appendChild(b)}}
function snap(){hist.push({grid:grid.slice(),notes:notes.map(s=>[...s]),err,sel,active});if(hist.length>80)hist.shift()}
function input(n){if(sel<0)return toast('Выбери клетку');if(fixed[sel]){active=grid[sel];return render()}if(note){
    if(notes[sel].has(n)){
      snap();
      notes[sel].delete(n);
      render(); save(); return;
    }
    if(!validCandidate(sel,n)){
      toast('Нельзя: цифра уже есть в линии');
      if(navigator.vibrate) navigator.vibrate(20);
      render(); return;
    }
    snap();
    notes[sel].add(n);
    render(); save(); return;
  }if(sol[sel]!==n){err++;flash(sel);if(err>=3)return gameOver();return render(),save()}snap();grid[sel]=n;notes[sel].clear();for(let k=0;k<81;k++)if(rel(k,sel))notes[k].delete(n);active=n;render();save();if(grid.join('')===sol.join(''))win()}
function flash(i){let e=board.children[i];if(e){e.classList.add('error');setTimeout(()=>e.classList.remove('error'),250)}}
function undo(){let h=hist.pop();if(!h)return toast('Нет хода');grid=h.grid;notes=h.notes.map(a=>new Set(a));err=h.err;sel=h.sel;active=h.active;render();save()}
function erase(){if(sel<0||fixed[sel])return;snap();grid[sel]=0;notes[sel].clear();active=0;render();save()}
function hint(){if(sel<0||fixed[sel]||grid[sel])return toast('Выбери пустую клетку');input(sol[sel])}
function win(){clearInterval(timer);localStorage.sudoku_streak=+(localStorage.sudoku_streak||0)+1;show('Победа!','Отлично!')}
function gameOver(){clearInterval(timer);localStorage.sudoku_streak=0;show('Игра окончена','Ошибок: 3/3')}
function show(t,p){$('#sheetTitle').textContent=t;$('#modeSheet').classList.add('hidden');$('#resultBox').classList.remove('hidden');$('#resultText').textContent=p;$('#overlay').hidden=false}
function modes(){$('#sheetTitle').textContent='Новая игра';$('#modeSheet').classList.remove('hidden');$('#resultBox').classList.add('hidden');$('#overlay').hidden=false}
function hide(){$('#overlay').hidden=true} function toast(t){let e=$('#toast');e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),1200)}
$('#homeBtn').onclick=()=>location.href='./index.html';$('#newBtn').onclick=modes;$('#againBtn').onclick=()=>{hide();newGame(mode)};$('#noteBtn').onclick=()=>{note=!note;render();save()};$('#eraseBtn').onclick=erase;$('#hintBtn').onclick=hint;$('#undoBtn').onclick=undo;$('#pauseBtn').onclick=()=>toast('Пауза');document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{hide();newGame(b.dataset.mode)});window.addEventListener('beforeunload',save);if(!load())newGame(mode);else{tick();render()}
/* V14_1_PRO_UX: number-first input enabled */

/* V14_2_SAFE_INPUT: cells select only, numbers input only into selected editable cell */

/* V14_3_REAL_APP_UX: number buttons clear old selected fixed cell, only active number remains highlighted */

/* V14_4_SMART_PENCIL: ordered 3x3 notes + invalid candidate blocking */
