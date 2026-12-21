/* Library loans log: sends each borrow and return to Make.com, which adds a row to the "Library loans log" Google Sheet. Never blocks or breaks the site if it fails. */
(function(){
  var HOOK = 'https://hook.eu1.make.com/gwc56vf3gpty4gxfhmwfi0x5mb1ab5um';
  function post(o){
    try{
      var p = new URLSearchParams(o);
      fetch(HOOK, {method:'POST', mode:'no-cors', keepalive:true, headers:{'Content-Type':'application/x-www-form-urlencoded'}, body:p.toString()}).catch(function(){});
    }catch(e){}
  }
  function memberEmail(name){
    try{
      var n=String(name||'').trim().toLowerCase(); if(!n||typeof getMembers!=='function')return '';
      var list=getMembers()||[];
      for(var k=0;k<list.length;k++){var m=list[k]; if(m&&String(m.name||'').trim().toLowerCase()===n){var e=String(m.email||'').trim(); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)?e:'';}}
    }catch(e){}
    return '';
  }
  function addDays(iso, n){
    try{ var d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0,10); }catch(e){ return ''; }
  }
  var _add = window.addBorrowLogEntry;
  if (typeof _add === 'function') {
    window.addBorrowLogEntry = function(name, title, author, category, date){
      var r = _add.apply(this, arguments);
      post({action:'borrow', member:name||'', email:memberEmail(name), phone:'', title:title||'', author:author||'', date_borrowed:date||'', due_date:addDays(date, 14), returned_date:''});
      return r;
    };
  }
  var _ret = window.updateBorrowLogReturn;
  if (typeof _ret === 'function') {
    window.updateBorrowLogReturn = function(title, name, date){
      var r = _ret.apply(this, arguments);
      post({action:'return', member:name||'', email:'', phone:'', title:title||'', author:'', date_borrowed:'', due_date:'', returned_date:date||''});
      return r;
    };
  }
})();

