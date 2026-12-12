/* Links, sites embutidos, caixa de texto simples, Ctrl+K */
const escA = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
function askText(title, value, cb, opts) {
  opts = opts || {};
  document.querySelectorAll('.askbox').forEach((x) => x.remove());
  const d = document.createElement('div'); d.className = 'askbox';
  d.innerHTML = `<label>${esc(title)}</label><input spellcheck="false"><div class="row"><button class="no">Cancelar</button><button class="pri ok">OK</button></div>`;
  document.body.appendChild(d);
  const inp = d.querySelector('input'); inp.value = value || '';
  const x = opts.x != null ? opts.x : innerWidth / 2 - 170, y = opts.y != null ? opts.y : innerHeight / 3;
  d.style.left = Math.max(8, Math.min(x, innerWidth - 350)) + 'px'; d.style.top = Math.max(8, Math.min(y, innerHeight - 120)) + 'px';
  const close = () => d.remove();
  const ok = () => { const v = inp.value.trim(); close(); if (v || opts.allowEmpty) cb(v); };
  d.querySelector('.ok').onclick = ok; d.querySelector('.no').onclick = close;
  inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); ok(); } else if (e.key === 'Escape') close(); });
  setTimeout(() => { inp.focus(); inp.select(); }, 0);
  setTimeout(() => document.addEventListener('mousedown', function h(e) { if (!d.contains(e.target)) { close(); document.removeEventListener('mousedown', h); } if (!d.isConnected) document.removeEventListener('mousedown', h); }), 0);
}
const normUrl = (u) => { u = (u || '').trim(); if (!u) return ''; if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u; try { const parsed=new URL(u); return ['http:','https:'].includes(parsed.protocol) && !parsed.username && !parsed.password ? parsed.href : ''; } catch(e) { return ''; } };
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } };

function linkHtml(url, text, hl) { return `<a class="alink${hl ? ' hl' : ''}" href="${escA(url)}">${esc(text || url)}</a>`; }
function caretXY(c) {
  const sel = getSelection(); let r = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
  let q = r && r.getClientRects()[0];
  if (!q) { const b = (r && r.startContainer.nodeType === 1 ? r.startContainer : c).getBoundingClientRect(); q = { left: b.left + 10, bottom: b.top + 20, top: b.top }; }
  return [q.left, q.bottom + 4];
}
function insertEmbedAfter(b, url) {
  const pg = P(S.current); snapshot();
  const nb = mkBlock('embed'); nb.url = url; nb.w = 100; nb.h = 420;
  const i = blockIndex(b.id);
  if (b.type === 'text' && !stripHtml(b.html).trim()) { Object.assign(b, { type: 'embed', url, w: 100, h: 420, html: '' }); } else pg.blocks.splice(i + 1, 0, nb);
  if (!pg.blocks.some((x, k) => k > i && x.type === 'text')) pg.blocks.push(mkBlock());
  renderBlocks(); save();
}
function insertVideoAfter(b, y) {
  const pg = P(S.current); snapshot();
  if (b.type === 'text' && !stripHtml(b.html).trim()) { Object.assign(b, { type: 'video', html: '', vid: y.id, start: y.start, w: 100 }); }
  else { const nb = mkBlock('video'); nb.vid = y.id; nb.start = y.start; nb.w = 100; pg.blocks.splice(blockIndex(b.id) + 1, 0, nb); }
  if (blockIndex(b.id) === pg.blocks.length - 1 || pg.blocks[pg.blocks.length - 1].type !== 'text') pg.blocks.push(mkBlock());
  renderBlocks(); save();
}
function pasteUrl(url, b, c) {
  const sel = getSelection(); const range = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
  const restore = () => { c.focus(); if (range) { const s = getSelection(); s.removeAllRanges(); s.addRange(range); } };
  const asLink = () => { restore(); document.execCommand('insertHTML', false, linkHtml(url) + '&nbsp;'); };
  const y = ytParse(url);
  if (!y) { asLink(); return; }
  const [x, yy] = caretXY(c);
  openMenu(x, yy, [
    { header: 'Link do YouTube' },
    { label: '🔗  Colar só o link', fn: asLink },
    { label: '▶  Colar como player de vídeo', fn: () => insertVideoAfter(blockById(b.id) || b, y) },
    { label: 'Aa  Colar como texto simples', fn: () => { restore(); document.execCommand('insertText', false, url); } },
  ]);
}

