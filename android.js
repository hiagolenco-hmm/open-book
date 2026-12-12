/* Ponte com o app Android (só ativa dentro do APK) */
(function () {
  if (window.api || !window.Android) return;
  var A = window.Android;
  document.documentElement.classList.add('android');
  function b64(bytes) {
    var u = new Uint8Array(bytes), s = '', i, n = 0x8000;
    for (i = 0; i < u.length; i += n) s += String.fromCharCode.apply(null, u.subarray(i, i + n));
    return btoa(s);
  }
  function parse(r) { try { return JSON.parse(r); } catch (e) { return { error: String(r) }; } }
  window.api = {
    revealLabel: 'Abrir',
    load: function () {
      return Promise.resolve().then(function () {
        var t = A.load();
        if (!t) return null;
        try { return JSON.parse(t); } catch (e) { return null; }
      });
    },
    save: function (data, images) { if(images) window.api._images=images; A.save(JSON.stringify(Object.assign({},data,{images:window.api._images||{}}))); return Promise.resolve(true); },
    saveFile: function (o) {
      return Promise.resolve().then(function () {
        var n = o.name, mime = 'application/octet-stream';
        if (/\.json$/i.test(n)) mime = 'application/json';
        else if (/\.docx$/i.test(n)) mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        else if (/\.html?$/i.test(n)) mime = 'text/html';
        else if (/\.md$/i.test(n)) mime = 'text/markdown';
        else if (/\.txt$/i.test(n)) mime = 'text/plain';
        var r = parse(A.saveFile(n, mime, b64(o.bytes)));
        if (r.error) throw new Error(r.error === 'perm' ? 'permissão negada — tente de novo e permita o acesso ao armazenamento' : r.error);
        return { ok: true, name: r.name, path: r.uri, mime: mime };
      });
    },
    exportPdf: function (o) {
      return Promise.resolve().then(function () {
        A.printHtml(o.name, o.html);
        return { ok: true, silent: true };
      });
    },
    reveal: function (uri) { A.openFile(uri || '', ''); return Promise.resolve(true); }
  };
})();
