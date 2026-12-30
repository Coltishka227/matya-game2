'use strict';
const $=s=>document.querySelector(s),cv=$('#ch47-cv'),g=cv.getContext('2d'),KEY='ch47_progress',TAU=Math.PI*2;
const fresh=()=>({unlocked:1,done:[],ep:1,step:0,got:[],tickets:0,tokens:0,gold:0,secrets:0,found:[],best:{},rides:{},vol:.5,mute:false});
let S=fresh();try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)))}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const COL=['#ff4d94','#ffd43b','#4cc9f0','#80ed99','#b388ff'];
const P={x:200,y:900,dir:1,walk:0,moving:false,cheer:0,use:0},cam={x:0,y:400,z:1};
let K={},mode='menu',mg=null,T=0,show=0,msg='',msgT=0;

const O=(id,x,y,name,icon,e)=>({id,x,y,name,icon,e});
const LIM=[[560,1100],[560,1100],[560,1100],[560,900],[560,1100],[600,1100]];
const EP=[
{n:'Главный зал',o:[O('in',300,800,'Войти в музей','🏛️'),O('e1',600,650,'Летающий чайник','🫖'),O('e2',1500,650,'Часы без времени','🕰️'),O('s1',250,1050,'Символ звезды','⭐'),O('s2',1000,600,'Символ луны','🌙'),O('s3',1800,1000,'Символ солнца','☀️'),O('core',1000,850,'Центральный механизм','⚙️'),O('key',1000,950,'Первый ключ','🗝️')],
s:[['in','Войди в музей','Двери закрылись за спиной. Ну и потолки…'],['e1 e2','Изучи два экспоната','Чайник летает, а часы идут в обе стороны.'],['s1 s2 s3','Найди три символа','Символы засветились.'],['core','Активируй механизм','Механизм открыл тайник.','pairs'],['key','Возьми ключ','Первый музейный ключ!']]},
{n:'Комната забытых вещей',o:[O('a',250,700,'Одинокий ботинок','👞'),O('b',900,1050,'Зонт, где идёт дождь','☂️'),O('c',1700,650,'Поющая пуговица','🔘'),O('v',500,900,'Треснувшая ваза','🏺'),O('m',1100,700,'Немая скрипка','🎻'),O('t',1500,950,'Уставший мишка','🧸'),O('box',1000,600,'Шкатулка','🧰')],
s:[['a b c','Найди три потерянные вещи','Записка: «Открой в порядке: башмаки, пуговицы, зонт. Их два, четыре и один».'],['v','Почини вазу','Ваза цела и тихо звенит.','rot'],['m','Настрой скрипку','Скрипка снова поёт.','tune'],['t','Сыграй мишке колыбельную наоборот — побудку','Мишка зевнул и помахал лапой.','rhythm'],['box','Открой шкатулку','Проход в галерею открыт.','code']]},
{n:'Галерея живых картин',o:[O('look',1000,800,'Смотритель-рама','🖼️',0),O('isle',1780,730,'Перо облака','🪶',1),O('wood',1700,900,'Спящий цветок','🌺',2),O('time',1500,750,'Сломанный миг','⌛',3),O('door',1000,620,'Дверь зала','🚪',0)],
s:[['look','Осмотри галерею','В картины можно входить. Что-то в них потерялось.'],['isle','Острова: перейди по мостам за пером','Перо лёгкое, как облако.'],['wood','Лес: разбуди цветок','Лес запел.','seq'],['time','Комната времени: поймай миг','Время пошло ровно.','catch'],['door','Вернись и открой дверь','Дальше законы не работают.']]},
{n:'Зал невозможного',o:[O('mid',1150,850,'Парящий кристалл','💎'),O('exit',1850,720,'Выход','🚪')],
s:[['mid','Доберись до кристалла (сферы 🔮 меняют гравитацию)','Мосты появляются то на полу, то на потолке.'],['exit','Найди путь к выходу','Выход найден!']]},
{n:'Архив неизвестного',o:[O('f1',250,650,'Фрагмент о музее','📜'),O('f2',1800,1050,'Фрагмент о путнике','📖'),O('f3',900,1070,'Фрагмент о поезде','🗞️'),O('desk',1000,800,'Стол хроники','🗂️'),O('lamp',600,900,'Механические лампы','💡'),O('door',1900,700,'Последняя дверь','🚪')],
s:[['f1 f2 f3','Собери три фрагмента','«Музей помечен 5. Путник помечен 8 и пришёл раньше открытия. Поезд помечен 2 и был самым первым».'],['lamp','Зажги лампы над столом','Теперь видно.','maze'],['desk','Расставь события по порядку','Поезд, путник, музей. История сошлась.','order'],['door','Открой последнюю дверь','За ней тихо.']]},
{n:'Последний экспонат',o:[O('case',1000,720,'Пустая витрина','🔍'),O('out',200,1000,'Выход из музея','🚪')],
s:[['case','Подойди к витрине',['В стекле только я.','Музей собирал не вещи. Он собирал истории путешественников.','Матя. История, которая ещё не закончилась.']],['out','Выйди из здания',['Музей оживает.','Пора писать продолжение.']]]}];
const CODES={2:'241'};
const MAZE=['S.#....','..#.##.','.##....','....#.#','.#..#.G'];
const HID=[[100,620,'Билет смотрителя',1],[1900,1080,'Крошечный ключик',2],[120,1080,'Подпись художника',3],[150,880,'Обратное перо',4],[1400,600,'Старая закладка',5],[1900,1080,'Фото путешественницы',6]];
const SEATS=[];
let era=0,grav=0,dlg=null,pending=false,flash=0;
/* проходимые зоны: x1,x2,y1,y2,гравитация */
const ISLES=[[100,700,620,950],[700,900,760,830],[900,1400,620,1000],[1400,1600,700,780],[1600,1950,620,950]];
const HALL=[[40,600,560,900],[600,1000,700,860,0],[1000,1300,560,900],[1300,1600,620,780,1],[1600,1960,560,900]];
const wallY=()=>730+Math.sin(T*1.5)*70;
function ok(x,y){const z=S.ep===4?HALL:S.ep===3&&era===1?ISLES:null;
 if(S.ep===4&&!(P.jump>0)&&Math.abs(x-800)<18&&Math.abs(y-wallY())<45)return false;
 return !z||z.some(([a,b,c,d,q])=>x>=a&&x<=b&&y>=c&&y<=d&&(q===undefined||q===grav))}
