// Match presentation only. Seat indices in room data are absolute.
const podium = (() => {
  const titles = [
    ["Perfect Victory","完胜","Vitória perfeita"],
    ["Clutch Victory","决胜局获胜","Vitória no limite"],
    ["Comeback King","惊天逆转","Rei da virada"],
    ["Heartbreaker","惜败","Por um ponto"],
    ["On Fire!","连胜！","Em chamas!"],
    ["Victory!","胜利！","Vitória!"],
    ["Defeat","落败","Derrota"],
    ["Victory!","胜利！","Vitória!"],
    ["Defeat","落败","Derrota"]
  ];
  const lines = [
    ["Perfect game! They didn’t score once!","完胜！一分都没丢！","Que vitória! Não demos nem um ponto!"],
    ["Eleven all, and we pulled it off!","十一平，我们赢下了决胜局！","Onze a onze, e a gente conseguiu!"],
    ["What a comeback!","太棒了，我们逆转了！","Que virada incrível!"],
    ["Oh, one point away. Next time!","哎呀，就差一分。下次再来！","Ah, faltou um pontinho! Na próxima!"],
    ["We’re on fire! Let’s keep going!","连胜啦！继续加油！","Estamos com tudo! Vamos continuar!"],
    ["We did it! What a finish!","我们赢啦！打得漂亮！","Vencemos! Que final!"],
    ["Tough game. Let’s try again.","这局不容易。再来一局吧。","Foi difícil. Vamos tentar de novo."],
    ["That was close! We did it!","好险，我们赢了！","Foi por pouco! Conseguimos!"],
    ["Ouch. We’ll bounce back.","哎呀，下次我们会更强。","Poxa, vamos dar a volta por cima."]
  ];
  function variant(lost,s,streak) {
    const [us,them]=score;
    if(lost) return us===11 && them===12 ? 3 : us<=3 ? 8 : 6;
    if(!them) return 0;
    if(us-stake===11 && them===11) return 1;
    if(finishFX.comeback(s)) return 2;
    if(streak>=3) return 4;
    return them>=10 ? 7 : 5;
  }
  const icons=[
    '<g fill="#96edff"><rect x="3" y="6" width="12" height="16" rx="2" transform="rotate(-14 9 14)"/></g><rect x="8" y="2" width="13" height="18" rx="2" fill="#fff5d2" stroke="#ffa750"/><path fill="#da3550" d="M14.5 5 18 11 14.5 17 11 11Z"/>',
    '<path d="M5 13 8 22H12L10 13Z" fill="#ff9350"/><path d="M2 7H9L18 2V18L9 13H2Z" fill="#ffe284"/><path d="M2 7H9V13H2Z" fill="#ff8554"/><path d="M21 7 23 5M21 10H24M21 13 23 15" stroke="#ffebaf" stroke-width="2"/>',
    '<path fill="#b8a2ff" d="M2 4Q11 8 22 4Q23 19 12 22Q1 19 2 4"/><path fill="#082343" d="M5 9 11 11Q7 14 5 9M19 9 13 11Q17 14 19 9M8 15Q12 17 16 15Q12 21 8 15"/>'
  ];
  const statIcon=i=>'<svg class="statArt" viewBox="0 0 24 24" aria-hidden="true">'+icons[i]+'</svg>';
  const portrait=i=>'<i class="seatpic pic'+i+'"></i>';
  const number=n=>'<b data-points="'+n+'">'+n+'</b>';
  function board(lost,s,pic) {
    if(s?.ffa) {
      const order=[0,1,2,3].sort((a,b)=>s.score[b]-s.score[a]);
      return '<div class="individualResult">'+order.map((i,j)=>
        '<div class="'+(j?'':'leading')+'">'+pic(i)+'<small>'+
        (i===s.me?tr("You","你","Você"):s.highlights?.lineup[i]||s.players[i]||"Bot")+
        '</small>'+number(s.score[i])+'</div>').join("")+'</div>';
    }
    const side=i=>{
      const p=((s?.me||0)+i)%4;
      return '<div class="sideScore'+(lost===i?' leading':'')+'"><small>'+
        (i?tr("Rivals","对手","Rivais"):tr("Us","我方","Nós"))+
        '</small><div>'+pic(p)+pic((p+2)%4)+'</div>'+number(score[i])+'</div>';
    };
    return side(0)+hero(lost)+side(1);
  }
  function hero(lost) {
    return '<div class="heroArt">'+(lost?defeatPortrait()+'<i class="tear"></i>':
      '<img src="trophy.webp" alt="Rezonasaurus">')+'</div>';
  }
  async function speak(id,view) {
    if(!sound||!ctx||!volumes.voices) return;
    try {
      const response=await fetch("audio/final-"+lang+id+".mp3");
      const clip=await ctx.decodeAudioData(await response.arrayBuffer());
      if(view.isConnected&&modal.open&&sound&&volumes.voices) playSpeech(clip);
    } catch { if(view.isConnected&&modal.open) voice(view.classList.contains("loss")?10:9,2); }
  }
  function present(lost,actions,s,pic=portrait,stats="",streak=Number(localStorage.streak||0),fresh=true) {
    const id=variant(lost,s,streak);
    const title=tr(...titles[id]);
    const heading='<span class="medallion '+(title.length>10?'long':'')+'">'+title+'</span>';
    const layout=s?.ffa?' squad4':'';
    const badge=streak>1&&!lost?'<small class="hot">🔥 '+streak+'</small>':'';
    popup(heading,'<div class="finale '+(lost?'loss':'win-game')+layout+' moment'+id+'">'+
      '<div class="resultScene">'+(s?.ffa?hero(lost):'')+board(lost,s,pic)+'</div>'+
      '<p class="partnerLine">'+tr(...lines[id])+badge+'</p>'+
      finishFX.recap(s,pic)+(s?stats:recap())+
      '<div class="resultButtons'+(s?' roomActions':'')+'">'+actions+'</div></div>');
    modal.querySelectorAll(".highlights div>span").forEach((span,i,all)=>
      span.insertAdjacentHTML("afterbegin",statIcon(i===all.length-1?2:i)));
    const h=modal.querySelector('h2'), view=modal.querySelector('.finale');
    h.tabIndex=-1;
    h.focus({preventScroll:true});
    modal.scrollTop=0;
    if(!fresh) return;
    music?.hush();
    if(s) {
      hit(lost?'defeat':'victory');
      buzz(lost?16:[24,50,18]);
    }
    if(!lost) finishFX.victory();
    speak(id,view);
    if(!quietMotion.matches) reveal(view,h,lost,id,!s&&run.levelUp);
  }
  function reveal(view,h,lost,id,levelUp) {
    const scene=view.querySelector('.resultScene');
    const animation=(el,frames,delay,duration=330)=>el?.animate(frames,{
      delay,duration,easing:'cubic-bezier(.18,.76,.25,1)',fill:'backwards'
    });
    const rise=[{opacity:0,translate:'0 2cqw'},{opacity:1,translate:'0 0'}];
    animation(h,[{opacity:0,scale:1.32},{scale:.94,opacity:1},{scale:1}],180,420);
    animation(scene.querySelector('.heroArt'),lost?
      [{opacity:0,translate:'0 -12%'},{opacity:1,rotate:'-4deg',translate:'0 5%'},{rotate:'0deg',translate:'0 0'}]:
      [{opacity:0,translate:'0 25%',scale:.7},{opacity:1,translate:'0 -9%',scale:1.06},{translate:'0 0',scale:1}],410,610);
    if(!lost) {
      for(const sign of [-1,1]){
        const tile=document.createElement('i');
        tile.className='tossTile';
        tile.textContent=sign<0?'♥':'♠';
        scene.append(tile);
        const flight=animation(tile,[
          {opacity:0,translate:'0 0'},
          {opacity:1,translate:sign*10+'cqw -14cqw',rotate:sign*90+'deg',offset:.53},
          {opacity:0,translate:sign*18+'cqw 2cqw',rotate:sign*230+'deg'}
        ],560,800);
        flight.onfinish=()=>tile.remove();
      }
    }
    const timers=[];
    const after=(delay,fn)=>timers.push(setTimeout(()=>{if(view.isConnected&&modal.open)fn()},delay));
    scene.querySelectorAll('.sideScore,.individualResult>div').forEach(el=>animation(el,rise,720));
    const points=Array.from(scene.querySelectorAll('[data-points]'));
    const paint=f=>points.forEach(el=>el.textContent=Math.round(Number(el.dataset.points)*f));
    paint(0);
    for(let i=1;i<=12;i++) after(810+i*40,()=>paint(i/12));
    animation(view.querySelector('.partnerLine'),rise,900);
    animation(view.querySelector('.spotlight'),rise,1120);
    animation(view.querySelector('.recap,.highlights'),rise,1360);
    view.querySelectorAll('.recap section span,.highlights>div').forEach((el,i)=>{
      animation(el,rise,1410+i*95);
      after(1460+i*95,()=>cue('touch'));
    });
    const bar=view.querySelector('progress');
    animation(bar,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],1630,520);
    if(levelUp) {
      animation(view.querySelector('.resultXP'),[{scale:1},{scale:1.07,color:'#fff'},{scale:1}],1920,410);
      after(1930,()=>cue('won'));
    }
    animation(view.querySelector('.resultButtons'),rise,1820,380);
    after(1040,()=>cue('flip'));
    const count=finishFX.light?7:lost?12:22;
    function burst(host,delay,symbols) {
      for(let i=0;i<count;i++){
        const bit=document.createElement('i');
        bit.className='glint';
        bit.textContent=symbols[i%symbols.length];
        bit.style.left=(10+(i*37)%74)+'%';
        bit.style.color=['#fffbc6','#ffc048','#86ffdd','#fff'][i%4];
        host.append(bit);
        const dy=lost?12:18;
        const a=animation(bit,[{opacity:0,translate:'0 0'},{opacity:.94,offset:.25},
          {opacity:0,translate:((i%5)-2)*2+'cqw -'+(dy+i%8)+'cqw',rotate:(lost?35:180)+'deg'}],
          delay+(i*73)%570,lost?1700:990);
        a.onfinish=()=>bit.remove();
      }
    }
    burst(scene,510,['✦★','♠✦','↑✧','·◇','✦♦','✧★','·✧','✧♣','··'][id]);
    if(levelUp) burst(view.querySelector('.resultXP'),1850,'✦');
    const controls=view.querySelector('.resultButtons');
    const skip=()=>{
      controls.inert=false;
      if(!view.isConnected)return;
      timers.forEach(clearTimeout);
      paint(1);
      modal.getAnimations({subtree:true}).forEach(a=>{
        if(a.effect.getTiming().iterations!==Infinity)a.finish();
      });
      view.querySelectorAll('.glint').forEach(el=>el.remove());
    };
    // A skip tap on a still-hidden button must never trigger a rematch or exit.
    controls.inert=true;
    after(1850,()=>controls.inert=false);
    modal.addEventListener('pointerdown',skip,{once:true});
    setTimeout(()=>modal.removeEventListener('pointerdown',skip),2300);
  }
  function rematch(action,style) {
    const arrow='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11a8 8 0 1 1 2 6M4 4v7h7"/></svg>';
    return btn(arrow+tr("Rematch","再来一局","Revanche"),action,style+" rematchAction");
  }
  return {present,statIcon,rematch};
})();
