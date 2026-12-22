/* Catalogue copy for the public Google Sheet.
   When the admin is signed in, this keeps one database entry named "catalogue"
   up to date with every book: title, author, category and status.
   It only reads the existing catalogue and writes that one entry. It changes nothing else,
   and does nothing for visitors who are not signed in as admin. */
(function () {
  var timer = null;
  var lastSent = '';

  function buildRows() {
    return allBooks().map(function (b) {
return { values: [b.title || '', b.author || '', b.category || '', statusOf(b)] };
    });
  }

  function publish() {
    try {
      if (typeof isAdmin !== 'function' || !isAdmin()) return;
      if (typeof allBooks !== 'function' || typeof statusOf !== 'function' || typeof sbSet !== 'function') return;
      var rows = buildRows();
      if (!rows.length) return;
      var json = JSON.stringify(rows);
      if (json === lastSent) return;
      sbSet('catalogue', rows).then(function (ok) { if (ok) lastSent = json; });
    } catch (e) {
      console.log('[catalogue] not published', e);
    }
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(publish, 4000);
  }

  try {
    if (typeof _saveSheetState === 'function') {
      var original = _saveSheetState;
      window._saveSheetState = function (key) {
        var result = original.apply(this, arguments);
        if (key === 'statuses' || key === 'customBooks' || key === 'deletedKeys') schedule();
        return result;
      };
    }
    // Also refresh the copy once each time the admin opens the site.
    setTimeout(publish, 12000);
  } catch (e) {
    console.log('[catalogue] setup failed', e);
  }
})();

// Load the short book descriptions shown under each book.
(function(){var s=document.createElement('script');s.src='descriptions.js?v=1';document.body.appendChild(s);})();
