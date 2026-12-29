/* "Request a book" buttons (English and Hebrew) on the Books page. Opens the existing Request a New Book form. */
(function(){
  var IDS = ['name','email','phone','title','author','notes'];
  var HE = {h:'בקשה לספר חדש', d:'לא מצאתם את הספר שחיפשתם? ספרו לנו.',
    name:['שם *','השם שלך'], email:['אימייל *','you@example.com'], phone:['טלפון (לא חובה)','מספר טלפון'],
    title:['שם הספר *','שם הספר'], author:['מחבר/ת (אם ידוע)','שם המחבר/ת'], notes:['הערות',''], send:'שליחת הבקשה'};
  var saved = null;
  function parts(){
    var first = document.getElementById('req2name'); if(!first) return null;
    var card = first.closest('.fc'); if(!card) return null;
    var p = {card:card, h:card.querySelector('h3'), d:card.querySelector('.fd'), send:card.querySelector('[onclick^="sendNewBookRequest"]')};
    IDS.forEach(function(k){
      var input = document.getElementById('req2'+k); if(!input) return;
      var label = input.previousElementSibling;
      p[k] = {input:input, label:label && label.tagName==='LABEL' ? label : null};
    });
    return p;
  }
  function setLanguage(he){
    var p = parts(); if(!p) return;
    if(!saved){
      saved = {h:p.h.textContent, d:p.d.textContent, send:p.send ? p.send.textContent : ''};
      IDS.forEach(function(k){ if(p[k]) saved[k] = [p[k].label ? p[k].label.textContent : '', p[k].input.placeholder]; });
    }
    var t = he ? HE : saved;
    p.card.dir = he ? 'rtl' : 'ltr';
    p.h.textContent = t.h; p.d.textContent = t.d; if(p.send) p.send.textContent = t.send;
    IDS.forEach(function(k){
      if(!p[k] || !t[k]) return;
      if(p[k].label) p[k].label.textContent = t[k][0];
      p[k].input.placeholder = t[k][1];
    });
  }
  function open(he){
    showPage('reserve');
    setLanguage(he);
    var p = parts(); if(p) p.card.scrollIntoView({behavior:'smooth', block:'start'});
  }
  function button(text, he){
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = text; b.lang = he ? 'he' : 'en'; b.dir = he ? 'rtl' : 'ltr';
    b.style.cssText = 'background:#f0c060;color:#1c1c1c;border:0;border-radius:6px;padding:12px 24px;font:600 16px Lato,system-ui,sans-serif;cursor:pointer;min-width:190px';
    b.onclick = function(){ open(he); };
    return b;
  }
  function add(){
    var page = document.getElementById('page-books');
    if(!page || document.getElementById('reqBookBar')) return;
    var bar = document.createElement('div');
    bar.id = 'reqBookBar';
    bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px;justify-content:center;padding:18px 12px';
    bar.appendChild(button('Request a book', false));
    bar.appendChild(button('לבקשת ספר', true));
    page.insertBefore(bar, page.firstChild);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();
