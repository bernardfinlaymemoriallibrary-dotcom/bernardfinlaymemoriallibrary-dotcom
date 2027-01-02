/* Hebrew shelves: inside עברית, three picture cards (comics, children, adults) with fading covers. */
(function(){
  if(window.__hebShelvesWired) return; window.__hebShelvesWired=true;
  var HEB='עברית';
  var SHELVES=[['comics','קומיקס','😄'],['kids','ספרי ילדים','🧸'],['adult','נוער ומבוגרים','📚']];
  var sub=null, box=null, timers=[];
  /* Shelves picked by the admin are saved with the book statuses, which visitors can read. */
  function movedShelf(k){ return (_libState.statuses||{})['shelf::'+k]; }
  /* Cards as edited by the admin (names, additions, removals). gone = where a removed card's books go. */
  function config(){
    try{ var c=JSON.parse((_libState.statuses||{})['shelfcfg']); if(c&&c.cards&&c.cards.length) return {cards:c.cards,gone:c.gone||{},removed:c.removed||[]}; }catch(e){}
    return {cards:SHELVES.map(function(x){ return {id:x[0],name:x[1],icon:x[2]}; }),gone:{teen:'adult'},removed:[]};
  }
  function resolve(id,c){
    var have=function(x){ return c.cards.some(function(k){ return k.id===x; }); };
    for(var i=0;i<20&&!have(id);i++){ if(!c.gone[id]) break; id=c.gone[id]; }
    return have(id)?id:(have('adult')?'adult':c.cards[c.cards.length-1].id);
  }
  function saveConfig(c){ var o=getStatuses(); o['shelfcfg']=JSON.stringify(c); saveStatuses(o); return _syncLoaded?_syncChain:Promise.resolve(false); }
  function saveMoved(k,v){ var o=getStatuses(); o['shelf::'+k]=v; saveStatuses(o); return _syncLoaded?_syncChain:Promise.resolve(false); }
  function picker(c,k,shelf){
    var l=c.querySelector('.hebPick');
    if(!isAdmin()||!shelf){ if(l) l.remove(); return; }
    if(!l){
      l=document.createElement('label'); l.className='hebPick'; l.textContent='מדף: ';
      var s=document.createElement('select');
      s.onchange=function(){
        saveMoved(k,s.value).then(function(ok){ if(ok) showToast('הועבר ✓'); apply(); build(); });
        apply(); build();
      };
      l.appendChild(s); c.appendChild(l);
    }
    var sel=l.querySelector('select'), cards=config().cards, names=JSON.stringify(cards);
    if(sel.getAttribute('data-cards')!==names){
      sel.setAttribute('data-cards',names); sel.textContent='';
      cards.forEach(function(x){ var o=document.createElement('option'); o.value=x.id; o.textContent=x.name; sel.appendChild(o); });
    }
    sel.value=shelf;
  }
  /* Sorted by title and author. Anything not matched goes to adults. */
  function has(s,list){ for(var i=0;i<list.length;i++){ if(s.indexOf(list[i])!==-1) return true; } return false; }
  function shelfOf(b){ return resolve(autoShelf(b),config()); }
  function autoShelf(b){
    var m=movedShelf(bookKey(b)); if(m) return m;
    var t=b.title||'', a=(b.author||'').trim();
    if(has(t,['קומיקס','שיראז','ילדי רב החובל','מסעות שלומיאלי'])||has(a,['ספרא','קומיקס'])) return 'comics';
    if(has(t,['אנשים מקצה המחנה','מקום לשתים','ליקר שוקולד','פריחת חבצלת','חלון הזדמנויות'])||has(a,['לייבנשטיין','קינן','שמע'])||(a==='לאה פריד'&&!has(t,['נאן']))) return 'adult';
    if(has(a,['פוקס','דן מלך','גנז','גנץ','גוטמן','בקרמן','שאץ','אורן','ברוידא','גוֹלד','שפיגל','שוורצמן','מירי','לוזוניק','לוונשטיין','ריינר','סוכת'])
      ||has(t,['סבתא שמחה','אליהו הנביא','אלישמע ואפרים','שלום לך שבת','משלי שועלים','קל לצייר','ראשית המידע','נתי ומתי','שלומי ושלזי'])) return 'kids';
    return 'adult';
  }
  function books(){ return allBooks().filter(function(b){ return b.category===HEB; }); }
  function onHeb(){ var p=document.getElementById('page-books'), s=document.getElementById('sb'); return CAT===HEB && p && !p.classList.contains('cat-home') && !(s&&s.value.trim()); }
  var editBtn=null, panel=null;
  function el(tag,text,cls){ var x=document.createElement(tag); if(text) x.textContent=text; if(cls) x.className=cls; return x; }
  function closeEditor(){ if(panel){ panel.remove(); panel=null; } }
  function openEditor(){
    closeEditor();
    if(!_syncLoaded){ showToast('Still loading, try again in a moment'); return; }
    var c=config(), rows=[];
    var counts={}; books().forEach(function(b){ var id=shelfOf(b); counts[id]=(counts[id]||0)+1; });
    panel=el('div',null,'hebPanel'); var form=el('div',null,'hebForm'); panel.appendChild(form);
    form.appendChild(el('h3','עריכת כרטיסים'));
    var list=el('div'); form.appendChild(list);
    function refresh(){
      rows.forEach(function(r){
        var keep=r.to.value; r.to.textContent='';
        rows.filter(function(o){ return o!==r&&!o.off.checked; }).forEach(function(o){ var op=el('option','הספרים עוברים אל: '+(o.name.value.trim()||'(בלי שם)')); op.value=o.id; r.to.appendChild(op); });
        if(keep) r.to.value=keep; if(r.to.selectedIndex<0) r.to.selectedIndex=0;
        r.to.style.display=r.off.checked&&counts[r.id]?'block':'none';
      });
    }
    function addRow(card,isNew){
      var r={id:card.id,icon:card.icon,isNew:isNew}, d=el('div',null,'hebRow');
      r.name=el('input'); r.name.type='text'; r.name.value=card.name; r.name.maxLength=30; r.name.placeholder='שם הכרטיס'; r.name.oninput=refresh;
      var lab=el('label',null,'hebOff'); r.off=el('input'); r.off.type='checkbox'; r.off.onchange=refresh; lab.appendChild(r.off); lab.appendChild(document.createTextNode(' להסיר'));
      r.to=el('select');
      d.appendChild(r.name); d.appendChild(el('span',(counts[card.id]||0)+' ספרים','hebCount')); d.appendChild(lab); d.appendChild(r.to);
      list.appendChild(d); rows.push(r); refresh();
    }
    c.cards.forEach(function(card){ addRow(card,false); });
    var add=el('button','+ כרטיס חדש','hebMini'); add.type='button'; add.onclick=function(){ addRow({id:'c'+Date.now()+rows.length,name:'',icon:'📖'},true); }; form.appendChild(add);
    var back=[];
    c.removed.forEach(function(card){
      var lab=el('label',null,'hebBack'), cb=el('input'); cb.type='checkbox'; lab.appendChild(cb); lab.appendChild(document.createTextNode(' להחזיר את "'+card.name+'" עם הספרים שלו')); form.appendChild(lab); back.push({cb:cb,card:card});
    });
    var save=el('button','שמירה','hebSave'); save.type='button';
    var cancel=el('button','ביטול','hebMini'); cancel.type='button'; cancel.onclick=closeEditor;
    form.appendChild(save); form.appendChild(cancel);
    save.onclick=function(){
      var next={cards:[],gone:{},removed:c.removed.slice()}, seen={}, msg=[], bad='';
      Object.keys(c.gone).forEach(function(k){ next.gone[k]=c.gone[k]; });
      back.forEach(function(x){ if(!x.cb.checked) return; delete next.gone[x.card.id]; next.removed=next.removed.filter(function(k){ return k.id!==x.card.id; }); next.cards.push(x.card); seen[x.card.name]=1; msg.push('להחזיר: '+x.card.name); });
      var restored=next.cards.splice(0);
      rows.forEach(function(r){
        var name=r.name.value.trim(), old=c.cards.filter(function(k){ return k.id===r.id; })[0];
        if(r.off.checked){
          if(old){ next.gone[r.id]=r.to.value; next.removed.push(old); msg.push('להסיר: '+old.name+' ('+(counts[r.id]||0)+' ספרים)'); }
          return;
        }
        if(!name){ bad='לכל כרטיס צריך שם'; return; }
        if(seen[name]){ bad='יש שני כרטיסים באותו שם'; return; }
        seen[name]=1; next.cards.push({id:r.id,name:name,icon:r.icon});
        if(!old) msg.push('כרטיס חדש: '+name); else if(old.name!==name) msg.push('שינוי שם: '+old.name+' ← '+name);
      });
      next.cards=next.cards.concat(restored);
      if(!bad&&!next.cards.length) bad='צריך להשאיר לפחות כרטיס אחד';
      if(bad){ showToast(bad); return; }
      if(!msg.length){ closeEditor(); return; }
      if(!confirm('השינויים יופיעו לכל המבקרים באתר:\n\n'+msg.join('\n')+'\n\nלשמור?')) return;
      save.disabled=true;
      saveConfig(next).then(function(ok){ if(ok){ showToast('נשמר ✓'); closeEditor(); } else { save.disabled=false; } build(); });
      build();
    };
    document.body.appendChild(panel);
  }
  function css(){
    var s=document.createElement('style');
    s.textContent='#hebShelves{direction:rtl;display:flex;flex-wrap:wrap;justify-content:center;gap:14px;margin:16px auto 22px;padding:0 16px;max-width:1240px}'
    +'#hebShelves .catTile{flex:1 1 140px;max-width:170px;min-height:230px}'
    +'#hebShelves .catTile.sel{outline:4px solid #b87333;outline-offset:2px}'
    +'#page-books.heb-pick #grid,#page-books.heb-pick .results-bar{display:none!important}'
    +'.hebPick{display:block;direction:rtl;text-align:center;padding:6px 10px 12px;font-weight:700}.hebPick select{font:inherit;padding:5px 8px;border-radius:8px;border:2px solid #b87333}';
    s.textContent+='#hebEdit{display:block;margin:-8px auto 20px;font:inherit;font-weight:700;padding:8px 18px;border-radius:20px;border:2px solid #b87333;background:#fff;color:#1a1208;cursor:pointer}'
    +'.hebPanel{position:fixed;inset:0;background:rgba(26,18,8,.6);z-index:9000;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:24px 10px;direction:rtl}'
    +'.hebForm{background:#fff;color:#1a1208;border-radius:14px;padding:18px;width:100%;max-width:460px}'
    +'.hebRow{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 0;border-bottom:1px solid #e6dccd}'
    +'.hebRow input[type=text]{flex:1 1 160px;min-width:0;font:inherit;font-size:16px;padding:8px;border:2px solid #b87333;border-radius:8px}.hebRow select{flex:1 1 100%;font:inherit;padding:7px;border-radius:8px}'
    +'.hebBack{display:block;padding:8px 0}.hebForm button{font:inherit;font-weight:700;padding:9px 18px;border-radius:20px;border:2px solid #b87333;background:#fff;color:#1a1208;cursor:pointer;margin:12px 0 0 8px}.hebForm button.hebSave{background:#1a1208;color:#fff}';
    document.head.appendChild(s);
  }
  function apply(){
    var page=document.getElementById('page-books'), grid=document.getElementById('grid'); if(!page||!grid||!box) return;
    var on=onHeb();
    box.style.display=on?'flex':'none';
    if(editBtn) editBtn.style.display=(on&&isAdmin())?'block':'none';
    if(!on) closeEditor();
    page.classList.toggle('heb-pick',on&&!sub);
    var byKey={}; books().forEach(function(b){ byKey[bookKey(b)]=shelfOf(b); });
    [].slice.call(grid.querySelectorAll('.card')).forEach(function(c){
      var w=c.querySelector('.cw[data-key]'), k=w&&w.getAttribute('data-key');
      c.style.display=(on&&sub&&byKey[k]!==sub)?'none':'';
      picker(c,k,byKey[k]);
    });
    [].slice.call(box.querySelectorAll('.catTile')).forEach(function(t){ t.classList.toggle('sel',t.getAttribute('data-shelf')===sub); });
  }
  var lastSig=null;
  function build(){
    var all=books(); if(!all.length||!box) return;
    var covers=function(b){ var c=window.coverForBook(b); return c&&typeof c.img==='string'&&c.img.indexOf('data:image/svg')!==0?c.img:''; };
    var cfg=config(); if(sub) sub=resolve(sub,cfg);
    var sig=JSON.stringify(cfg.cards)+all.map(function(b){ return shelfOf(b)+covers(b); }).join('|');
    if(sig===lastSig) return; lastSig=sig;
    timers.forEach(clearInterval); timers=[]; box.innerHTML='';
    cfg.cards.forEach(function(card,n){
      var sh=[card.id,card.name,card.icon||'📖'];
      var mine=all.filter(function(b){ return shelfOf(b)===sh[0]; });
      var t=document.createElement('button'); t.type='button'; t.className='catTile'; t.setAttribute('data-shelf',sh[0]);
      [['catI',sh[2]],['catN',sh[1]],['catC',mine.length+' ספרים']].forEach(function(p){ var x=document.createElement('span'); x.className=p[0]; x.textContent=p[1]; t.appendChild(x); });
      var urls=mine.map(covers).filter(Boolean).sort(function(){ return Math.random()-0.5; }).slice(0,4);
      if(urls.length){
        var pics=document.createElement('div'); pics.className='catPics';
        urls.forEach(function(u,k){ var im=document.createElement('img'); im.alt=''; im.onerror=function(){ this.style.display='none'; }; im.src=u; if(!k) im.className='on'; pics.appendChild(im); });
        t.insertBefore(pics,t.firstChild); t.classList.add('hasPics');
        if(urls.length>1){
          var i=0, imgs=pics.querySelectorAll('img');
          timers.push(setInterval(function(){ if(document.hidden) return; imgs[i].classList.remove('on'); i=(i+1)%imgs.length; imgs[i].classList.add('on'); },3500+n*250));
        }
      }
      t.onclick=function(){ sub=sh[0]; apply(); };
      box.appendChild(t);
    });
    apply();
  }
  function init(){
    var page=document.getElementById('page-books'), grid=document.getElementById('grid'), ct=document.getElementById('ct');
    if(!page||!grid||!ct||!document.getElementById('catLanding')) return setTimeout(init,300);
    css();
    box=document.createElement('div'); box.id='hebShelves'; box.style.display='none'; ct.parentNode.insertBefore(box,ct.nextSibling);
    editBtn=el('button','✏️ עריכת כרטיסים'); editBtn.type='button'; editBtn.id='hebEdit'; editBtn.style.display='none'; editBtn.onclick=openEditor; box.parentNode.insertBefore(editBtn,box.nextSibling);
    new MutationObserver(apply).observe(grid,{childList:true});
    new MutationObserver(apply).observe(page,{attributes:true,attributeFilter:['class']});
    /* Leaving עברית forgets the chosen shelf. */
    document.addEventListener('click',function(e){ if(e.target.closest&&e.target.closest('#catBack,.ctab,.catTile:not([data-shelf])')){ sub=null; setTimeout(apply,0); } });
    setInterval(function(){ if(window.__coversReady!==false){ build(); } },1500);
    build();
  }
  init();
})();