/* barra de ferramentas do vídeo/site: aparece ao passar o mouse e some (fade) após 10 s se o mouse não for para ela */
function tbAuto(box, tb, wrap) {
  let t = 0, over = false;
  const hide = () => { if (!over) box.classList.remove('tbshow'); };
  const show = () => { box.classList.add('tbshow'); clearTimeout(t); if (!over) t = setTimeout(hide, 10000); };
  box.addEventListener('mouseenter', show);
  box.addEventListener('mousemove', () => { if (!box.classList.contains('tbshow')) show(); });
  wrap.addEventListener('focus', show);
  tb.addEventListener('mouseenter', () => { over = true; clearTimeout(t); });
  tb.addEventListener('mouseleave', () => { over = false; clearTimeout(t); t = setTimeout(hide, 10000); });
  box.addEventListener('touchstart', show, { passive: true });
}

/* ---------- bloco: site embutido ---------- */
function embedEl(b) {
  const w = document.createElement('div'); w.className = 'ewrap'; w.tabIndex = 0;
  if (!b.url) {
    w.classList.add('vempty');
    w.innerHTML = '<span class="vic">🌐</span><input class="vurl" placeholder="Cole o endereço do site e tecle Enter" spellcheck="false"><button class="vok">Inserir</button><button class="vno" title="Cancelar">✕</button>';
    const inp = w.querySelector('.vurl');
    const ok = () => { const u = normUrl(inp.value); if (!u) { toast('Endereço inválido'); return; } snapshot(); b.url = u; b.w = 100; b.h = 420; renderBlocks(b.id); save(); };
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); ok(); } if (e.key === 'Escape') { e.preventDefault(); w.querySelector('.vno').click(); } });
    w.querySelector('.vok').onclick = ok;
    w.querySelector('.vno').onclick = () => { const f = removeBlock(b); renderBlocks(f.id, 'start'); };
    return w;
  }
  const box = document.createElement('div'); box.className = 'ebox';
  box.style.width = (b.w || 100) + '%'; box.style.height = (b.h || 420) + 'px';
  const f = document.createElement('iframe'); f.src = normUrl(b.url) || 'about:blank'; f.title = 'Site'; f.referrerPolicy = 'no-referrer';
  f.setAttribute('sandbox', 'allow-scripts allow-forms');
  f.allow = 'fullscreen; autoplay; encrypted-media';
  box.appendChild(f);
  const lab = document.createElement('div'); lab.className = 'eurl'; lab.textContent = hostOf(b.url); box.appendChild(lab);
  ['l', 'r'].forEach((side) => { const h = document.createElement('div'); h.className = 'rh ' + side; h.title = 'Arraste para redimensionar'; h.addEventListener('pointerdown', (e) => startResize(e, b, w, box, side)); box.appendChild(h); });
  const rv = document.createElement('div'); rv.className = 'rv'; rv.title = 'Arraste para alterar a altura';
  rv.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation(); snapshot(); w.focus();
    const sy = e.clientY, sh = box.getBoundingClientRect().height; document.body.classList.add('dragging'); document.body.style.cursor = 'ns-resize';
    const mv = (ev) => { box.style.height = Math.max(120, Math.min(2000, sh + ev.clientY - sy)) + 'px'; };
    const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.body.classList.remove('dragging'); document.body.style.cursor = ''; b.h = Math.round(box.getBoundingClientRect().height); save(); };
    document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
  });
  box.appendChild(rv);
  const tb = document.createElement('div'); tb.className = 'imgtb';
  const btn = (label, title, fn) => { const x = document.createElement('span'); x.innerHTML = label; x.title = title; x.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); }); tb.appendChild(x); };
  [50, 75, 100].forEach((n) => btn(n + '%', 'Largura ' + n + '%', () => { b.w = n; renderBlocks(b.id); save(); }));
  const sep = document.createElement('i'); tb.appendChild(sep);
  btn('Abrir no navegador', 'Abrir no navegador padrão', () => api.openExternal(b.url));
  btn('Trocar link', 'Trocar o endereço', () => { snapshot(); delete b.url; renderBlocks(b.id); save(); const i = document.querySelector(`.block[data-id="${b.id}"] .vurl`); if (i) i.focus(); });
  btn('Virar link', 'Transformar em link de texto', () => { snapshot(); const u = b.url; b.type = 'text'; b.html = linkHtml(u, hostOf(u), true); delete b.url; renderBlocks(b.id); save(); });
  btn(ICO.trash, 'Excluir', () => { const f2 = removeBlock(b); renderBlocks(f2.id, 'start'); });
  box.appendChild(tb);
  tbAuto(box, tb, w);
  w.appendChild(box);
  w.addEventListener('keydown', (e) => { if (e.target === w) nonEditableKey(e, b); });
  return w;
}

