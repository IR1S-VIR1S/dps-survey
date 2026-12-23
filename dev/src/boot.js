// Start-up guard for the survey page and the PI app. If the page is still on its first "Loading..." after 10 seconds,
// or a script fails while starting, it shows what happened and a button that clears this site's saved copy of the
// app and reloads it. Answers kept on the phone (local storage) are not touched.
'use strict';
(function () {
  var shown = false;
  function stuck() {
    var b = document.querySelector('.boot'), m = document.getElementById('app');
    return !!(b || (m && m.children.length === 1 && /^Loading\.\.\.$/.test((m.textContent || '').trim())));
  }
  function show(why) {
    if (shown) return; shown = true;
    var box = document.createElement('div'); box.className = 'bootfail'; box.id = 'bootfail';
    var h = document.createElement('h2'); h.textContent = 'The app did not start';
    var p = document.createElement('p'); p.textContent = why;
    var btn = document.createElement('button'); btn.type = 'button'; btn.id = 'bootreload'; btn.textContent = 'Reload the app';
    btn.addEventListener('click', function () {
      btn.disabled = true; btn.textContent = 'Reloading...';
      var jobs = [];
      try { if (navigator.serviceWorker) jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); })); } catch (e) { /* ignore */ }
      try { if (window.caches) jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('sts-') === 0; }).map(function (k) { return caches.delete(k); })); })); } catch (e) { /* ignore */ }
      Promise.all(jobs).catch(function () {}).then(function () { location.reload(); });
    });
    box.appendChild(h); box.appendChild(p); box.appendChild(btn);
    document.body.appendChild(box);
  }
  window.addEventListener('error', function (e) {
    if (stuck()) show('A part of the app failed to load (' + String((e && e.message) || 'script error').slice(0, 120) + '). Check the signal, then tap Reload.');
  });
  setTimeout(function () { if (stuck()) show('It has been loading for a long time. This usually means a weak signal or an old saved copy of the app. Tap Reload.'); }, 10000);
}());
