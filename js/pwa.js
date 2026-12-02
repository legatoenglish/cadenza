/* Makes the site work offline and offers a newer version when one is ready, instead of swapping it in unannounced. */
(function () {
  if (!('serviceWorker' in navigator)) return;
  var asked = false;

  function offer(worker) {
    if (document.getElementById('update-bar')) return;
    var bar = document.createElement('div');
    bar.id = 'update-bar';
    bar.setAttribute('role', 'status');
    var text = document.createElement('span');
    text.textContent = 'A new version of Cadenza is ready.';
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn small';
    button.textContent = 'Reload';
    button.addEventListener('click', function () {
      asked = true;
      button.disabled = true;
      worker.postMessage({ type: 'SKIP_WAITING' });
    });
    bar.appendChild(text);
    bar.appendChild(button);
    document.body.appendChild(bar);
  }

  // the new worker took over: reload once, and only because the learner asked
  navigator.serviceWorker.addEventListener('controllerchange', function () { if (asked) location.reload(); });

  function register() {
    navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' }).then(function (reg) {
      function watch(worker) {
        worker.addEventListener('statechange', function () {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) offer(worker);
        });
      }
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      if (reg.installing) watch(reg.installing);
      reg.addEventListener('updatefound', function () { if (reg.installing) watch(reg.installing); });
    }).catch(function () { /* no service worker here (a private window, an old browser): the site still works online */ });
  }

  if (document.readyState === 'complete') register(); else window.addEventListener('load', register);
})();