/* Owes & credit: separate list of who owes the library money or has credit. Never touches the Cheshbon total. Stored under its own key in the database. */
(function(){
  var KEY='owes_credit', LS='bf_owes_credit';
  var list=null, loaded=false, loading=false;
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function admin(){try{return typeof isAdmin==='function'&&isAdmin();}catch(e){return false;}}
  function toast(m){try{showToast(m);}catch(e){}}
  function cached(){try{var v=JSON.parse(localStorage.getItem(LS)||'null');return Array.isArray(v)?v:null;}catch(e){return null;}}
  function parse(v){if(typeof v==='string'){try{v=JSON.parse(v);}catch(e){return null;}}return Array.isArray(v)?v:null;}
  function money(n){return '\u20AA'+(Math.round(n*100)/100).toFixed(2);}
  function ensureBox(){
    var b=document.getElementById('owesCreditBox');
    if(b)return b;
    var t=document.getElementById('cheshTotal');
    if(!t||!t.parentNode)return null;
    b=document.createElement('div');
    b.id='owesCreditBox';
    b.style.cssText='background:#fff;border:1px solid var(--warm);border-radius:var(--rs);padding:16px 20px;margin:0 0 16px';
    b.innerHTML='<h4 style="font-family:Lato,sans-serif;font-size:.95rem;color:var(--espresso);font-weight:600;margin-bottom:4px">Owes &amp; credit</h4>'
      +'<p class="smallnote" style="margin:0 0 10px">A separate list. It does not change the Total Collected above.</p>'
      +'<div id="ocTotals" style="display:flex;gap:18px;flex-wrap:wrap;margin-bottom:10px;font-size:.85rem"></div>'
      +'<div class="fr"><div><label class="fl">Type</label><select class="fi" id="oc-type"><option value="owes">Owes</option><option value="credit">Has credit</option></select></div>'
      +'<div><label class="fl">Amount (\u20AA)</label><input class="fi" type="number" id="oc-amount" placeholder="0" min="0" step="0.5"></div></div>'
      +'<label class="fl">Person</label><input class="fi" type="text" id="oc-name" placeholder="Name">'
      +'<label class="fl">Note (optional)</label><input class="fi" type="text" id="oc-note" placeholder="e.g. for the lost book">'
      +'<button class="sbtn gold" id="oc-add" style="max-width:200px;margin-top:12px">Add to list</button>'
      +'<div id="ocList" style="margin-top:14px"></div>';
    t.parentNode.insertBefore(b,t.nextSibling);
    document.getElementById('oc-add').addEventListener('click',add);
    document.getElementById('ocList').addEventListener('click',function(e){
      var btn=e.target.closest?e.target.closest('[data-oc-settle]'):null;
      if(btn)settle(btn.getAttribute('data-oc-settle'));
    });
    return b;
  }
  function draw(){
    if(!ensureBox())return;
    var a=(list||[]).filter(function(x){return !x.settled;});
    var owed=0,cred=0;
    a.forEach(function(x){if(x.type==='credit')cred+=x.amount;else owed+=x.amount;});
    document.getElementById('ocTotals').innerHTML='<span><strong style="color:var(--red)">'+money(owed)+'</strong> owed to the library</span><span><strong style="color:var(--green)">'+money(cred)+'</strong> credit held</span>';
    var el=document.getElementById('ocList');
    if(!loaded&&admin()){el.innerHTML='<p class="smallnote">Loading\u2026</p>';return;}
    if(!a.length){el.innerHTML='<p class="smallnote">Nobody on the list yet.</p>';return;}
    a.sort(function(x,y){return (x.name||'').toLowerCase()<(y.name||'').toLowerCase()?-1:1;});
    el.innerHTML=a.map(function(x){
      var c=x.type==='credit';
      return '<div class="li"><div><strong style="font-size:.84rem">'+esc(x.name)+'</strong> <span class="badge '+(c?'av':'iu')+'">'+(c?'Has credit':'Owes')+'</span>'
        +(x.note?'<br><em style="color:var(--mid);font-size:.78rem">'+esc(x.note)+'</em>':'')
        +'<br><span style="font-size:.7rem;color:var(--soft)">'+esc(x.date||'')+'</span></div>'
        +'<div style="text-align:right;flex-shrink:0"><div style="font-weight:700;color:'+(c?'var(--green)':'var(--red)')+'">'+money(x.amount)+'</div>'
        +'<button class="ib g" style="margin-top:4px" data-oc-settle="'+esc(x.id)+'">Settled</button></div></div>';
    }).join('');
  }
  function save(){
    try{localStorage.setItem(LS,JSON.stringify(list));}catch(e){}
    if(!loaded){toast('\u26A0\uFE0F Owes & credit not loaded from the database yet \u2014 not saved. Try again in a moment.');return Promise.resolve(false);}
    return sbSet(KEY,JSON.stringify(list)).then(function(ok){
      if(!ok)toast('\u26A0\uFE0F Could not save owes & credit to the database.');
      return ok;
    });
  }
  function add(){
    if(!loaded){toast('Still loading \u2014 try again in a moment.');return;}
    var type=document.getElementById('oc-type').value;
    var name=document.getElementById('oc-name').value.trim();
    var amt=parseFloat(document.getElementById('oc-amount').value);
    var note=document.getElementById('oc-note').value.trim();
    if(!name){alert('Please enter a name.');return;}
    if(!amt||amt<=0){alert('Please enter an amount.');return;}
    list.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),type:type,name:name,amount:amt,note:note,date:new Date().toISOString().split('T')[0],settled:false});
    document.getElementById('oc-name').value='';document.getElementById('oc-amount').value='';document.getElementById('oc-note').value='';
    draw();save();
  }
  function settle(id){
    (list||[]).forEach(function(x){if(x.id===id){x.settled=true;x.settledDate=new Date().toISOString().split('T')[0];}});
    draw();save();
  }
  function load(){
    ensureBox();
    if(loaded||loading){draw();return;}
    list=list||cached()||[];
    if(!admin()){draw();return;}
    loading=true;
    sbGetAll().then(function(o){
      loading=false;
      if(o&&o._authed){
        var p=parse(o[KEY]);
        if(p)list=p;
        loaded=true;
      }
      draw();
    }).catch(function(){loading=false;draw();});
  }
  window.__owesCreditLoad=load;
  var _rc=window.renderCheshbon;
  if(typeof _rc==='function'){
    window.renderCheshbon=function(){var r=_rc.apply(this,arguments);try{load();}catch(e){}return r;};
  }
  var _sat=window.showAdminTab;
  if(typeof _sat==='function'){
    window.showAdminTab=function(id){var r=_sat.apply(this,arguments);if(id==='tab-cheshbon'){try{load();}catch(e){}}return r;};
  }
  setTimeout(function(){try{load();}catch(e){}},1500);
})();

/* Auto-reserve: when a visitor submits the Reserve form, add them to the reserve list and mark the book Reserved (if on the shelf). */
(function(){
  function val(id){var e=document.getElementById(id);return e?String(e.value||'').trim():'';}
  function norm(s){return String(s||'').toLowerCase().replace(/\s+/g,' ').trim();}
  function findBook(title,author){
    var L=allBooks(),t=norm(title),a=norm(author);
    for(var i=0;i<L.length;i++){ if(norm(L[i].title)===t&&(!a||norm(L[i].author)===a)) return L[i]; }
    return null;
  }
  async function mark(name,title,author){
    var b=findBook(title,author); if(!b) return;
    var key=bookKey(b);
    var all=await sbGetAll(); var cur=all.bf_reservations;
    if(typeof cur==='string'){try{cur=JSON.parse(cur);}catch(e){cur={};}}
    cur=cur||{};
    if(cur[key]) return;
    cur[key]={date:new Date().toISOString().slice(0,10),name:name,title:b.title,author:b.author,pickup:''};
    await sbSet('bf_reservations',cur);
    if(statusOf(b)==='Available') setBookStatus(b,'Reserved');
  }
  function wire(){
    if(typeof sendRequestEmail!=='function'||window.__autoReserveWired) return;
    window.__autoReserveWired=true;
    var orig=window.sendRequestEmail;
    window.sendRequestEmail=function(){
      var n=val('rname'),e=val('remail'),t=val('rtitle'),a=val('rauthor');
      var ok=n&&t&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
      var r=orig.apply(this,arguments);
      if(ok){ try{ mark(n,t,a).catch(function(){}); }catch(x){} }
      return r;
    };
  }
  setTimeout(wire,1500);
})();


