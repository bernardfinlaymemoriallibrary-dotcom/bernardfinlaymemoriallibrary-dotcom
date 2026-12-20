/* Library loans log: sends each borrow and return to Make.com, which adds a row to the "Library loans log" Google Sheet. Never blocks or breaks the site if it fails. */
(function(){
  var HOOK = 'https://hook.eu1.make.com/gwc56vf3gpty4gxfhmwfi0x5mb1ab5um';
  function post(o){
    try{
      var p = new URLSearchParams(o);
      fetch(HOOK, {method:'POST', mode:'no-cors', keepalive:true, headers:{'Content-Type':'application/x-www-form-urlencoded'}, body:p.toString()}).catch(function(){});
    }catch(e){}
  }
  function addDays(iso, n){
    try{ var d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0,10); }catch(e){ return ''; }
  }
  var _add = window.addBorrowLogEntry;
  if (typeof _add === 'function') {
    window.addBorrowLogEntry = function(name, title, author, category, date){
      var r = _add.apply(this, arguments);
      post({action:'borrow', member:name||'', email:'', phone:'', title:title||'', author:author||'', date_borrowed:date||'', due_date:addDays(date, 14), returned_date:''});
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