/* Back button on the reserve page: returns to the page and scroll spot the reader came from. */
(function(){
  if(window.__reserveBackWired) return; window.__reserveBackWired=true;
  var from='books', y=0;
  function init(){
    var page=document.getElementById('page-reserve'), card=document.getElementById('reserveFormCard');
    if(!page||!card||typeof window.showPage!=='function') return setTimeout(init,300);
    var form=[].slice.call(card.childNodes), orig=window.showPage;
    var s=document.createElement('style');
    s.textContent='.resBack{display:inline-block;direction:rtl;font:inherit;font-weight:700;padding:10px 20px;margin:0 0 14px;border-radius:24px;border:2px solid #b87333;background:#fff;color:#1a1208;cursor:pointer}.sbox .resBack{margin:14px 0 0}';
    document.head.appendChild(s);
    function button(){ var b=document.createElement('button'); b.type='button'; b.className='resBack'; b.textContent='→ חזרה'; b.onclick=function(){ var to=y; window.showPage(from); window.scrollTo({top:to,behavior:'instant'}); }; return b; }
    var pw=page.querySelector('.pw')||page; pw.insertBefore(button(),pw.firstChild);
    window.showPage=function(name){
      var cur=document.querySelector('.page.active'), id=cur?cur.id.replace('page-',''):'books';
      if(name==='reserve'&&id!=='reserve'){ from=id; y=window.pageYOffset; }
      /* After a reservation is sent the form is replaced by a message; put it back for the next one. */
      if(name!=='reserve'&&card.querySelector('.sbox')){ card.textContent=''; form.forEach(function(n){ card.appendChild(n); }); }
      return orig.apply(this,arguments);
    };
    new MutationObserver(function(){ var box=card.querySelector('.sbox'); if(box&&!box.querySelector('.resBack')){ box.appendChild(button()); box.scrollIntoView({block:'center'}); } }).observe(card,{childList:true});
  }
  init();
})();