/* Edit text panel: lets the admin change site wording and switch the banner on/off. Saved in the store under site_text. */
(function(){
  if(window.__siteTextWired) return; window.__siteTextWired=true;
  var FIELDS=[
    {k:'fee_title',l:'Fee box - heading',s:'.hero-fee-title'},
    {k:'fee_body',l:'Fee box - details',s:'.hero-fee-body'},
    {k:'leilui',l:'Dedication line at the top',s:'.hero-leilui'},
    {k:'h_reserve',l:'Reserve page - main title',s:'#page-reserve h1'},
    {k:'h_reserve_a',l:'Reserve page - first box heading',s:'#page-reserve h3',i:0},
    {k:'h_reserve_b',l:'Reserve page - second box heading',s:'#page-reserve h3',i:1},
    {k:'h_coming',l:'Coming Soon page - title',s:'#page-coming h1'},
    {k:'h_sale',l:'Books for Sale page - title',s:'#page-forsale h1'},
    {k:'h_contact',l:'Contact page - title',s:'#page-contact h1'},
    {k:'h_news',l:'Newsletter page - title',s:'#page-newsletter h1'},
    {k:'h_news2',l:'Newsletter page - sub heading',s:'#page-newsletter h3'}
  ];
  var defaults={}, saved={};
  function node(f){var l=document.querySelectorAll(f.s);return l[f.i||0]||null;}
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  var note=null, noteDefault='';
  function capture(){
    FIELDS.forEach(function(f){var n=node(f);defaults[f.k]=n?n.textContent.trim():'';});
    note=document.getElementById('siteNote');
    if(note){var st=note.querySelector('strong'); noteDefault=note.textContent.replace(st?st.textContent:'','').trim();}
  }
  function apply(){
    FIELDS.forEach(function(f){var n=node(f);var v=saved[f.k]; if(n&&typeof v==='string'&&v.trim()) n.textContent=v.trim(); else if(n&&defaults[f.k]) n.textContent=defaults[f.k];});
    if(note){
      var txt=(typeof saved.banner==='string'&&saved.banner.trim())?saved.banner.trim():noteDefault;
      note.textContent=''; var s=document.createElement('strong'); s.textContent='Please note:'; note.appendChild(s); note.appendChild(document.createTextNode(' '+txt));
      note.style.setProperty('display',saved.banner_on===true?'block':'none','important');
    }
  }
  function row(id,label,val,ph){
    return '<div style="margin:10px 0"><label style="display:block;font-weight:600;margin-bottom:4px">'+esc(label)+'</label><textarea id="et_'+id+'" rows="2" style="width:100%;box-sizing:border-box;padding:8px;border:1px solid #ccc;border-radius:8px;font:inherit" placeholder="'+esc(ph)+'">'+esc(val)+'</textarea></div>';
  }
  function render(){
    var p=document.getElementById('tab-edittext'); if(!p) return;
    var h='<div class="asec"><h3>Edit text</h3><p class="smallnote" style="margin-bottom:10px">Change the wording on the site. Leave a box empty to keep the original wording. Press Save and it is live straight away.</p>';
    h+='<label style="display:flex;gap:8px;align-items:center;margin:8px 0;font-weight:600"><input type="checkbox" id="et_banner_on"'+(saved.banner_on===true?' checked':'')+'> Show the banner at the top of the site</label>';
    h+=row('banner','Banner text (after "Please note:")',saved.banner||'',noteDefault);
    FIELDS.forEach(function(f){h+=row(f.k,f.l,saved[f.k]||'',defaults[f.k]);});
    h+='<div style="display:flex;gap:10px;margin-top:14px"><button type="button" class="btn" id="et_save">Save</button><button type="button" class="btn" id="et_reset" style="opacity:.8">Reset all to original</button></div></div>';
    p.innerHTML=h;
    document.getElementById('et_save').onclick=function(){save(false);};
    document.getElementById('et_reset').onclick=function(){ if(confirm('Put all the wording back to the original?')) save(true); };
  }
  async function save(reset){
    var o={};
    if(!reset){
      o.banner_on=document.getElementById('et_banner_on').checked;
      var b=document.getElementById('et_banner').value.trim(); if(b) o.banner=b;
      FIELDS.forEach(function(f){var v=document.getElementById('et_'+f.k).value.trim(); if(v) o[f.k]=v;});
    }
    try{ await sbSet('site_text',o); saved=o; apply(); render(); if(typeof showToast==='function') showToast(reset?'Back to original':'Saved - the site is updated'); }
    catch(e){ if(typeof showToast==='function') showToast('Could not save - try again'); }
  }
  function addTab(){
    var bar=document.querySelector('.admin-tabs'); var sec=document.getElementById('adminPanelSection');
    if(!bar||!sec||document.getElementById('tab-edittext')) return;
    var b=document.createElement('button'); b.className='atab'; b.textContent='Edit text'; b.setAttribute('onclick',"showAdminTab('tab-edittext')"); bar.appendChild(b);
    var p=document.createElement('div'); p.className='atab-panel'; p.id='tab-edittext'; sec.appendChild(p);
    render();
  }
  async function init(){
    if(typeof sbGetAll!=='function'){ return setTimeout(init,800); }
    capture();
    try{ var a=await sbGetAll(); var v=a.site_text; if(typeof v==='string'){try{v=JSON.parse(v);}catch(e){v=null;}} saved=(v&&typeof v==='object')?v:{}; }catch(e){ saved={}; }
    apply(); addTab();
  }
  setTimeout(init,1200);
})();