const G=(x,y,name,icon,go)=>({id:'gate',x,y,name,icon,go});
const doors=()=>S.ep===4?[G(450,620,'Сфера гравитации','🔮'),G(1050,620,'Сфера гравитации','🔮')]:S.ep===3&&S.step?era?[G(200,700,'Назад в галерею','↩️',0)]:[G(350,700,'Мир островов','🏝️',1),G(700,700,'Цветной лес','🍄',2),G(1350,700,'Комната времени','⏰',3)]:[];
/* ---------- звук ---------- */
let ac,beat=0;
function tone(f,d=.15,type='sine',v=.2){if(!ac||S.mute||!S.vol)return;const o=ac.createOscillator(),a=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.value=f;a.gain.setValueAtTime(v*S.vol,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start();o.stop(t+d)}
const arp=(a,type)=>a.forEach((f,i)=>setTimeout(()=>tone(f,.25,type),i*90));
const SFX={coin:()=>arp([988,1319],'square'),win:()=>arp([523,659,784,1047],'triangle'),gate:()=>arp([110,98,87,131],'sawtooth'),ride:()=>arp([262,330,392,523,659],'sine'),light:()=>arp([660,880,1100],'sine'),bad:()=>tone(130,.3,'sawtooth')};
const MUS=[['sine',620,[57,64,69,0,68,64,60,0]],['triangle',340,[72,0,79,75,0,82,77,74]],['triangle',420,[60,64,68,72,65,69,73,70]],['square',300,[45,57,52,0,48,60,55,0]],['sine',800,[50,57,62,0,53,60,65,0]],['sine',500,[60,64,67,72,69,67,65,64]]];
(function music(){const [type,ms,n]=MUS[S.ep-1],m=n[beat++%n.length];if(m&&mode!=='pause'&&!document.hidden)tone(440*2**((m-69)/12),ms/650,type,type==='square'?.04:.1);setTimeout(music,ms)})();
const audio=()=>{try{ac=ac||new AudioContext();ac.resume()}catch{}};

/* ---------- окна ---------- */
function ui(html,btns,m='ui'){mode=m;K={};$('#ch47-card').innerHTML=html;btns.forEach(([t,f,off])=>{const b=document.createElement('button');b.textContent=t;b.disabled=!!off;b.onclick=()=>{audio();f()};$('#ch47-card').append(b)});$('#ch47-ov').hidden=false}
const play=()=>{$('#ch47-ov').hidden=true;mode='play'};
const menu=()=>ui('<h2>Музей невозможных вещей</h2><p>Глава 47. Здесь хранится всё, чего никогда не существовало.</p>',[['Продолжить',()=>start(S.ep,false)],...EP.map((e,i)=>[`${i+1}. ${e.n}${S.done.includes(i+1)?' ✓':''}`,()=>start(i+1,true),i+1>S.unlocked]),...(S.done.length===6?[['Перейти к главе 48',next]]:[]),['Настройки звука',()=>sound(menu)],['В главное меню',()=>go('openMainMenu','../index.html')]],'menu');
function sound(back){ui(`<h3>Звук</h3><p>Громкость</p><input type="range" min="0" max="1" step=".1" value="${S.vol}">`,[[S.mute?'Включить звук':'Выключить звук',()=>{S.mute=!S.mute;save();sound(back)}],['Назад',back]],mode);$('#ch47-card input').oninput=e=>{S.vol=+e.target.value;save();tone(660)}}
const pause=()=>ui('<h2>Пауза</h2>',[['Продолжить',()=>mg?($('#ch47-ov').hidden=true,mode='game'):play()],['Перезапустить эпизод',()=>start(S.ep,true)],['Настройки звука',()=>sound(pause)],['Перезапустить главу',()=>ui('<h3>Стереть прогресс главы 47?</h3>',[['Да, начать заново',()=>{S=fresh();save();mg=null;start(1,true)}],['Отмена',pause]],'pause')],['Вернуться в меню главы',()=>{mg=null;menu()}]],'pause');
function go(fn,url){try{if(parent!==window&&typeof parent[fn]==='function')return fn==='loadChapter'?parent[fn](46):parent[fn]()}catch{}location.href=url}
function next(){if(next.busy)return;next.busy=true;try{if(parent!==window&&typeof parent.loadChapter==='function'){parent.loadChapter(48);return}}catch{}location.href='../chapter48/index.html'}

/* ---------- ход эпизода ---------- */
function start(n,reset){audio();mg=null;show=0;pending=false;era=0;grav=0;P.sit=false;
 if(reset||S.done.includes(n)){if(S.snap&&S.snap.ep===n&&!S.done.includes(n))Object.assign(S,S.snap.d);S.step=0;S.got=[]}
 S.ep=n;if(!S.step&&!S.got.length)S.snap={ep:n,d:{secrets:S.secrets,found:[...S.found]}};save();P.x=200;P.y=n===6?1000:750;play();say(EP[n-1].n+'. (E или клик — дальше)')}
const say=t=>{const q=[].concat(t);dlg={t:q.shift(),q,n:0}};
function talk(){if(dlg.n<dlg.t.length)dlg.n=dlg.t.length;else if(dlg.q.length)say(dlg.q);else dlg=null}
const step=()=>EP[S.ep-1].s[S.step];
const active=()=>{const s=step();return s?EP[S.ep-1].o.filter(o=>s[0].split(' ').includes(o.id)&&!S.got.includes(o.id)&&(o.e===undefined||o.e===era)):[]};
const near=()=>[...active(),...doors()].find(o=>Math.hypot(o.x-P.x,o.y-P.y)<80);
function act(){const o=near();if(!o)return;P.use=.4;tone(520);
 if(o.id==='gate'){flash=1;SFX.ride();if(o.go===undefined){grav^=1;return}era=o.go;P.x=200;P.y=780;return}
 const m=step()[3];m?launch(m,()=>advance(o)):advance(o)}
function advance(o){const s=step(),ids=s[0].split(' ');S.got.push(o.id);SFX.coin();
 if(ids.every(i=>S.got.includes(i))){S.step++;S.got=[];P.cheer=1.2;say(s[2]);
  if(S.ep===6&&!step()){show=4;SFX.win()}
  if(!step())finish()}else say('Найдено: '+S.got.length+' из '+ids.length);save()}
function finish(){if(!S.done.includes(S.ep))S.done.push(S.ep);S.unlocked=Math.max(S.unlocked,Math.min(6,S.ep+1));save();pending=true}
function results(){pending=false;const n=S.ep,res=`<p>Шагов пройдено: ${EP[n-1].s.length}<br>Секреты: ${S.found.length}/6</p>`;
 if(n<6)return ui(`<h2>Эпизод ${n} пройден</h2>${res}`,[['Дальше',()=>start(n+1,true)]]);
 try{parent!==window&&parent.onChapterCompleted?.(47,{chapter:47,secrets:S.secrets,found:S.found.length,best:S.best})}catch{}
 SFX.win();ui(`<h2>Глава 47 завершена!</h2>${res}`,[['Перейти к главе 48',next],['Меню главы',menu]])}

/* ---------- мини-игры ---------- */
const mix=a=>a.sort(()=>Math.random()-.5);
const NEW={pairs:()=>({c:mix([...'🌙⭐☀🪐🌙⭐☀🪐'.matchAll(/\p{Emoji}/gu)].map(m=>m[0])),open:[],ok:[],hide:0}),
rot:()=>({r:Array.from({length:9},()=>1+(Math.random()*3|0))}),
tune:()=>({goal:[0,1,2].map(()=>2+(Math.random()*4|0)),v:[1,1,1]}),
rhythm:()=>({n:0}),maze:()=>({px:0,py:0}),order:()=>({c:mix(['🚂 Поезд','🧳 Путник','🏛️ Музей']),next:0})};
const ORDER=['🚂 Поезд','🧳 Путник','🏛️ Музей'];
function extraInput(x,y,key){const m=mg;
 if(m.type==='pairs'){const i=Math.floor((x-280)/100)+4*Math.floor((y-180)/110);if(x<280||x>=680||y<180||y>=400||m.hide>0||m.ok.includes(i)||m.open.includes(i))return;m.open.push(i);tone(400);if(m.open.length===2){const[a,b]=m.open;if(m.c[a]===m.c[b]){m.ok.push(a,b);m.open=[];SFX.coin();if(m.ok.length===8)win()}else m.hide=.8}}
 if(m.type==='rot'){const cx=Math.floor((x-345)/90),cy=Math.floor((y-150)/90);if(cx<0||cx>2||cy<0||cy>2)return;const i=cy*3+cx;m.r[i]=(m.r[i]+1)%4;tone(500);if(m.r.every(v=>!v))win()}
 if(m.type==='tune'){const i=key?+key-1:Math.floor((y-170)/80);if(i<0||i>2)return;m.v[i]=m.v[i]%5+1;tone(220+m.v[i]*80,.4,'triangle');if(m.v.every((v,j)=>v===m.goal[j]))win()}
 if(m.type==='rhythm'){if(Math.abs((m.t*150)%260-200)<30){hit();if(m.score>=5)win()}else SFX.bad()}
 if(m.type==='maze'){let dx=0,dy=0;if(key){dx=key==='right'?1:key==='left'?-1:0;dy=key==='down'?1:key==='up'?-1:0}else{const a=(x-270)/60-.5-m.px,b=(y-150)/60-.5-m.py;Math.abs(a)>Math.abs(b)?dx=Math.sign(a):dy=Math.sign(b)}
  const c=MAZE[m.py+dy]?.[m.px+dx];if(c&&c!=='#'){m.px+=dx;m.py+=dy;tone(600,.05);if(c==='G')win()}}
 if(m.type==='order'){const i=Math.floor((x-195)/190);if(y<220||y>360||i<0||i>2)return;if(m.c[i]!==ORDER[m.next])return fail();tone(500+m.next*150);if(++m.next===3)win()}}
function extraDraw(dt){const m=mg;
 if(m.type==='pairs'){if(m.hide>0&&(m.hide-=dt)<=0)m.open=[];m.c.forEach((c,i)=>{const x=285+i%4*100,y=185+(i/4|0)*110,up=m.ok.includes(i)||m.open.includes(i);rect(x,y,90,100,up?'#fff':'#5a3fb0');txt(up?c:'?',x+45,y+65,40)})}
 if(m.type==='rot')m.r.forEach((v,i)=>{const x=345+i%3*90,y=150+(i/3|0)*90;g.save();g.beginPath();g.rect(x+2,y+2,86,86);g.clip();rect(x,y,90,90,'#3b2f6e');g.translate(x+45,y+45);g.rotate(v*Math.PI/2);txt('🏺',-(i%3-1)*90,-((i/3|0)-1)*90+85,230);rect(-41,-41,22,6,'#ffd166');rect(-41,-41,6,22,'#ffd166');g.restore()});
 if(m.type==='tune')m.v.forEach((v,i)=>{const y=200+i*80;rect(250,y,460,4+i*2,'#d9a441');circle(250+v*80,y+3,18,COL[i]);txt(v===m.goal[i]?'✓':v<m.goal[i]?'выше →':'← ниже',790,y+8,18)});
 if(m.type==='rhythm'){rect(330,350,300,8,'#ffd166');txt('🎵',480,150+(m.t*150)%260,44);txt(`${m.score}/5`,480,450)}
 if(m.type==='maze'){MAZE.forEach((row,j)=>[...row].forEach((c,i)=>rect(270+i*60,150+j*60,56,56,c==='#'?'#111':'#5a3fb0')));txt('💡',270+6*60+28,150+4*60+40,32);circle(298+m.px*60,178+m.py*60,16,'#ffd166')}
 if(m.type==='order')m.c.forEach((c,i)=>{const done=ORDER.indexOf(c)<m.next;rect(200+i*190,220,180,140,done?'#2f8f5b':'#5a3fb0');txt(c,290+i*190,298,22)})}
function launch(type,done){mode='game';dlg=null;K={};mg={type,done,t:0,score:0,miss:0,x:480,i:0,items:[],seq:Array.from({length:5},()=>Math.random()*4|0),sw:[0,0,0,0],code:'',wait:1.5+Math.random()*2,...NEW[type]?.()}}
const HELP={code:'Набери код из записки (клик или цифры)',seq:'Смотри, потом повтори: клик или клавиши 1–4',switch:'Зажги все лампы. Рубильник меняет и соседей (клик или 1–4)',shoot:'Кликай по мишеням: 8 попаданий за 25 секунд',react:'Жми E или кликни, когда станет зелёным. 3 раза',toss:'Жми E или кликни, когда стрелка в зелёной зоне. 3 раза',catch:' A/D или пальцем. Поймай 10 осколков времени',dodge:'Двигайся A/D или пальцем. Продержись 20 секунд'};
Object.assign(HELP,{pairs:'Найди все пары карточек',rot:'Поворачивай куски вазы: золотые уголки должны быть слева вверху',tune:'Щёлкай по струнам (или 1–3), пока не будет ✓ на всех',rhythm:'Жми E или кликни, когда нота на золотой черте. 5 раз',maze:'Проведи искру к лампе: WASD, стрелки или клик рядом',order:'Выбери события от самого раннего к позднему'});
function win(){const m=mg;S.best[m.type]=Math.max(S.best[m.type]||0,Math.round(m.score*100/(1+m.miss*.2)));save();mg=null;mode='play';SFX.win();m.done()}
function fail(){const{type,done}=mg;SFX.bad();launch(type,done);say('Не вышло, ещё разок!')}
const hit=()=>{mg.score++;SFX.coin()};
function input(x,y,key){if(NEW[mg.type])return extraInput(x,y,key);const m=mg,i=key?+key-1:Math.floor((x-240)/120);
 if(m.type==='code'){const d=key||(y>260&&y<420?String(1+Math.floor((x-330)/100)+3*Math.floor((y-260)/55)):'');if(!/^[1-9]$/.test(d))return;m.code+=d;tone(300+d*60);if(m.code.length===3)m.code===CODES[S.ep]?win():fail()}
 else if(m.type==='seq'){if(m.t<5||i<0||i>3)return;tone(330+i*110,.3);if(i!==m.seq[m.i])return fail();m.score++;if(++m.i===5)win()}
 else if(m.type==='switch'){if(i<0||i>3)return;[i-1,i,i+1].forEach(j=>j>=0&&j<4&&(m.sw[j]^=1));SFX.light();if(m.sw.every(Boolean)){m.score=5;win()}}
 else if(m.type==='shoot'){const n=m.items.findIndex(q=>Math.hypot(q.x-x,q.y-y)<34);if(n>=0){m.items.splice(n,1);hit()}else m.miss++}
 else if(m.type==='react'){if(m.wait>0){m.miss++;SFX.bad();m.wait=1.5+Math.random()*2}else{hit();m.wait=1.5+Math.random()*2;if(m.score>=3)win()}}
 else if(m.type==='toss'){if(Math.abs(Math.sin(m.t*2.6))<.25){hit();if(m.score>=3)win()}else{m.miss++;SFX.bad()}}}
const txt=(s,x,y,z=20,c='#fff')=>{g.fillStyle=c;g.font=`bold ${z}px system-ui`;g.textAlign='center';g.fillText(s,x,y)};
const circle=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
function game(dt){const m=mg;m.t+=dt;rect(140,60,680,430,'#1b1248f2');txt(HELP[m.type],480,100,18);if(NEW[m.type])return extraDraw(dt);
 if(m.type==='code'){txt(m.code.padEnd(3,'•'),480,200,56,'#ffd43b');for(let i=0;i<9;i++){const x=335+i%3*100,y=262+(i/3|0)*55;rect(x,y,90,48,'#5a3fb0');txt(i+1,x+45,y+32,24)}}
 if(m.type==='seq'||m.type==='switch'){const lit=m.type==='seq'&&m.t<5&&m.t>.5&&(m.t-.5)%.9<.6?m.seq[(m.t-.5)/.9|0]:-1;for(let i=0;i<4;i++){const on=m.type==='seq'?lit===i:m.sw[i];circle(300+i*120,280,48,on?COL[i]:'#3b2f6e');txt(i+1,300+i*120,370)}if(m.type==='seq')txt(m.t<5?'Смотри…':`Твой ход: ${m.i}/5`,480,180)}
 if(m.type==='shoot'){if(m.items.length<3)m.items.push({x:200+Math.random()*560,y:170+Math.random()*260,v:(Math.random()-.5)*220});for(const q of m.items){q.x+=q.v*dt;if(q.x<180||q.x>780)q.v*=-1;[[30,'#fff'],[20,'#ff4d94'],[9,'#ffd43b']].forEach(([r,c])=>circle(q.x,q.y,r,c))}txt(`${m.score}/8 · ${Math.ceil(25-m.t)} с`,480,135);if(m.score>=8)win();else if(m.t>25)fail()}
 if(m.type==='react'){m.wait-=dt;circle(480,290,90,m.wait>0?'#e5484d':'#3ddc84');txt(`${m.score}/3`,480,440)}
 if(m.type==='toss'){rect(230,300,500,26,'#3b2f6e');rect(417,300,126,26,'#3ddc84');rect(477+Math.sin(m.t*2.6)*247,280,6,66,'#fff');txt(`${m.score}/3`,480,420)}
 if(m.type==='catch'||m.type==='dodge'){const c=m.type==='catch';m.x=Math.max(170,Math.min(790,m.x+((K.right?1:0)-(K.left?1:0))*430*dt));m.wait-=dt;if(m.wait<0){m.items.push({x:180+Math.random()*600,y:130});m.wait=c?.65:.38}
  for(const q of m.items){q.y+=(c?180:250)*dt;txt(c?'⭐':'☄️',q.x,q.y,30);if(q.y>415&&q.y<460&&Math.abs(q.x-m.x)<(c?45:30)){q.y=999;if(c)hit();else return fail()}}
  m.items=m.items.filter(q=>q.y<470);txt('🛸',m.x,450,44);txt(c?`${m.score}/10`:`${Math.ceil(20-m.t)} с`,480,135);if(c&&m.score>=10)win();else if(!c&&m.t>20){m.score=20;win()}}}

/* ---------- Матя (облик из глав 27/43) ---------- */
function matya(x,y){const w=P.moving?Math.sin(P.walk):0,joy=P.cheer>0,b=joy?Math.abs(Math.sin(T*10))*14:Math.abs(w)*4;
 g.save();g.translate(x,y);circle(0,2,14,'#0005');g.translate(0,-b);g.scale(P.dir,1);
 const line=(a,b2,c,d,col,z)=>{g.strokeStyle=col;g.lineWidth=z;g.lineCap='round';g.beginPath();g.moveTo(a,b2);g.lineTo(c,d);g.stroke()};
 line(-6,-20,-6-w*9,0,'#192957',8);line(6,-20,6+w*9,0,'#192957',8);
 g.fillStyle='#ff5fa2';g.beginPath();g.roundRect(-15,-47,30,30,8);g.fill();
 line(-13,-40,-22,joy?-60:-24+w*6,'#ff5fa2',7);line(13,-40,P.use>0?30:22,joy?-60:P.use>0?-40:-24-w*6,'#ff5fa2',7);
 [[-7,-35],[7,-28]].forEach(([a,c])=>txt('★',a,c,11,'#ffd93b'));
 [[-15,-70],[15,-70],[-17,-60],[17,-60],[-12,-77],[12,-77],[-13,-51],[13,-51]].forEach(([a,c])=>circle(a,c,8,'#c99b62'));
 circle(0,-62,16,'#f7c59f');circle(-5,-74,8,'#c99b62');circle(5,-74,8,'#c99b62');
 [-6,7].forEach(a=>{circle(a,-62,5,'#fff');circle(a+1,-62,3,'#6b3e1e')});
 g.strokeStyle='#5a2a2a';g.lineWidth=2;g.beginPath();g.arc(1,-55,5,.2,2.9);g.stroke();
 g.fillStyle='#ff5fa2';g.beginPath();g.moveTo(-4,-78);g.lineTo(14,-75);g.lineTo(9,-97);g.fill();line(1,-84,11,-83,'#ffd93b',3);circle(9,-97,4,'#fff');g.restore()}

/* ---------- залы музея ---------- */
const many=(n,f)=>{for(let i=0;i<n;i++)f(i)};
const fl=(e,x,y,z,a=12)=>txt(e,x,y+Math.sin(T*2+x)*a,z);
function world(){const k=S.ep,c=['#2a2150','#3b2a22','#3a1830','#0b1030','#1f2a24','#15122e'][k-1];rect(0,0,2000,1200,c);
 if(k===1){many(9,i=>{rect(80+i*225,240,45,340,'#cdbfa8');rect(70+i*225,220,65,25,'#e8ddc8')});rect(0,570,2000,630,'#4b3a68');many(10,i=>rect(1550+i*30,560-i*28,200,20,'#8d7ba8'));txt('Музей невозможных вещей',1000,170,54,'#ffd166');txt('Здесь хранится всё, чего никогда не существовало',1000,215,24);if(!S.step)rect(240,620,120,200,'#6b3f2e');many(5,i=>fl(['🫖','🎩','🐚','📯','🪐'][i],300+i*340,420,50,30))}
 if(k===2){rect(0,540,2000,660,'#6a4a35');many(4,j=>{rect(100,250+j*75,1800,10,'#8a5a34');many(18,i=>txt(['📻','🧦','🎈','🔔','🪆','📦'][(i+j)%6],140+i*100,248+j*75,38))})}
 if(k===3&&!era){rect(0,560,2000,640,'#7a3b4a');[350,700,1350].forEach((x,i)=>{rect(x-130,300,260,230,'#d9a441');rect(x-115,315,230,200,['#7fd4ff','#2f8f5b','#4a356e'][i]);fl(['🏝️','🍄','⏰'][i],x,430,80,8)})}
 if(era===1){rect(0,0,2000,1200,'#5bb8f5');many(9,i=>fl('☁️',(i*260+T*30)%2200,250+i%3*90,100));ISLES.forEach(([a,b,y,d],i)=>{rect(a,y,b-a,d-y,i%2?'#a97c50':'#69b85a');if(!(i%2))rect(a+40,d,b-a-80,60,'#7a5230')})}
 if(era===2){rect(0,0,2000,1200,'#0f4d46');many(16,i=>{rect(60+i*130,200,30,380+i%3*60,'#5a2a6e');circle(75+i*130,220,70,COL[i%5]+'cc')});many(30,i=>fl(['🍄','🌷','🦋'][i%3],i*197%1950,620+i*83%500,40,6))}
 if(era===3){rect(0,0,2000,1200,'#d8c8a8');many(14,i=>{const x=100+i%7*300,y=250+(i/7|0)*230;circle(x,y,60,'#fff');g.strokeStyle='#333';g.lineWidth=5;g.beginPath();g.moveTo(x,y);const a=T*(i-6)/2;g.lineTo(x+Math.cos(a)*45,y+Math.sin(a)*45);g.stroke()});many(20,i=>txt('⏳',i*233%1950,1200-(T*60+i*97)%650,30))}
 if(k===4){many(60,i=>circle(i*277%2000,i*149%1200,2,'#fff'));many(8,i=>fl(['🪑','🛏️','🚪','🕰️'][i%4],150+i*250,grav?1050:330,60,35));HALL.forEach(([a,b,y,d,q])=>{g.globalAlpha=q===undefined||q===grav?1:.15;rect(a,y,b-a,d-y,q===undefined?'#584a9a':'#4cc9f0')});g.globalAlpha=1;rect(785,wallY()-45,30,90,'#ff4d94');txt(grav?'Гравитация: потолок':'Гравитация: пол',1000,480,28)}
 if(k===5){rect(0,560,2000,640,'#4a3a2a');many(8,i=>{rect(60+i*250,200,180,370,'#6b4a2e');many(5,j=>many(7,q=>rect(72+i*250+q*23,215+j*70,17,50,COL[(i+j+q)%5]+'99')))});many(6,i=>fl('📄',300+i*300,450,34,40))}
 if(k===6){rect(0,580,2000,620,'#2d2752');const lit=S.step>0;many(24,i=>lit&&circle(i*89%2000,200+i*71%360,6,COL[i%5]));rect(880,420,240,300,lit?'#bfe9ff66':'#bfe9ff22');g.strokeStyle=lit?'#ffd166':'#9bd1ff';g.lineWidth=5;g.strokeRect(880,420,240,300);g.globalAlpha=.35;matya(1000,660);g.globalAlpha=1;if(lit)txt('Матя. История, которая ещё не закончилась',1000,390,30,'#ffd166')}
 [...doors()].forEach(o=>{txt(o.icon,o.x,o.y,44);txt(o.name,o.x,o.y+24,14)});
 HID.forEach(([x,y,n,e],i)=>e===k&&!era&&!S.found.includes(i)&&txt('✨',x,y,22));
 const a=active();for(const o of EP[k-1].o){if(S.got.includes(o.id)||o.e!==undefined&&o.e!==era)continue;const on=a.includes(o);if(on)circle(o.x,o.y-12,34+Math.sin(T*5)*4,'#ffd43b55');txt(o.icon,o.x,o.y,34);if(on)txt(o.name,o.x,o.y+22,14)}}
function update(dt){let dx=(K.right?1:0)-(K.left?1:0),dy=(K.down?1:0)-(K.up?1:0);P.moving=!!(dx||dy);
 if(P.moving){P.sit=false;const run=K.run?1.7:1,v=210*run*dt/Math.hypot(dx,dy);const [a,b]=LIM[S.ep-1],nx=Math.max(40,Math.min(1960,P.x+dx*v)),ny=Math.max(a,Math.min(b,P.y+dy*v));if(ok(nx,P.y))P.x=nx;if(ok(P.x,ny))P.y=ny;if(dx)P.dir=dx;const o=P.walk;P.walk+=dt*9*run;if((o/Math.PI|0)!==(P.walk/Math.PI|0))tone(90,.05,'triangle',.15)}
 HID.forEach(([x,y,n,e],i)=>{if(e===S.ep&&!era&&!S.found.includes(i)&&Math.hypot(x-P.x,y-P.y)<40){S.found.push(i);S.secrets++;SFX.coin();say('Секрет: '+n+'!');save()}})}
let last=0;
function frame(t){requestAnimationFrame(frame);if(t-last<32)return;const dt=Math.min((t-last)/1000,.05);last=t;if(mode==='pause')return;T+=dt;P.jump-=dt;P.cheer-=dt;P.use-=dt;msgT-=dt;if(mode==='play'&&!dlg)update(dt);else P.moving=false;
 if(show>0)show-=dt;const high=show>0,z=high?.5:1,f=Math.min(1,dt*4);cam.z+=(z-cam.z)*f;const vw=960/cam.z,vh=540/cam.z;
 cam.x+=(Math.max(0,Math.min(2000-vw,(high?1000:P.x)-vw/2))-cam.x)*f;cam.y+=(Math.max(0,Math.min(1200-vh,(high?600:P.y)-vh/2))-cam.y)*f;
 g.save();g.scale(cam.z,cam.z);g.translate(-cam.x,-cam.y);world();const up=P.jump>0?Math.sin(P.jump/.5*Math.PI)*60:0;g.save();if(grav){g.translate(0,P.y*2-90);g.scale(1,-1)}matya(P.x,P.y-up);g.restore();flash-=dt;
 g.restore();if(flash>0)rect(0,0,960,540,`rgba(180,140,255,${flash*.7})`);
 const n=near();if(mode==='play'&&n)txt(`[E] ${n.name}`,480,470,22,'#ffd43b');if(dlg&&mode==='play'){dlg.n+=dt*40;rect(40,400,880,120,'#000d');g.fillStyle='#fff';g.font='bold 18px system-ui';g.textAlign='left';let line='',y=438;for(const w of dlg.t.slice(0,dlg.n|0).split(' ')){if(g.measureText(line+w).width>820){g.fillText(line,70,y);line='';y+=26}line+=w+' '}g.fillText(line,70,y)}
 if(pending&&!dlg&&show<=0&&mode==='play')results();
 if(mg&&mode==='game')game(dt);
 $('#ch47-hud').innerHTML=mode==='menu'?'':`Эпизод ${S.ep}: ${EP[S.ep-1].n}<br>Шаг ${Math.min(S.step+1,EP[S.ep-1].s.length)}/${EP[S.ep-1].s.length} · ✨ секреты ${S.found.length}/6<br>Задача: ${step()?.[1]||'Эпизод пройден. Esc — меню'}<br><small>WASD · Shift · E · Esc</small>`}

/* ---------- управление ---------- */
const MAP={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ShiftLeft:'run',ShiftRight:'run',KeyE:'e',Space:'jump',Escape:'esc'};
function press(k){audio();if(mode==='game'&&mg.type==='maze'&&/up|down|left|right/.test(k))return input(0,0,k);if(k==='esc'){if(mode==='play'||mode==='game')pause();else if(mode==='pause')mg?($('#ch47-ov').hidden=true,mode='game'):play()}else if(k==='e'){if(mode==='play')dlg?talk():act();else if(mode==='game'&&/react|toss|rhythm/.test(mg.type))input(0,0)}else if(k==='jump'){if(mode==='play'){if(dlg)talk();else if(!(P.jump>0))P.jump=.5}}else K[k]=true}
addEventListener('keydown',e=>{const k=MAP[e.code];if(k){e.preventDefault();if(!e.repeat)press(k)}else if(mode==='game'&&/^[1-9]$/.test(e.key))input(0,0,e.key)});
addEventListener('keyup',e=>K[MAP[e.code]]=false);addEventListener('blur',()=>K={});
document.querySelectorAll('[data-k]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();press(b.dataset.k)};b.onpointerup=b.onpointerleave=b.onpointercancel=()=>K[b.dataset.k]=false});
function pos(e){const r=cv.getBoundingClientRect(),s=Math.min(r.width/960,r.height/540);return[(e.clientX-r.left-(r.width-960*s)/2)/s,(e.clientY-r.top-(r.height-540*s)/2)/s]}
cv.onpointerdown=e=>{audio();if(mode==='play'&&dlg)talk();if(mode==='game'){const[x,y]=pos(e);mg.x=x;input(x,y)}};
cv.onpointermove=e=>{if(mode==='game'&&/catch|dodge/.test(mg.type))mg.x=Math.max(170,Math.min(790,pos(e)[0]))};
menu();requestAnimationFrame(frame);
