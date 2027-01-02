/* Hebrew shelves: inside עברית, four picture cards (comics, children, teen, adults) with fading covers. */
(function(){
  if(window.__hebShelvesWired) return; window.__hebShelvesWired=true;
  var HEB='עברית';
  var SHELVES=[['comics','קומיקס','😄'],['kids','ספרי ילדים','🧸'],['teen','ספרי נוער','📘'],['adult','ספרי מבוגרים','📚']];
  var sub=null, box=null, timers=[], moved={};
  /* Shelves picked by the admin are saved in the database and beat the automatic sorting. */
  function loadMoved(){ sbGetAll().then(function(o){ if(o&&o.hebShelves){ moved=Object.assign({},o.hebShelves,moved); build(); apply(); } }); }
  function saveMoved(k,v){
    return sbGetAll().then(function(o){ if(!o) return false; var m=Object.assign({},o.hebShelves||{}); m[k]=v; return sbSet('hebShelves',m); });
  }
  function picker(c,k,shelf){
    var l=c.querySelector('.hebPick');
    if(!isAdmin()||!shelf){ if(l) l.remove(); return; }
    if(!l){
      l=document.createElement('label'); l.className='hebPick'; l.textContent='מדף: ';
      var s=document.createElement('select');
      SHELVES.forEach(function(x){ var o=document.createElement('option'); o.value=x[0]; o.textContent=x[1]; s.appendChild(o); });
      s.onchange=function(){
        var v=s.value, had=moved[k]; moved[k]=v; apply(); build();
        saveMoved(k,v).then(function(ok){
          if(ok) return showToast('הועבר ✓');
          if(had) moved[k]=had; else delete moved[k]; apply(); build(); showToast('⚠️ Not saved. Check you are signed in and try again.');
        });
      };
      l.appendChild(s); c.appendChild(l);
    }
    l.querySelector('select').value=shelf;
  }
  /* Sorted by title and author. Anything not matched goes to teen. */
  function has(s,list){ for(var i=0;i<list.length;i++){ if(s.indexOf(list[i])!==-1) return true; } return false; }
  function shelfOf(b){
    var m=moved[bookKey(b)]; if(m) return m;
    var t=b.title||'', a=(b.author||'').trim();
    if(has(t,['קומיקס','שיראז','ילדי רב החובל','מסעות שלומיאלי'])||has(a,['ספרא','קומיקס'])) return 'comics';
    if(has(t,['אנשים מקצה המחנה','מקום לשתים','ליקר שוקולד','פריחת חבצלת','חלון הזדמנויות'])||has(a,['לייבנשטיין','קינן','שמע'])||(a==='לאה פריד'&&!has(t,['נאן']))) return 'adult';
    if(has(a,['פוקס','דן מלך','גנז','גנץ','גוטמן','בקרמן','שאץ','אורן','ברוידא','גוֹלד','שפיגל','שוורצמן','מירי','לוזוניק','לוונשטיין','ריינר','סוכת'])
      ||has(t,['סבתא שמחה','אליהו הנביא','אלישמע ואפרים','שלום לך שבת','משלי שועלים','קל לצייר','ראשית המידע','נתי ומתי','שלומי ושלזי'])) return 'kids';
    return 'teen';
  }
  function books(){ return allBooks().filter(function(b){ return b.category===HEB; }); }
  function onHeb(){ var p=document.getElementById('page-books'), s=document.getElementById('sb'); return CAT===HEB && p && !p.classList.contains('cat-home') && !(s&&s.value.trim()); }
  function css(){
    var s=document.createElement('style');
    s.textContent='#hebShelves{direction:rtl;display:flex;flex-wrap:wrap;justify-content:center;gap:14px;margin:16px auto 22px;padding:0 16px;max-width:1240px}'
    +'#hebShelves .catTile{flex:1 1 140px;max-width:170px;min-height:230px}'
    +'#hebShelves .catTile.sel{outline:4px solid #b87333;outline-offset:2px}'
    +'#page-books.heb-pick #grid,#page-books.heb-pick .results-bar{display:none!important}'
    +'.hebPick{display:block;direction:rtl;text-align:center;padding:6px 10px 12px;font-weight:700}.hebPick select{font:inherit;padding:5px 8px;border-radius:8px;border:2px solid #b87333}';
    document.head.appendChild(s);
  }
  function apply(){
    var page=document.getElementById('page-books'), grid=document.getElementById('grid'); if(!page||!grid||!box) return;
    var on=onHeb();
    box.style.display=on?'flex':'none';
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
    var sig=all.map(function(b){ return shelfOf(b)+covers(b); }).join('|');
    if(sig===lastSig) return; lastSig=sig;
    timers.forEach(clearInterval); timers=[]; box.innerHTML='';
    SHELVES.forEach(function(sh,n){
      var mine=all.filter(function(b){ return shelfOf(b)===sh[0]; });
      var t=document.createElement('button'); t.type='button'; t.className='catTile'; t.setAttribute('data-shelf',sh[0]);
      t.innerHTML='<span class="catI">'+sh[2]+'</span><span class="catN">'+sh[1]+'</span><span class="catC">'+mine.length+' ספרים</span>';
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
    css(); loadMoved();
    box=document.createElement('div'); box.id='hebShelves'; box.style.display='none'; ct.parentNode.insertBefore(box,ct.nextSibling);
    new MutationObserver(apply).observe(grid,{childList:true});
    new MutationObserver(apply).observe(page,{attributes:true,attributeFilter:['class']});
    /* Leaving עברית forgets the chosen shelf. */
    document.addEventListener('click',function(e){ if(e.target.closest&&e.target.closest('#catBack,.ctab,.catTile:not([data-shelf])')){ sub=null; setTimeout(apply,0); } });
    setInterval(function(){ if(window.__coversReady!==false){ build(); } },1500);
    build();
  }
  init();
})();