/* Back-to-top button: appears after scrolling down. */
(function(){
  if(window.__toTopWired) return; window.__toTopWired=true;
  function init(){
    var g=document.querySelector('.hstat-n.gold'); var col=g?getComputedStyle(g).color:'rgb(184,137,43)';
    var b=document.createElement('button'); b.type='button'; b.id='toTopBtn'; b.setAttribute('aria-label','Back to top'); b.textContent='\u2191';
    b.style.cssText='position:fixed;right:16px;bottom:112px;width:46px;height:46px;border-radius:50%;border:none;background:'+col+';color:#fff;font-size:22px;line-height:1;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.3);z-index:900;display:none;align-items:center;justify-content:center;padding:0';
    b.onclick=function(){window.scrollTo({top:0,behavior:'smooth'});};
    document.body.appendChild(b);
    function chk(){ b.style.display=(window.pageYOffset>400)?'flex':'none'; }
    window.addEventListener('scroll',chk,{passive:true}); chk();
  }
  if(document.body) init(); else document.addEventListener('DOMContentLoaded',init);
})();


/* Stats: counts visits, page views and button clicks into the store (key stats). Shown in Admin > Stats. Admin visits and bots are not counted. */
(function(){
  if(window.__statsWired) return; window.__statsWired=true;
  var pend={v:0,pv:{},c:{}}, timer=null;
  function today(){ return new Date(Date.now()+2*3600*1000).toISOString().slice(0,10); }
  function skip(){
    try{
      if(window.__statsForce) return false;
      if(navigator.webdriver) return true;
      if(/bot|crawl|spider|preview|headless/i.test(navigator.userAgent)) return true;
      if(typeof isAdmin==='function'&&isAdmin()) return true;
    }catch(e){}
    return false;
  }
  function bump(kind,name){
    if(skip()) return;
    if(kind==='v') pend.v++; else pend[kind][name]=(pend[kind][name]||0)+1;
    if(!timer) timer=setTimeout(flush,6000);
  }
  async function flush(){
    timer=null; var p=pend; pend={v:0,pv:{},c:{}};
    if(!p.v&&!Object.keys(p.pv).length&&!Object.keys(p.c).length) return;
    try{
      var all=await sbGetAll(); var s=all.stats;
      if(typeof s==='string'){try{s=JSON.parse(s);}catch(e){s=null;}}
      s=(s&&typeof s==='object')?s:{}; s.days=s.days||{};
      var d=today(); var r=s.days[d]=s.days[d]||{v:0,pv:{},c:{}};
      r.v=(r.v||0)+p.v; r.pv=r.pv||{}; r.c=r.c||{};
      Object.keys(p.pv).forEach(function(k){r.pv[k]=(r.pv[k]||0)+p.pv[k];});
      Object.keys(p.c).forEach(function(k){r.c[k]=(r.c[k]||0)+p.c[k];});
      var keys=Object.keys(s.days).sort(); while(keys.length>90){ delete s.days[keys.shift()]; }
      await sbSet('stats',s);
    }catch(e){}
  }
  document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='hidden'&&timer){ clearTimeout(timer); flush(); } });
  window.__bfBump=bump; function hookPages(){
    if(typeof showPage!=='function'){ return setTimeout(hookPages,800); }
    var o=window.showPage;
    window.showPage=function(n){ try{ if(n!=='admin') bump('pv',String(n)); }catch(e){} return o.apply(this,arguments); };
    try{ var k='bf_vday', t=today(); if(localStorage.getItem(k)!==t){ localStorage.setItem(k,t); bump('v'); } }catch(e){ bump('v'); }
    bump('pv','books');
  }
  document.addEventListener('click',function(ev){
    var el=ev.target&&ev.target.closest?ev.target.closest('a,button'):null; if(!el) return;
    var t=(el.textContent||'').trim(), oc=el.getAttribute('onclick')||'', h=el.getAttribute('href')||'', n=null;
    if(/^tel:/i.test(h)) n='Phone number tapped';
    else if(/^mailto:/i.test(h)) n='Email link tapped';
    else if(/wa\.me|whatsapp/i.test(h)) n='WhatsApp link tapped';
    else if(/openReserve/.test(oc)) n='Reserve button on a book';
    else if(/Submit Reservation/.test(t)) n='Reserve form: submit pressed';
    else if(/Submit Request/.test(t)) n='New book request: submit pressed';
    else if(/Sign Me Up/.test(t)) n='Newsletter: sign-up pressed';
    if(n) bump('c',n);
  },true);
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
  function sum(days,f){var t=0;days.forEach(function(d){t+=f(d)||0;});return t;}
  function top(days,field){var m={};days.forEach(function(d){var o=d[field]||{};Object.keys(o).forEach(function(k){m[k]=(m[k]||0)+o[k];});});return Object.keys(m).sort(function(a,b){return m[b]-m[a];}).map(function(k){return [k,m[k]];});}
  function tbl(rows,head){ if(!rows.length) return '<p class="smallnote">Nothing yet.</p>'; return '<table style="width:100%;border-collapse:collapse;font-size:14px">'+(head?'<tr>'+head.map(function(h){return '<th style="text-align:left;padding:4px 6px;border-bottom:1px solid #ddd">'+h+'</th>';}).join('')+'</tr>':'')+rows.map(function(r){return '<tr>'+r.map(function(c){return '<td style="padding:4px 6px;border-bottom:1px solid #eee">'+esc(c)+'</td>';}).join('')+'</tr>';}).join('')+'</table>'; }
  async function render(){
    var p=document.getElementById('tab-stats'); if(!p) return;
    p.innerHTML='<div class="asec"><h3>Stats</h3><p class="smallnote">Loading...</p></div>';
    var s={}; try{ var a=await sbGetAll(); s=a.stats; if(typeof s==='string') s=JSON.parse(s); }catch(e){}
    var days=(s&&s.days)?s.days:{}; var keys=Object.keys(days).sort().reverse();
    var all=keys.map(function(k){return days[k];}), w=all.slice(0,7), m=all.slice(0,30);
    var h='<div class="asec"><h3>Stats</h3><p class="smallnote" style="margin-bottom:10px">Counted on your own site. A visit is one person opening the site once a day. Your own admin visits and bots are not counted. Numbers can run slightly high or low.</p>';
    h+=tbl([['Last 7 days',sum(w,function(d){return d.v;}),sum(w,function(d){return sum(Object.values(d.pv||{}),function(x){return x;});})],['Last 30 days',sum(m,function(d){return d.v;}),sum(m,function(d){return sum(Object.values(d.pv||{}),function(x){return x;});})],['Everything saved',sum(all,function(d){return d.v;}),sum(all,function(d){return sum(Object.values(d.pv||{}),function(x){return x;});})]],['','Visits','Pages opened']);
    h+='<h4 style="margin:16px 0 6px">Last 14 days</h4>'+tbl(keys.slice(0,14).map(function(k){var d=days[k];return [k,d.v||0,sum(Object.values(d.pv||{}),function(x){return x;})];}),['Date','Visits','Pages opened']);
    h+='<h4 style="margin:16px 0 6px">Pages people open (last 30 days)</h4>'+tbl(top(m,'pv'),['Page','Times']);
    h+='<h4 style="margin:16px 0 6px">Button clicks (last 30 days)</h4>'+tbl(top(m,'c'),['What','Times']);
    h+='<div style="margin-top:12px"><button type="button" class="btn" id="st_refresh">Refresh</button></div></div>';
    p.innerHTML=h; document.getElementById('st_refresh').onclick=render;
  }
  function addTab(){
    var bar=document.querySelector('.admin-tabs'), sec=document.getElementById('adminPanelSection');
    if(!bar||!sec) return setTimeout(addTab,1000);
    if(document.getElementById('tab-stats')) return;
    var b=document.createElement('button'); b.className='atab'; b.textContent='Stats'; b.setAttribute('onclick',"showAdminTab('tab-stats')"); b.addEventListener('click',render); bar.appendChild(b);
    var p=document.createElement('div'); p.className='atab-panel'; p.id='tab-stats'; sec.appendChild(p);
  }
  setTimeout(hookPages,1500); setTimeout(addTab,1500);
})();