/* ---------- menu do botão direito em link ---------- */
function linkMenu(x, y, a) {
  const url = a.getAttribute('href'), bl = a.closest('.block'), b = bl && blockById(bl.dataset.id), c = a.closest('.content');
  const touch = () => c.dispatchEvent(new Event('input', { bubbles: true }));
  const items = [
    { label: '↗  Abrir no navegador', fn: () => api.openExternal(url) },
    { label: '🖼  Inserir site na página', fn: () => insertEmbedAfter(b, url) },
  ];
  const y2 = ytParse(url);
  if (y2) items.push({ label: '▶  Inserir como player de vídeo', fn: () => insertVideoAfter(b, y2) });
  if (!a.classList.contains('hl') || a.textContent === url) items.push({ label: '🔤  Transformar em hyperlink…', fn: () => askText('Texto que será exibido', hostOf(url), (t) => { a.textContent = t; a.classList.add('hl'); touch(); }, { x, y }) });
  items.push({ label: '✎  Editar texto e endereço…', fn: () => askText('Endereço do link', url, (u) => { const nu = normUrl(u); if (!nu) return toast('Endereço inválido'); if (a.textContent === url) a.textContent = nu; a.setAttribute('href', nu); touch(); }, { x, y }) });
  items.push({ label: '⧉  Copiar endereço', fn: () => { try { navigator.clipboard.writeText(url); toast('Endereço copiado'); } catch (e) {} } });
  items.push('-', { label: 'Remover link (manter texto)', fn: () => { a.replaceWith(document.createTextNode(a.textContent)); touch(); } });
  openMenu(x, y, items);
}

