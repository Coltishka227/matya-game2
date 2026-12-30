'use strict';
(() => {
 const root=document.getElementById('ch56-root'), toast=document.getElementById('ch56-toast'), KEY='ch56_progress';
 const letters=[
 {author:'Ку1туарка',text:`Матенька ми тебя очень любим и в етот прекрасной день хочу тебя поздравить с новым годом!!!! Надеюсь у тебя сейчас хорошее настроение, я тебе желаю самого лучшего и опять поздравляю с новым годом!!!!!`},
 {author:'позi мэттлэр',text:`тривет не скажу от кого🤩 эув ладно
значет шьо я тут провела некие расследования и решила что ты 👍молодец
пусть тебе светит солнце в голову и все норм
gkwю для на месте
с днем незалежностивоот
б
люблюю вас желаю прожить не вырезав почку и суглобы
таквсе с новЫм годом!😊⭐️`},
 {author:'plus point',text:`МАТЯ С НОВЫМ ГОДОМ ТЕБЯ!!!! Как же я рад что с тобой познакомиться, ты просто прекрасная, желаю тебе на новый год всего самого хорошего, знай что мы все тебя очень любим, ты наша самая яркая звёздочка!!!!!! С новый годом!!!!`},
 {author:'Саша',text:`Привет, с новым годом тебя, Матя! Уже наступил или наступает 27 год, и я решила написать письмо поздравление тебе. С новым годом тебя еще раз. Желаю тебе еще больше радости и счастья чем было в этом году и офк больше встреч с Ариной!!! Стать амбасадором спанчбоба. Спасибо тебе за этот год, хоть мы и не много общаемся, но твои стримы были мои счастливые минуты, и я не могла перестать смеяться на них!! Надеюсь увидеть еще больше веселых стримов . Целую!!!`},
 {author:'Бентри',text:`Дорогая Матя!

Желаю тебе счастливого Рождества! Пусть все твои мечты станут реальностью, пусть эта зима пройдёт спокойно, тепло и со снегом. Желаю, чтобы ты в следующем году (2027) была молодцом, хорошо училась, чаще занималась любимыми хобби, всегда была в хорошем настроении и много чего другого! Пусть все плохие воспоминания за этот год останутся в прошлом, а в новом появятся хорошие! Надеюсь, ты отлично отпразднуешь приход Нового года со своей семьёй и друзьями!`},
 {author:'Спрунки',text:`С НГ МАТЯ!!
желаю в новом году всего наилучшего, новых знакомств, меньше ужасов и смамое главное СЧАТЬЯ!!!!
мне очень приятно было встретить в этом году человека который настолько радосен и ваще крут!! я рада чт могу находить единомышленников и впринципе просто добрых людишэк среди других ничего из себя не представляющхх людей
хорошего праздничка, подарков крутых и настроения прекрасного!!
с новым годам!!`},
 {author:'Норсон (рдэ)',text:`Привеет

Поздравляю тя искренне с новым годом,Помню как почти каждый новый год поздравляли друг друга в тг и общались дальше,щас конечно общение чуть меньше стало,но все же я бы с удовольствием ответил на твое сообщение сразу и общался бы пару часиков.
Я надеюсь что этот новый год ты встретишь в кругу Реально ценных тебе людей,что будешь рада увидеть как и старых так и новых людей в этом году,Да и вообщем что все будет хорошо
Надеюсь что в этом году будем общаться по больше,да и что вообще будем

С Новым годам Матяяу`},
 {author:'Арина',text:`С Новым годом моя любимая Матенька! Я хочу пожелать тебе удачи в новом году! Хочу чтобы у тебя было всё хорошо и чтобы ты всегда была счастлива и оставалась такой же веселой! Ещё хотела сказать что ты очень милая и я бы тебя зацьомала! :3`},
 {author:'пользователь, создатель игры',text:`Матя, с наступающим Новым годом! ❤️🎄

Хочу поздравить тебя с этим замечательным праздником и пожелать, чтобы 2027 год принёс тебе как можно больше счастливых моментов, радости, улыбок и приятных событий. Пусть всё, о чём ты мечтаешь, постепенно становится реальностью, пусть рядом будут хорошие люди, которые будут поддерживать тебя, ценить и никогда не давать поводов грустить.

Я очень рад, что мы познакомились ещё в апреле. Пусть тогда мы не так активно общались, но особенно приятно осознавать, насколько сильно наше общение изменилось с конца октября. За это время ты стала для меня действительно близким и дорогим человеком. И я ни капельки не жалею, что мы познакомились.

Спасибо тебе за наши разговоры, за проведённое вместе время, за шутки, смешные моменты и даже за самые обычные переписки. Иногда даже небольшой разговор с человеком может сделать день намного лучше, и я рад, что у меня есть такой человек, как ты.

Хочу, чтобы в новом году у тебя было поменьше переживаний, разочарований и грустных дней. Чтобы любые трудности решались, мечты сбывались, а поводов для улыбки становилось только больше. Никогда не забывай, что ты замечательный человек и заслуживаешь всего самого хорошего!

Надеюсь, что в 2027 году мы продолжим так же общаться, узнавать друг друга ещё лучше, делиться всякими новостями, поддерживать друг друга и создавать новые приятные воспоминания. Очень хочется, чтобы наша дружба только крепла, несмотря на расстояние.

Спасибо тебе за то, что появилась в моей жизни. Я очень ценю тебя и наше общение. ❤️

С наступающим Новым годом, Матя! Пусть 2027 год будет для тебя по-настоящему счастливым! 🥹❤️🎄`}
 ];
 const fresh=()=>({intro:false,giftOpened:false,examples:null,index:0,correct:0,quizDone:false,collection:false,opened:[],read:[],authors:[],finale:false,ended:false,muted:false,volume:55});let S=fresh();try{S={...S,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{};for(const k of ['opened','read','authors'])if(!Array.isArray(S[k]))S[k]=[];
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};let ac=null,ready=false;const vol=document.getElementById('ch56-volume');vol.value=S.volume;document.getElementById('ch56-mute').textContent=S.muted?'Звук: выкл':'Звук: вкл';
 function init(){if(ready)return;ready=true;try{ac=new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch{ac=null}}
 function tone(f=500,d=.1){if(!ac||S.muted||!S.volume)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.frequency.value=f;g.gain.setValueAtTime(.04*S.volume/55,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)}
 document.addEventListener('pointerdown',init,{once:true});vol.addEventListener('input',()=>{S.volume=+vol.value;save()});document.getElementById('ch56-mute').onclick=e=>{init();S.muted=!S.muted;e.currentTarget.textContent=S.muted?'Звук: выкл':'Звук: вкл';save();tone(500)};
 document.getElementById('ch56-reset').onclick=()=>{init();if(confirm('Сбросить весь прогресс главы 56? Сохранения остальных глав не изменятся.')){S=fresh();vol.value=55;save();render()}};
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function mkbtn(label,action){return `<button class="ch56-button" data-a="${action}">${label}</button>`}
 function makeExamples(){if(S.examples?.length===10)return;const a=[];for(let x=2;x<=12;x++)for(let y=2;y<=12;y++)a.push([x,y]);for(let i=a.length-1;i;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}S.examples=a.slice(0,10);S.index=0;S.correct=0;save()}
 function room(){root.innerHTML=`<section class="ch56-panel ch56-room-intro"><img class="ch56-model" src="../chapter43/matya.svg" alt="Матя"><h1>Добро пожаловать домой, Матя!</h1><p>За окном тихо падает снег, ёлка сияет огоньками, а на столе тебя ждёт подарок.</p><div class="ch56-gift ${S.giftOpened ? 'ch56-opened' : ''}"><span>Для Мати</span></div>${S.giftOpened ? '<div class="ch56-scroll">Прежде чем открыть письма, тебе предстоит небольшое испытание!</div>' : ''}<p>Внутри тебя ждёт кое-что особенное.</p><div class="ch56-row">${mkbtn(S.giftOpened ? 'Начать' : 'Открыть подарок',S.giftOpened ? 'start-quiz' : 'gift')}</div></section>`}
 function quiz(){makeExamples();const [a,b]=S.examples[S.index];root.innerHTML=`<section class="ch56-panel"><h2>Небольшое испытание</h2><div class="ch56-stars">${Array.from({length:10},(_,i)=>`<span class="${i<S.correct?'ch56-lit':''}">★</span>`).join('')}</div><div class="ch56-quiz"><div class="ch56-progress">Пример ${S.index+1} из 10</div><div class="ch56-equation">${a} × ${b} = ?</div><form id="ch56-form"><input class="ch56-answer" id="ch56-answer" inputmode="numeric" autocomplete="off" aria-label="Ответ"><div class="ch56-row"><button class="ch56-button">Ответить</button></div></form></div><div class="ch56-progress">Прогресс: ${S.correct} / 10</div></section>`;document.getElementById('ch56-answer').focus({preventScroll:true})}
 function collection(){root.innerHTML=`<section class="ch56-panel"><h2>Письма, которые останутся</h2><p>Открывай конверты в любом порядке. Имя автора появится только по твоему желанию.</p><div class="ch56-envelope-grid">${letters.map((l,i)=>`<button class="ch56-envelope ${i===8?'ch56-personal':''} ${S.read.includes(i)?'ch56-read':''}" style="--env:${['#df7183','#716ac0','#d8a33f','#79a7c4','#bc79a1','#7eae8a','#ba825b','#77a9d1','#d5a743'][i]}" data-a="letter" data-i="${i}"><b>${i===8?'♥':'✉'}</b><small>${S.read.includes(i)?'прочитано':'письмо '+(i+1)}</small></button>`).join('')}</div><div class="ch56-progress">Прочитано: ${S.read.length} / 9</div>${Array.from({length:8},(_,i)=>i).every(i=>S.read.includes(i))?`<h2>Ты прочитала все письма</h2>${S.read.includes(8)?mkbtn('Продолжить','finale'):'<p>Открой главное личное письмо, когда будешь готова.</p>'}`:''}</section>`}
 function letter(i){const l=letters[i],shown=S.authors.includes(i);root.innerHTML=`<section class="ch56-letter ${i===8?'ch56-personal-letter':''}"><h2>${i===8?'Главное письмо':'Письмо '+(i+1)}</h2><div class="ch56-letter-text">${esc(l.text)}</div><div class="ch56-author" ${shown?'':'hidden'}>Автор: ${esc(l.author)}</div><div class="ch56-row">${shown?'':mkbtn('Узнать автора','author')}${mkbtn('К письмам','back')}</div></section>`}
 function render(){document.body.dataset.scene=S.finale?'finale':S.collection?'collection':S.quizDone?'done':S.intro?'quiz':'room';if(S.ended){root.innerHTML='<section class="ch56-panel"><div class="ch56-final">❄️ ✨ 🎄 ✨ ❄️</div><h1>Спасибо за это приключение, Матя!</h1><p>Все письма останутся с тобой.</p><div class="ch56-row"><button class="ch56-button" data-a="main-menu">В главное меню</button></div></section>';return}if(S.finale){root.innerHTML=`<section class="ch56-panel"><img class="ch56-model" src="../chapter43/matya.svg" alt="Матя"><p class="ch56-final">Некоторые моменты заканчиваются, но воспоминания остаются.</p><p class="ch56-final">Спасибо, что прошла это приключение.</p><div class="ch56-row">${mkbtn('С Новым 2027 годом, Матя!','finalcard')}</div></section>`;return}if(S.collection){if(Number.isInteger(S.current)){letter(S.current);return}collection();return}if(S.quizDone){root.innerHTML=`<section class="ch56-panel"><div class="ch56-stars">${'<span class="ch56-lit">★</span>'.repeat(10)}</div><h1>Ты справилась!</h1><p>Все десять звёзд зажглись.</p>${mkbtn('Открыть письма','collection')}</section>`;return}if(S.intro)quiz();else room()}
 root.addEventListener('submit',e=>{if(e.target.id!=='ch56-form')return;e.preventDefault();init();const input=document.getElementById('ch56-answer');if(!input.value.trim()){toast.textContent='Введи ответ.';toast.classList.add('ch56-show');setTimeout(()=>toast.classList.remove('ch56-show'),1300);return}const[a,b]=S.examples[S.index];if(Number(input.value)===a*b){S.correct++;S.index++;tone(700,.13);if(S.index===10){S.quizDone=true;S.collection=false}save();render()}else{tone(180,.15);input.value='';toast.textContent='Попробуй ещё раз!';toast.classList.add('ch56-show');setTimeout(()=>toast.classList.remove('ch56-show'),1300);input.focus()}});
 root.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;init();const a=b.dataset.a;tone(520,.07);if(a==='gift'){S.giftOpened=true;save();tone(660,.18);render()}else if(a==='start-quiz'){S.intro=true;makeExamples();save();render()}else if(a==='collection'){S.collection=true;save();render()}else if(a==='letter'){const i=+b.dataset.i;S.current=i;if(!S.opened.includes(i))S.opened.push(i);save();tone(740,.13);letter(i)}else if(a==='author'){if(!S.authors.includes(S.current))S.authors.push(S.current);save();tone(880,.18);letter(S.current)}else if(a==='back'){if(!S.read.includes(S.current))S.read.push(S.current);S.current=null;save();render()}else if(a==='finale'){S.finale=true;save();[523,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,.2),i*120));render()}else if(a==='finalcard'){root.innerHTML=`<section class="ch56-panel"><div class="ch56-stars">✧ ✨ ✧</div><h1>С Новым 2027 годом, Матя!</h1><p>Пусть впереди будет ещё больше счастливых дней, добрых людей и прекрасных воспоминаний.</p>${mkbtn('Завершить игру','end')}</section>`}else if(a==='main-menu'){location.href='../index.html'}else if(a==='end'){S.ended=true;save();try{if(window.parent&&window.parent!==window&&typeof window.parent.onChapterCompleted==='function')window.parent.onChapterCompleted(56,{completed:true,chapter:56})}catch{}render()}});
 render();
 const cv=document.getElementById('ch56-scene'),ctx=cv.getContext('2d');let flakes=Array.from({length:36},()=>({x:Math.random()*854,y:Math.random()*480,r:1+Math.random()*2,v:.3+Math.random()*.6}));let raf=0,last=0;
 function resize(){const d=Math.min(devicePixelRatio||1,1.5);cv.width=Math.round(cv.clientWidth*d);cv.height=Math.round(cv.clientHeight*d);ctx.setTransform(d,0,0,d,0,0)}addEventListener('resize',resize);resize();
 function draw(){const w=cv.clientWidth,h=cv.clientHeight,s=Math.max(w/854,h/480);ctx.clearRect(0,0,w,h);ctx.save();ctx.scale(s,s);const bg=ctx.createLinearGradient(0,0,0,480);bg.addColorStop(0,'#6d91ad');bg.addColorStop(.65,'#e6d6c5');bg.addColorStop(1,'#bf896d');ctx.fillStyle=bg;ctx.fillRect(0,0,854,480);ctx.fillStyle='#f4e6d4';ctx.fillRect(0,0,854,360);ctx.fillStyle='#bd8a6e';ctx.fillRect(0,360,854,120);ctx.fillStyle='#8bb7d3';ctx.fillRect(50,60,250,190);ctx.strokeStyle='#fff0d3';ctx.lineWidth=10;ctx.strokeRect(50,60,250,190);ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(175,62);ctx.lineTo(175,248);ctx.moveTo(52,155);ctx.lineTo(298,155);ctx.stroke();for(const f of flakes){f.y+=f.v;if(f.y>245){f.y=60;f.x=50+Math.random()*250}ctx.fillStyle='#fff';ctx.globalAlpha=.8;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,7);ctx.fill()}ctx.globalAlpha=1;ctx.fillStyle='#507454';ctx.beginPath();ctx.moveTo(535,325);ctx.lineTo(640,95);ctx.lineTo(745,325);ctx.closePath();ctx.fill();ctx.fillStyle='#3f6849';ctx.beginPath();ctx.moveTo(555,260);ctx.lineTo(640,72);ctx.lineTo(725,260);ctx.closePath();ctx.fill();ctx.fillStyle='#835b42';ctx.fillRect(624,315,32,55);for(let i=0;i<14;i++){ctx.fillStyle=['#ef8a8f','#efd176','#c4dff0'][i%3];ctx.beginPath();ctx.arc(550+(i*47)%170,130+(i*31)%160,4,0,7);ctx.fill()}ctx.strokeStyle='#557859';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,40);ctx.quadraticCurveTo(400,100,854,40);ctx.stroke();for(let i=0;i<11;i++){ctx.fillStyle=['#f3ce70','#e87982','#fff1c1'][i%3];ctx.beginPath();ctx.arc(i*82,50+Math.sin(i)*14,5,0,7);ctx.fill()}ctx.fillStyle='#79513e';ctx.fillRect(80,350,310,18);ctx.fillRect(100,368,14,80);ctx.fillRect(350,368,14,80);ctx.fillStyle='#d9687c';ctx.fillRect(115,316,55,34);ctx.fillStyle='#f4d27e';ctx.fillRect(136,316,12,34);ctx.restore()}
 function frame(t){if(t-last>32){last=t;draw()}raf=requestAnimationFrame(frame)}raf=requestAnimationFrame(frame);
})();