/* Credit footer: site created by Personal Virtual Support, with a button to the business website. */
(function(){
  if(window.__creditWired) return; window.__creditWired=true;
  function init(){
    if(document.getElementById('pvsCredit')) return;
    var g=document.querySelector('.hstat-n.gold'); var col=g?getComputedStyle(g).color:'rgb(184,137,43)';
    var d=document.createElement('div'); d.id='pvsCredit';
    d.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:950;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px 14px;padding:8px 12px;background:#2a1810;color:#f3e6cf;font-family:inherit;border-top:3px solid '+col+';box-shadow:0 -3px 12px rgba(0,0,0,.25)';
    var t=document.createElement('div'); t.textContent='This website was created by Personal Virtual Support'; var q=document.createElement('div'); q.textContent='Need a website or a virtual assistant?'; q.style.cssText='font-weight:400;font-size:13px;opacity:.9;margin-top:2px'; t.appendChild(q); t.style.cssText='font-size:14px;font-weight:700;line-height:1.3;text-align:center';
    var a=document.createElement('a'); a.href='https://personalvirtualsupport.com'; a.target='_blank'; a.rel='noopener'; a.textContent='Visit Personal Virtual Support';
    a.style.cssText='display:inline-block;padding:7px 18px;border-radius:999px;background:'+col+';color:#2a1810;text-decoration:none;font-weight:800;font-size:14px';
    var lg=document.createElement('a'); lg.href='https://personalvirtualsupport.com'; lg.target='_blank'; lg.rel='noopener'; var im=document.createElement('img'); im.src='https://personalvirtualsupport.com/personal_virtual_support_logo_light.svg'; im.alt='Personal Virtual Support'; im.style.cssText='height:40px;width:auto;display:block'; lg.appendChild(im); d.appendChild(lg); d.appendChild(t); d.appendChild(a); document.body.appendChild(d); document.body.style.paddingBottom='100px';
  }
  if(document.body) init(); else document.addEventListener('DOMContentLoaded',init);
})();