/* ---------- Ctrl+K: criar/editar hyperlink na seleção ---------- */
document.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'k') return;
  const ae = document.activeElement; if (!ae || !ae.classList || !ae.classList.contains('content')) return;
  const sel = getSelection(); if (!sel.rangeCount) return;
  e.preventDefault();
  const range = sel.getRangeAt(0).cloneRange(), txt = range.toString();
  const [x, y] = caretXY(ae);
  const cur = range.startContainer.parentElement && range.startContainer.parentElement.closest('a.alink');
  askText('Endereço do link', cur ? cur.getAttribute('href') : 'https://', (v) => {
    const u = normUrl(v); if (!u) return toast('Endereço inválido');
    ae.focus(); const s = getSelection(); s.removeAllRanges(); s.addRange(range);
    if (cur) { cur.setAttribute('href', u); ae.dispatchEvent(new Event('input', { bubbles: true })); }
    else document.execCommand('insertHTML', false, linkHtml(u, txt || u, !!txt) + '&nbsp;');
  }, { x, y });
});
/* digitou um endereço e apertou espaço/Enter: vira link clicável */
document.addEventListener('input', (e) => {
  if (e.inputType !== 'insertText' || e.data !== ' ') return;
  const c = e.target.closest && e.target.closest('.content'); if (!c || c.closest('.t-code')) return;
  const sel = getSelection(); if (!sel.rangeCount || !sel.isCollapsed) return;
  const n = sel.anchorNode; if (n.nodeType !== 3 || n.parentElement.closest('a')) return;
  const before = n.nodeValue.slice(0, sel.anchorOffset - 1).replace(/ /g, ' ');
  const m = before.match(/(https?:\/\/[^\s]+)$/i); if (!m) return;
  const start = sel.anchorOffset - 1 - m[1].length;
  const r = document.createRange(); r.setStart(n, start); r.setEnd(n, start + m[1].length);
  sel.removeAllRanges(); sel.addRange(r);
  document.execCommand('insertHTML', false, linkHtml(m[1]));
  const s2 = getSelection(); if (s2.rangeCount) { const r2 = s2.getRangeAt(0); r2.collapse(false); }
  document.execCommand('insertText', false, ' ');
}, true);