/* Category boxes: the Books page opens on clickable shelf boxes (Just Arrived, Fiction, ...) instead of the full book list. */
(function(){
  if(window.__catBoxesWired) return; window.__catBoxesWired=true;
  var ICONS={'Just Arrived':'✨','Fiction':'📖','Biographies':'👤','Non-Fiction':'💡','Holocaust':'🕯️','True Short Stories':'📜','Children & Teens':'🧸','עברית':'📚'};
  var SHOW={'עברית':'עברית · Hebrew'};
  var home=true, page=null, land=null, back=null;
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function tabs(){ return [].slice.call(document.querySelectorAll('#ct .ctab')); }
  function parse(b){ var t=b.textContent.trim(); var m=t.match(/^(.*?)\s*(\d+)$/); return m?{label:m[1].trim(),count:m[2]}:{label:t,count:''}; }
  function css(){
    if(document.getElementById('catBoxCss')) return;
    var s=document.createElement('style'); s.id='catBoxCss';
    s.textContent='#page-books.cat-home #ct,#page-books.cat-home .results-bar,#page-books.cat-home #grid{display:none!important}'
    +'#catLanding{display:none;max-width:1240px;margin:0 auto;padding:0 28px;box-sizing:border-box}#page-books.cat-home #catLanding{display:block}'
    +'#catBack{display:none;margin:10px 0 4px}#page-books:not(.cat-home) #catBack{display:block}'
    +'#catBack button{cursor:pointer;border:none;background:#2a1810;color:#f3e6cf;border-radius:999px;padding:9px 18px;font:inherit;font-weight:700}'
    +'#catGrid{display:flex;flex-wrap:wrap;justify-content:center;gap:14px;margin:18px 0 30px}#catGrid .catTile{flex:1 1 140px;max-width:170px}'
    +'.catTile{cursor:pointer;border:none;border-radius:16px;padding:24px 12px;background:#2a1810;color:#f3e6cf;font-family:inherit;text-align:center;box-shadow:0 3px 10px rgba(0,0,0,.18);transition:transform .15s}'
    +'.catTile:hover{transform:translateY(-3px)}'
    +'.catTile .catI{font-size:36px;display:block;margin-bottom:8px}'
    +'.catTile .catN{font-size:18px;font-weight:700;display:block}'
    +'.catTile .catC{font-size:13px;opacity:.85;display:block;margin-top:4px}'
    +'.catTile.gold{background:#e9b24d;color:#2a1810}';
    document.head.appendChild(s);
  }
  function build(){
    var ts=tabs(); if(!ts.length||!land) return false;
    var items=ts.map(parse), allc='';
    var list=[]; items.forEach(function(p){ if(/^All$/i.test(p.label)) allc=p.count; else list.push(p); });
    list.sort(function(a,b){ return (b.label==='Just Arrived')-(a.label==='Just Arrived'); });
    var h='<h2 style="margin:18px 0 4px;font-size:24px">Browse the library</h2><p style="margin:0 0 6px;opacity:.8">Pick a shelf to start looking, or search above.</p><div id="catGrid">';
    list.forEach(function(p){ h+='<button type="button" class="catTile'+(p.label==='Just Arrived'?' gold':'')+'" data-cat="'+esc(p.label)+'"><span class="catI">'+(ICONS[p.label]||'📚')+'</span><span class="catN">'+esc(SHOW[p.label]||p.label)+'</span><span class="catC">'+p.count+' books</span></button>'; });
    h+='<button type="button" class="catTile" data-cat="__all"><span class="catI">🗂️</span><span class="catN">All books</span><span class="catC">'+allc+' books</span></button></div>';
    land.innerHTML=h; return true;
  }
  function go(cat){
    home=false; page.classList.remove('cat-home');
    var target=null; tabs().forEach(function(b){ var p=parse(b); if((cat==='__all'&&/^All$/i.test(p.label))||p.label===cat) target=b; });
    if(target) target.click();
    try{ if(window.__bfBump) window.__bfBump('c','Shelf opened: '+(cat==='__all'?'All books':cat)); }catch(e){}
  }
  function goHome(){
    home=true; page.classList.add('cat-home');
    var sb=document.getElementById('sb'); if(sb&&sb.value){ sb.value=''; sb.dispatchEvent(new Event('input',{bubbles:true})); }
    build(); window.scrollTo({top:0});
  }
  function init(){
    page=document.getElementById('page-books'); var tb=page&&page.querySelector('.toolbar'), ct=document.getElementById('ct');
    if(!page||!tb||!ct) return setTimeout(init,300);
    css(); page.classList.add('cat-home');
    land=document.createElement('div'); land.id='catLanding'; tb.parentNode.insertBefore(land,tb.nextSibling);
    back=document.createElement('div'); back.id='catBack'; back.innerHTML='<button type="button">← All categories</button>'; page.insertBefore(back,ct);
    back.querySelector('button').onclick=goHome;
    land.addEventListener('click',function(e){ var t=e.target.closest?e.target.closest('.catTile'):null; if(t) go(t.getAttribute('data-cat')); });
    var sb=document.getElementById('sb'); if(sb) sb.addEventListener('input',function(){ if(home&&sb.value.trim()) go('__all'); });
    document.addEventListener('click',function(e){ var el=e.target.closest?e.target.closest('[onclick]'):null; if(el&&/showPage\('books'\)/.test(el.getAttribute('onclick')||'')&&!home&&page.classList.contains('active')) goHome(); });
    (function wait(){ if(!build()) setTimeout(wait,400); })();
  }
  init();
})();


/* Category box slideshow: each shelf box fades through a few real covers from that shelf. */
(function(){
  if(window.__catPicsWired) return; window.__catPicsWired=true;
  var map=null, busy=false, timers=[], dirty=false;
  function tabs(){ return [].slice.call(document.querySelectorAll('#ct .ctab')); }
  function lab(b){ return b.textContent.trim().replace(/\s*\d+$/,'').trim(); }
  function css(){
    if(document.getElementById('catPicCss')) return;
    var s=document.createElement('style'); s.id='catPicCss';
    s.textContent='.catTile.hasPics{position:relative;overflow:hidden;padding:0;min-height:230px;display:flex;flex-direction:column;justify-content:flex-end;background:#2a1810}'
    +'.catTile .catPics{position:absolute;left:0;top:0;right:0;bottom:0}'
    +'.catTile .catPics img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 1s ease}'
    +'.catTile .catPics img.on{opacity:1}'
    +'.catTile.hasPics:after{content:"";position:absolute;left:0;right:0;bottom:0;height:62%;background:linear-gradient(to top,rgba(20,10,5,.92),rgba(20,10,5,0));pointer-events:none}'
    +'.catTile.hasPics .catI{display:none}'
    +'.catTile.hasPics .catN,.catTile.hasPics .catC{position:relative;z-index:2;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,.8);background:none!important;padding:0!important;border:none!important}'
    +'.catTile.hasPics .catN{padding:0 8px!important}'
    +'.catTile.hasPics .catC{padding:0 8px 14px!important}'
    +'.catTile.gold.hasPics .catN,.catTile.gold.hasPics .catC{color:#fff}';
    document.head.appendChild(s);
  }
  function harvest(cb){
    if(map) return cb();
    if(busy) return; busy=true;
    var ts=tabs(), all=null, active=document.querySelector('#ct .active');
    ts.forEach(function(b){ if(lab(b)==='All') all=b; });
    var need=all&&all!==active; if(need) all.click();
    setTimeout(function(){
      var m={}; [].slice.call(document.querySelectorAll('#grid .cw[data-key]')).forEach(function(w){
        var im=w.querySelector('img'); var u=im&&(im.getAttribute('src')||''); if(u&&u.indexOf('data:')!==0) m[w.getAttribute('data-key')]=u;
      });
      if(need&&active) active.click();
      map=m; busy=false; cb();
    },900);
  }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;} return a; }
  function decorate(){
    if(!map) return; css();
    timers.forEach(clearInterval); timers=[];
    var books=allBooks();
    [].slice.call(document.querySelectorAll('#catGrid .catTile')).forEach(function(t,ti){
      if(t.classList.contains('hasPics')) return;
      var cat=t.getAttribute('data-cat'), urls=[], seen={}; var onlyKey=(cat==='Holocaust')?'Angel of Orphans':null;
      var pool=shuffle(books.filter(function(b){ return cat==='__all'||b.category===cat; }));
      if(onlyKey) pool=pool.filter(function(x){return x.title.indexOf(onlyKey)===0;}); for(var i=0;i<pool.length&&urls.length<4;i++){ var u=map[pool[i].title+'|||'+pool[i].author]; if(u&&!seen[u]){seen[u]=1;urls.push(u);} }
      if(!urls.length) return;
      var box=document.createElement('div'); box.className='catPics';
      urls.forEach(function(u,k){ var im=document.createElement('img'); im.alt=''; im.loading='lazy'; im.src=u; if(k===0) im.className='on'; box.appendChild(im); });
      t.insertBefore(box,t.firstChild); t.classList.add('hasPics');
      if(urls.length>1){
        var idx=0, imgs=[].slice.call(box.querySelectorAll('img'));
        setTimeout(function(){
          timers.push(setInterval(function(){
            if(document.hidden) return;
            imgs[idx].classList.remove('on'); idx=(idx+1)%imgs.length; imgs[idx].classList.add('on');
          },3500));
        }, ti*450);
      }
    });
  }
  function start(){
    var land=document.getElementById('catLanding');
    if(!land||!document.getElementById('catGrid')) return setTimeout(start,400);
    document.addEventListener('click',function(e){ var el=e.target&&e.target.closest?e.target.closest('button,label,[onclick]'):null; if(!el) return; var t=(el.className||'')+' '+(el.textContent||''); if(/coverDel|coverUp|Remove cover|Remove photo|Replace cover|Cover/i.test(t)) dirty=true; },true); document.addEventListener('paste',function(){ dirty=true; },true); new MutationObserver(function(){ if(dirty){ map=null; dirty=false; } window.__catHarvests=(window.__catHarvests||0)+(map?0:1); harvest(decorate); decorate(); }).observe(land,{childList:true});
    setTimeout(function(){ harvest(decorate); },800);
    /* When the live catalogue arrives (it knows about removed books the page's built-in copy does not), rebuild the shelf slideshows so they only show books we still have. */
    var lastSig=null;
    function sig(){ try{ return getDeleted().length+':'+getCust().length; }catch(e){ return ''; } }
    setInterval(function(){
      var s=sig(); if(lastSig===null){ lastSig=s; return; }
      if(s!==lastSig){ lastSig=s;
        [].slice.call(document.querySelectorAll('#catGrid .catTile')).forEach(function(t){ var p=t.querySelector('.catPics'); if(p) p.remove(); t.classList.remove('hasPics'); });
        map=null; harvest(decorate);
      }
    },1000);
  }
  start();
})();