/* ---------- Transcrever imagem/câmera (OCR offline) ---------- */
(function () {
  let ow = null, idleT = 0;
  function worker() {
    clearTimeout(idleT);
    if (!ow) ow = new Worker('ocr/ocr-worker.js');
    return ow;
  }
  function releaseSoon() { clearTimeout(idleT); idleT = setTimeout(() => { if (ow) { ow.terminate(); ow = null; } }, 90000); }
  const CAM = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';
  function modal(html) {
    const o = document.createElement('div'); o.className = 'ocr-ov';
    o.innerHTML = `<div class="ocr-box">${html}</div>`;
    document.body.appendChild(o);
    const close = () => { o.remove(); };
    return { o, close, q: (s) => o.querySelector(s) };
  }
  function prepare(source, w, h) {
    const max = 3600, min = 1400; let sc = 1;
    if (Math.max(w, h) > max) sc = max / Math.max(w, h); else if (Math.max(w, h) < min) sc = Math.min(2, min / Math.max(w, h));
    sc=Math.min(sc,Math.sqrt(6500000/(w*h)));
    const cv = document.createElement('canvas'); cv.width = Math.max(1,Math.round(w * sc)); cv.height = Math.max(1,Math.round(h * sc));
    const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(source, 0, 0, cv.width, cv.height);
    return cv;
  }
  /* melhora o contraste e remove sombras (limiar adaptativo) para o modo offline */
  function enhance(cv) {
    const w = cv.width, h = cv.height, x = cv.getContext('2d'), im = x.getImageData(0, 0, w, h), d = im.data;
    const g = new Uint8Array(w * h);
    for (let i = 0, j = 0; i < d.length; i += 4, j++) g[j] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const ii = new Uint32Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) { let row = 0; for (let xx = 0; xx < w; xx++) { row += g[y * w + xx]; ii[(y + 1) * (w + 1) + xx + 1] = ii[y * (w + 1) + xx + 1] + row; } }
    const r = Math.max(15, Math.round(Math.min(w, h) / 20));
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
      for (let xx = 0; xx < w; xx++) {
        const x0 = Math.max(0, xx - r), x1 = Math.min(w, xx + r + 1);
        const s = ii[y1 * (w + 1) + x1] - ii[y0 * (w + 1) + x1] - ii[y1 * (w + 1) + x0] + ii[y0 * (w + 1) + x0];
        const mean = s / ((x1 - x0) * (y1 - y0)), v = g[y * w + xx] < mean * 0.86 ? 0 : 255, k = (y * w + xx) * 4;
        d[k] = d[k + 1] = d[k + 2] = v;
      }
    }
    x.putImageData(im, 0, 0); return cv;
  }
  // Preview and non-destructive preprocessing before OCR.
  function runOcr(cv, onDone) {
    const m = modal(`<h3>Preparar documento</h3><canvas class="ocr-preview"></canvas><div class="ocr-settings"><label>Tipo de texto <select class="ocr-engine"><option value="print">Impresso (Tesseract)</option><option value="hand">Manuscrito (experimental)</option></select></label><label>Imagem <select class="ocr-mode"><option value="gray">Cinza + contraste</option><option value="original">Original</option><option value="binary">Preto e branco (sombras)</option></select></label><label>Idioma <select class="ocr-lang"><option value="por">Português</option><option value="eng">Inglês</option><option value="por+eng">Português + inglês</option></select></label><label>Leitura <select class="ocr-layout"><option value="3">Página inteira / colunas</option><option value="6">Bloco de texto</option><option value="11">Texto disperso</option><option value="7">Uma linha</option></select></label><label>Contraste <input class="ocr-contrast" type="range" min="0.7" max="2.2" value="1.2" step="0.1"></label><label>Recorte superior <input class="crop-t" type="range" min="0" max="40" value="0"></label><label>Recorte inferior <input class="crop-b" type="range" min="0" max="40" value="0"></label><label>Recorte esquerdo <input class="crop-l" type="range" min="0" max="40" value="0"></label><label>Recorte direito <input class="crop-r" type="range" min="0" max="40" value="0"></label></div><div class="ocr-note">Manuscritos: escolha o modo experimental. Motor local incluído. Use uma linha ou um bloco de uma coluna, com boa iluminação. Revise a transcrição. No iPad, Texto ao Vivo permanece como alternativa.</div><div class="ocr-actions sync-wrap"><button class="rotate">Girar 90°</button><button class="paste">Colar texto reconhecido</button><button class="no">Cancelar</button><button class="pri ok">Transcrever</button></div>`);
    const preview=m.q('.ocr-preview');let angle=0,timer=0,closed=false;
    const close=()=>{closed=true;clearTimeout(timer);m.close();};
    function adjusted(max) {
      const rotated=document.createElement('canvas'),flip=angle%180!==0;rotated.width=flip?cv.height:cv.width;rotated.height=flip?cv.width:cv.height;
      const r=rotated.getContext('2d');r.translate(rotated.width/2,rotated.height/2);r.rotate(angle*Math.PI/180);r.drawImage(cv,-cv.width/2,-cv.height/2);
      const val=k=>Number(m.q('.crop-'+k).value)/100;const w=rotated.width,h=rotated.height,x=Math.round(w*val('l')),y=Math.round(h*val('t')),cw=Math.max(1,w-x-Math.round(w*val('r'))),ch=Math.max(1,h-y-Math.round(h*val('b'))),scale=Math.min(1,max/Math.max(cw,ch));
      const out=document.createElement('canvas');out.width=Math.max(1,Math.round(cw*scale));out.height=Math.max(1,Math.round(ch*scale));const c=out.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,out.width,out.height);c.drawImage(rotated,x,y,cw,ch,0,0,out.width,out.height);rotated.width=rotated.height=1;
      if(m.q('.ocr-mode').value==='binary')return enhance(out);
      if(m.q('.ocr-mode').value==='gray'){const im=c.getImageData(0,0,out.width,out.height),d=im.data,contrast=Number(m.q('.ocr-contrast').value);for(let i=0;i<d.length;i+=4){const v=Math.max(0,Math.min(255,(.299*d[i]+.587*d[i+1]+.114*d[i+2]-128)*contrast+128));d[i]=d[i+1]=d[i+2]=v;}c.putImageData(im,0,0);}
      return out;
    }
    function redraw(){if(closed)return;const img=adjusted(850);preview.width=img.width;preview.height=img.height;preview.getContext('2d').drawImage(img,0,0);}
    m.q('.ocr-engine').onchange=()=>{const hand=m.q('.ocr-engine').value==='hand';m.q('.ocr-lang').disabled=hand;m.q('.ocr-layout').value=hand?'6':'3';for(const opt of m.q('.ocr-layout').options)opt.disabled=hand&&!['6','7'].includes(opt.value);if(hand)m.q('.ocr-mode').value='original';redraw();};
    m.q('.ocr-settings').oninput=()=>{clearTimeout(timer);timer=setTimeout(redraw,100);};m.q('.rotate').onclick=()=>{angle=(angle+90)%360;redraw();};m.q('.no').onclick=close;
    m.q('.paste').onclick=()=>{close();onDone('');};
    m.q('.ok').onclick=()=>{try{const img=adjusted(3600),langs=m.q('.ocr-lang').value.split('+'),psm=Number(m.q('.ocr-layout').value),hand=m.q('.ocr-engine').value==='hand';close();if(hand)runHandwriting(img,onDone,psm===7);else runOffline(img,onDone,langs,psm);}catch(e){toast('Não foi possível preparar a imagem: '+e.message);}};
    redraw();
  }
  function runHandwriting(cv,onDone,single) {
    const m=modal('<h3>Reconhecendo manuscrito…</h3><div class="ocr-status">Separando linhas…</div><div class="ocr-bar"><i></i></div><div class="ocr-actions"><button class="no">Cancelar</button></div>');
    let w,timer,dead=false;function end(){if(dead)return false;dead=true;clearTimeout(timer);if(w)w.terminate();m.close();return true;}
    const fail=e=>{if(end())toast('Manuscrito: '+e);};m.q('.no').onclick=end;
    setTimeout(()=>{if(dead)return;try{
      const data=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
      const bands=OpenBookHTR.lines(data,cv.width,cv.height,single);const lines=[],transfer=[];let pixels=0;
      for(const b of bands){let left=b.w,right=-1;for(let y=b.y;y<b.y+b.h;y++){if(y<0||y>=cv.height)continue;let n=0,l=b.w,r=-1;for(let x=0;x<b.w;x++){const k=(y*cv.width+b.x+x)*4;if(data[k+3]>100&&.299*data[k]+.587*data[k+1]+.114*data[k+2]<155){n++;l=Math.min(l,x);r=x;}}if(n<b.w*.72&&r>=0){left=Math.min(left,l);right=Math.max(right,r);}}if(right>=left){const pad=Math.max(4,Math.round(b.h*.15)),x=Math.max(0,left-pad),end=Math.min(b.w,right+pad+1);b.x+=x;b.w=end-x;}const scaled=Math.max(1,Math.round(96*b.w/b.h));if(scaled>4064)throw Error('Linha muito larga. Recorte um trecho menor.');pixels+=(scaled+32)*96;if(pixels>8000000)throw Error('Documento muito grande. Recorte um trecho menor.');const c=document.createElement('canvas');c.width=scaled+32;c.height=96;const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,96);ctx.drawImage(cv,b.x,b.y,b.w,b.h,16,0,scaled,96);const buf=ctx.getImageData(0,0,c.width,96).data.buffer;lines.push({w:c.width,data:buf});transfer.push(buf);}
      w=new Worker('ocr/htr-worker.js');w.onerror=e=>fail(e.message||'Falha ao iniciar o motor HTR');w.onmessageerror=()=>fail('Resposta inválida');timer=setTimeout(()=>fail('Tempo excedido. Tente uma linha ou um trecho menor.'),300000);
      w.onmessage=e=>{if(dead)return;const d=e.data;if(d.type==='status')m.q('.ocr-status').textContent=d.text;else if(d.type==='progress')m.q('.ocr-bar i').style.width=Math.round(d.value*100)+'%';else if(d.type==='error')fail(d.text);else if(d.type==='done'&&end())onDone(d.text||'',null);};w.postMessage({op:'recognize',lines},transfer);
    }catch(e){fail(e.message);}},0);
  }
  function runOffline(cv, onDone, langs, psm) {
    const m = modal('<h3>Transcrevendo…</h3><div class="ocr-status">Preparando…</div><div class="ocr-bar"><i></i></div><div class="ocr-actions"><button class="no">Cancelar</button></div>');
    let w,dead=false,timer;function end(kill){if(dead)return false;dead=true;clearTimeout(timer);if(w){w.onmessage=w.onerror=w.onmessageerror=null;if(kill){w.terminate();if(ow===w)ow=null;}else releaseSoon();}m.close();return true;}
    const fail=t=>{if(end(true))toast('Erro na transcrição: '+t);};
    m.q('.no').onclick=()=>end(true);
    try{w=worker();w.onerror=e=>fail(e.message||'Falha no motor OCR');w.onmessageerror=()=>fail('Resposta inválida');timer=setTimeout(()=>fail('Tempo excedido. Tente recortar a imagem ou usar um idioma.'),180000);
    w.onmessage=e=>{if(dead)return;const d=e.data;if(d.type==='status')m.q('.ocr-status').textContent=d.text;else if(d.type==='progress')m.q('.ocr-bar i').style.width=Math.round(d.value*100)+'%';else if(d.type==='error')fail(d.text);else if(d.type==='done'){if(end(false))onDone(d.text||'',d.conf);}};
    cv.toBlob(async blob=>{try{if(dead)return;if(!blob)throw Error('Imagem inválida');const buf=await blob.arrayBuffer();if(!dead)w.postMessage({op:'recognize',bytes:buf,langs,psm},[buf]);}catch(e){fail(e.message);}},'image/png');
    }catch(e){fail(e.message);}
  }
  function review(text, confidence, target) {
    if(!S)return;target=target||S.current;
    const m = modal('<h3>Texto reconhecido</h3><textarea class="ocr-text" spellcheck="false"></textarea><div class="ocr-note">Confira, corrija ou cole o texto reconhecido em outro aplicativo. O texto será inserido no fim da página de origem.</div><label class="ocr-note"><input class="ocr-lines" type="checkbox"> Preservar cada linha</label><div class="ocr-actions sync-wrap"><button class="cp">Copiar</button><button class="paste">Colar</button><button class="no">Cancelar</button><button class="pri ok">Inserir na página</button></div>');
    const ta = m.q('.ocr-text'); ta.value = text.replace(/\n{3,}/g, '\n\n').trim();
    if (!ta.value) m.q('.ocr-note').textContent = 'Cole o texto reconhecido pelo Texto ao Vivo ou tente outra foto.'; else if(Number.isFinite(confidence)) m.q('.ocr-note').textContent += ' Confiança estimada do OCR: '+confidence+'%. Revise o resultado.';
    m.q('.no').onclick = m.close;
    m.q('.cp').onclick = async () => { try { await navigator.clipboard.writeText(ta.value); toast('Texto copiado'); } catch (e) { ta.select(); if(document.execCommand('copy'))toast('Texto copiado'); } };
    m.q('.paste').onclick=async()=>{try{const t=await navigator.clipboard.readText();ta.setRangeText(t,ta.selectionStart,ta.selectionEnd,'end');}catch(e){ta.focus();toast('Toque e segure no campo para colar.');}};
    m.q('.ok').onclick = () => {
      const paras = ta.value.split(m.q('.ocr-lines').checked?/\n/:/\n\s*\n/).map((p) => p.replace(/\n/g, ' ').trim()).filter(Boolean);
      if (!paras.length) {m.close();return;}
      if(S.current!==target||!P(target)||inTrash(P(target))){toast('Volte à página de origem e tente novamente.');return;}
      m.close();const pg = P(target); snapshot();
      const last = pg.blocks[pg.blocks.length - 1];
      if (last && last.type === 'text' && !stripHtml(last.html).trim()) pg.blocks.pop();
      let lastId = null;
      paras.forEach((t) => { const nb = mkBlock(); nb.html = esc(t); pg.blocks.push(nb); lastId = nb.id; });
      pg.blocks.push(mkBlock());
      renderBlocks(lastId, 'end'); save(); toast(paras.length + (paras.length === 1 ? ' parágrafo inserido' : ' parágrafos inseridos'));
    };
    ta.focus();
  }
  function fromFile(f) {
    if(!S)return;const target=S.current;
    const url = URL.createObjectURL(f), img = new Image();
    img.onload = () => { const cv = prepare(img, img.naturalWidth, img.naturalHeight); URL.revokeObjectURL(url); runOcr(cv, (text,conf)=>review(text,conf,target)); };
    img.onerror = () => {URL.revokeObjectURL(url);toast('Não foi possível abrir a imagem');};
    img.src = url;
  }
  async function camera() {
    if(!S)return;const target=S.current;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('Câmera indisponível neste computador'); return; }
    const m = modal('<h3>Câmera</h3><video class="ocr-video" autoplay playsinline muted></video><select class="ocr-dev" style="display:none"></select><div class="ocr-actions"><button class="no">Cancelar</button><button class="pri ok">Capturar</button></div>');
    const v = m.q('video'), sel = m.q('.ocr-dev'); let stream = null;
    const stop = () => { if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; };
    const start = async (id) => {
      stop();
      try { stream = await navigator.mediaDevices.getUserMedia({ video: id ? { deviceId: { exact: id }, width: { ideal: 1920 } } : { facingMode: { ideal:'environment' },width: { ideal: 2560 },height:{ideal:1920} } }); if(!m.o.isConnected){stop();return;} v.srcObject = stream; }
      catch (e) { m.close(); toast('Não foi possível acessar a câmera (' + (e.name || 'erro') + ')'); return; }
      const devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
      if (devs.length > 1) { sel.style.display = ''; sel.innerHTML = devs.map((d, i) => `<option value="${d.deviceId}">${esc(d.label || 'Câmera ' + (i + 1))}</option>`).join(''); const cur = stream.getVideoTracks()[0].getSettings().deviceId; if (cur) sel.value = cur; }
    };
    sel.onchange = () => start(sel.value);
    m.q('.no').onclick = () => { stop(); m.close(); };
    m.q('.ok').onclick = () => {
      if (!v.videoWidth) return;
      const cv = prepare(v, v.videoWidth, v.videoHeight); stop(); m.close(); runOcr(cv, (text,conf)=>review(text,conf,target));
    };
    start();
  }
  function init() {
    const b = document.createElement('button'); b.id = 'ocrBtn'; b.title = 'Transcrever imagem em texto'; b.innerHTML = CAM; document.body.appendChild(b);
    b.onclick = () => { if(!S)return;const r = b.getBoundingClientRect(); openMenu(r.left - 150, r.top - 96, [
      { header: 'Transcrever para texto' },
      { label: '📷  Fotografar documento', fn: () => { const f=document.createElement('input');f.type='file';f.accept='image/*';f.setAttribute('capture','environment');f.onchange=()=>{if(f.files[0])fromFile(f.files[0]);};f.click(); } },
      { label: 'Câmera ao vivo', fn: camera },
      { label: '🖼  Enviar imagem', fn: () => pickImageFiles(false, fromFile) },
      { label: 'Colar texto reconhecido (Texto ao Vivo)', fn: () => review('') },
    ]); };
  }
  window.ocrFromFile = fromFile; window.ocrReview = review; window.ocrRun = runOcr;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