/* Reserve wording: available books are held 24 hours; books on loan get a "we will let you know" message. */
(function(){
  if(window.__resWordingWired) return; window.__resWordingWired=true;
  var GEN="Fill in your details. If the book is on the shelf we will hold it for you for 24 hours. If it is out on loan, we will let you know as soon as it is available.";
  var HELD="This book is on the shelf right now, so we are holding it for you for 24 hours. Please collect it within 24 hours, after that it goes back on the shelf for others.";
  var LATER="This book is out on loan right now. We will let you know as soon as it is available, and you will then have 24 hours to collect it.";
  function findBook(){
    var t=(document.getElementById('rtitle')||{}).value||'', a=(document.getElementById('rauthor')||{}).value||'';
    t=t.trim(); a=a.trim(); if(!t) return null;
    var list=allBooks(), hit=null;
    for(var i=0;i<list.length;i++){ if(list[i].title===t && (!a || list[i].author===a)){ hit=list[i]; break; } }
    return hit;
  }
  function avail(b){ try{ return b && statusOf(b)==='Available'; }catch(e){ return false; } }
  function sub(){
    var fc=document.getElementById('reserveFormCard'); if(!fc) return null;
    var els=fc.querySelectorAll('p,div,span,small'); 
    for(var i=0;i<els.length;i++){ var e=els[i]; if(e.children.length===0 && /Fill in your details/i.test(e.textContent)) return e; }
    return null;
  }
  function setSub(){
    var s=sub(); if(!s) return;
    var b=findBook(); s.textContent = !b ? GEN : (avail(b) ? 'This book is on the shelf. Fill in your details and we will hold it for you for 24 hours.' : 'This book is out on loan. Fill in your details and we will let you know as soon as it is available.');
  }
  function fixConfirm(wasAvail){
    var tries=0; (function poll(){
      var pg=document.getElementById('page-reserve'); var hit=null; if(pg){ var tw=document.createTreeWalker(pg,NodeFilter.SHOW_TEXT,null); var nd; while((nd=tw.nextNode())){ if(/When this book becomes available/i.test(nd.nodeValue)){ hit=nd; break; } } }
      if(hit){ hit.nodeValue = wasAvail ? HELD : LATER; while(hit.nextSibling){ hit.parentNode.removeChild(hit.nextSibling); } return; }
      if(++tries<30) setTimeout(poll,200);
    })();
  }
  function wrapOpen(){
    if(typeof window.openReserve!=='function'||window.openReserve.__w) return;
    var o=window.openReserve; window.openReserve=function(){ var r=o.apply(this,arguments); setTimeout(setSub,150); return r; }; window.openReserve.__w=1;
  }
  function wrapSend(){
    if(typeof window.sendRequestEmail!=='function'||window.sendRequestEmail.__w2) return;
    var o=window.sendRequestEmail; window.sendRequestEmail=function(){
      var b=findBook(), was=avail(b); var r=o.apply(this,arguments); fixConfirm(was); if(was&&b){ setTimeout(function(){ try{ if(statusOf(b)==='Available') setBookStatus(b,'Reserved'); }catch(e){} },3000); } return r;
    }; window.sendRequestEmail.__w2=1;
  }
  wrapOpen(); wrapSend();
  var n=0; var iv=setInterval(function(){ wrapOpen(); wrapSend(); if(++n>20) clearInterval(iv); },500);
  document.addEventListener('input',function(e){ if(e.target&&(e.target.id==='rtitle'||e.target.id==='rauthor')) setSub(); });
  document.addEventListener('click',function(e){ var el=e.target.closest?e.target.closest('[onclick*="showPage"]'):null; if(el&&/reserve/.test(el.getAttribute('onclick')||'')) setTimeout(setSub,200); });
  setTimeout(setSub,1200);
})();
/* Phone fixes (20 Dec 2026): menu wraps so every button shows, slimmer "created by" bar, back-to-top sits above the bar. Phone widths only. */
(function(){ try{ var s=document.createElement("style"); s.textContent="@media (max-width:600px){.nav-inner{flex-wrap:wrap !important;overflow-x:visible !important;justify-content:center !important}.nav-btn{flex:0 0 auto !important;padding:7px 5px !important;font-size:12px !important;gap:3px !important}#pvsCredit{padding:5px 10px !important;gap:4px 10px !important}#pvsCredit>div{order:0 !important;flex:1 1 100% !important;font-size:11.5px !important}#pvsCredit>div>div{display:none !important}#pvsCredit>a:first-child{order:1 !important}#pvsCredit>a:first-child img{height:26px !important}#pvsCredit>a:last-child{order:2 !important;padding:5px 14px !important;font-size:12.5px !important}#toTopBtn{bottom:84px !important}}"; document.head.appendChild(s); }catch(e){} })();
