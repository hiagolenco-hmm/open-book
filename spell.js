/* Correção ortográfica (PT/EN), menu de palavra (sinônimos/tradução/dicionário) e menu de área vazia. */
(function () {
  const WORD_RE = /[\p{L}\p{M}]+(?:['’\-][\p{L}\p{M}]+)*/gu;
  const SKIP = '.t-code, a, code, .bctl, .vurl';
  let sw = null, lw = null, seq = 0; const pend = {};
  const cache = new Map();
  let engineName = null, nativeDisabled = false;
  const lexCache = new Map();
  function remember(map,k,v,max=12000){if(map.has(k))map.delete(k);map.set(k,v);if(map.size>max)map.delete(map.keys().next().value);}
  let grammarIssues=[];
  const grammarCache=new WeakMap();
  const grammarOn = () => !!S && !S.grammarOff;
  let timer = 0, drawTimer = 0, running = false, dictionaryRevision = 0;
  const hasHL = typeof CSS !== 'undefined' && CSS.highlights && typeof Highlight !== 'undefined';

  const normalized = w => w.normalize('NFC').toLowerCase().replace(/’/g, "'");
  const pageLang = () => {const l=S?.pages[S.current]?.spellLang;return ['pt','en','auto'].includes(l)?l:'pt';};
  const pref = () => pageLang() === 'auto' ? undefined : pageLang();
  const spellKey = w => w.normalize('NFC').replace(/’/g, "'");
  const cacheKey = w => pageLang() + ':' + spellKey(w);
  function spawn(file, reset) {
    const w = new Worker(file);
    w.onmessage = e => { const m=e.data; if(m.id && pend[m.id]) pend[m.id].finish(m); };
    const fail = () => { w.terminate(); reset(); Object.values(pend).filter(p=>p.worker===w).forEach(p=>p.finish({error:'Motor indisponível. Tente novamente.'})); };
    w.onerror=fail; w.onmessageerror=fail;
    return w;
  }
  function startWorker() {
    if (sw) return;
    try { sw=spawn('spell-worker.js',()=>{sw=null;}); call(sw,{op:'user',words:(S&&S.userDict)||[]}); } catch(e) {sw=null;}
  }
  function call(w, msg) {
    if(!w) return Promise.resolve({error:'Motor indisponível'});
    return new Promise(res => { const id=++seq; msg.id=id;
      const finish = r => { clearTimeout(timeout); delete pend[id]; res(r); };
      const timeout = setTimeout(()=>{ w.terminate(); if(w===sw) sw=null; if(w===lw) lw=null; Object.values(pend).filter(p=>p.worker===w).forEach(p=>p.finish({error:'Tempo de consulta excedido. Tente novamente.'})); },15000);
      pend[id]={worker:w,finish}; try {w.postMessage(msg);} catch(e) {finish({error:String(e.message)});}
    });
  }
  async function spellCall(msg) {
    let result=null;
    if(!nativeDisabled && window.api?.hunspell){try{result=await api.hunspell({...msg,user:(S&&S.userDict)||[]});}catch(e){}}
    if(result?.engine==='hunspell'&&!nativeDisabled){engineName='Hunspell';return result;}
    if(engineName==='Hunspell'){cache.clear();dictionaryRevision++;schedule();}
    nativeDisabled=true;engineName='OpenBook (padrão)';
    startWorker();return call(sw,msg);
  }
  function sendUser() { dictionaryRevision++; if (sw) call(sw, { op: 'user', words: (S && S.userDict) || [] }); }
  window.spellReset = function(){cache.clear();grammarIssues=[];lastList=null;sendUser();schedule();};

  /* ----- varredura e sublinhado ----- */
  function collect() {
    const out = [];
    const root = document.getElementById('blocks'); if (!root) return out;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => { const p = n.parentElement; return p && p.closest('.content') && !p.closest(SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; }
    });
    let n;
    while ((n = w.nextNode())) {
      const t = n.nodeValue; WORD_RE.lastIndex = 0; let m;
      const skip=[...t.matchAll(/(?:https?:\/\/|www\.)\S+|[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi)];
      while ((m = WORD_RE.exec(t))) if(!skip.some(x=>m.index<x.index+x[0].length&&m.index+m[0].length>x.index))out.push({ node: n, start: m.index, end: m.index + m[0].length, word: m[0] });
    }
    return out;
  }
  function caretWord() {
    const sel = getSelection(); if (!sel || !sel.rangeCount || !sel.isCollapsed) return null;
    const a = document.activeElement; if (!a || !a.classList || !a.classList.contains('content')) return null;
    return { node: sel.anchorNode, off: sel.anchorOffset };
  }
  let lastList = null;
  function issueRange(issue){
    if(!issue.node.isConnected || issue.node.nodeValue.slice(issue.start,issue.end)!==issue.original)return null;
    const r=document.createRange();r.setStart(issue.node,issue.start);r.setEnd(issue.node,issue.end);return r;
  }
  function drawGrammar(fresh){
    if(!grammarOn()){grammarIssues=[];if(hasHL)CSS.highlights.delete('grammar');return;}
    if(fresh!==false){
      grammarIssues=[];
      const lang=domLang(lastList), nodes=new Set((lastList||[]).map(x=>x.node));
      for(const node of nodes){let entry=grammarCache.get(node);if(!entry||entry.text!==node.nodeValue||entry.lang!==lang){entry={text:node.nodeValue,lang,issues:OpenBookGrammar.check(node.nodeValue,lang)};grammarCache.set(node,entry);}for(const issue of entry.issues){grammarIssues.push({...issue,node});if(grammarIssues.length>=2000)break;}if(grammarIssues.length>=2000)break;}
    }
    if(!hasHL)return;
    const cw=caretWord(), ranges=[];
    for(const issue of grammarIssues){if(cw&&cw.node===issue.node&&cw.off>=issue.start&&cw.off<=issue.end)continue;const r=issueRange(issue);if(r)ranges.push(r);}
    if(ranges.length)CSS.highlights.set('grammar',new Highlight(...ranges));else CSS.highlights.delete('grammar');
  }
  function grammarAt(x,y){
    if(!grammarOn())return null;
    for(const issue of grammarIssues){const r=issueRange(issue);if(r&&[...r.getClientRects()].some(q=>x>=q.left&&x<=q.right&&y>=q.top&&y<=q.bottom))return {...issue,range:r};}
    return null;
  }
  function grammarMenu(x,y,issue,tableBack){
    openMenu(x,y,[{header:'Sugestão gramatical'},{text:issue.message},{label:issue.replacement,bold:true,fn:()=>{const r=issueRange(issue);if(r)replaceWord(r,issue.replacement);}},'-',{label:'Consultar palavra  ›',fn:()=>{const wa=wordAt(x,y);if(wa)wordMenu(x,y,wa,tableBack);}},grammarToggle(),...(tableBack?[{label:'Opções da tabela  ›',fn:tableBack}]:[])]);
  }

  function draw(fresh) {
    if (!hasHL) return;
    if (fresh !== false || !lastList) lastList = collect();
    drawGrammar(fresh);
    if (!S || S.spellOff) { CSS.highlights.delete('misspell'); return; }
    const cw = caretWord(), ranges = [];
    for (const x of lastList) {
      if (!x.node.isConnected || x.node.nodeValue.substr(x.start, x.end - x.start) !== x.word) continue;
      const c = cache.get(cacheKey(x.word));
      if (!c || !c.bad) continue;
      if (cw && cw.node === x.node && cw.off >= x.start && cw.off <= x.end) continue; // palavra sendo digitada
      const r = document.createRange(); r.setStart(x.node, x.start); r.setEnd(x.node, x.end); ranges.push(r);
    }
    if (ranges.length) CSS.highlights.set('misspell', new Highlight(...ranges)); else CSS.highlights.delete('misspell');
  }
  async function run() {
    if (running) { schedule(); return; }
    if (!S || (S.spellOff && (!grammarOn() || pref()))) { draw(); return; }
    running = true;
    const language = pageLang(), revision = dictionaryRevision;
    draw();
    try {
      const need = new Set();
      for (const x of collect()) { const k = cacheKey(x.word); if (!cache.has(k)) need.add(x.word); }
      const arr = [...need];
      for (let i = 0; i < arr.length; i += 1500) {
        const part = arr.slice(i, i + 1500);
        const r = await spellCall({ op: 'check', words: part.map(w=>w.length>256?'0':w), pref: language === 'auto' ? undefined : language });
        if (revision!==dictionaryRevision) {schedule();break;}
        if (!r.bad) break;
        part.forEach((w, j) => remember(cache,language+':'+spellKey(w), { bad: !!r.bad[j], lang: r.langs[j] }));
      }
    } finally { running = false; }
    draw();
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(run, 500); }
  function drawSoon() { clearTimeout(drawTimer); drawTimer = setTimeout(() => draw(false), 150); }

  window.spellInit = function () {
    const root = document.getElementById('blocks');
    new MutationObserver(schedule).observe(root, { childList: true, subtree: true, characterData: true });
    document.addEventListener('selectionchange', drawSoon);
    setTimeout(run, 800);
  };

  /* ----- palavra sob o cursor ----- */
  function wordAt(x, y) {
    const r = document.caretRangeFromPoint ? document.caretRangeFromPoint(x, y) : null;
    if (!r || r.startContainer.nodeType !== 3) return null;
    const node = r.startContainer, par = node.parentElement;
    if (!par || !par.closest('.content') || par.closest(SKIP)) return null;
    const t = node.nodeValue, off = r.startOffset; WORD_RE.lastIndex = 0; let m;
    while ((m = WORD_RE.exec(t))) {
      if (off >= m.index && off <= m.index + m[0].length) {
        const rg = document.createRange(); rg.setStart(node, m.index); rg.setEnd(node, m.index + m[0].length);
        const hit = [...rg.getClientRects()].some((q) => x >= q.left - 2 && x <= q.right + 2 && y >= q.top - 2 && y <= q.bottom + 2);
        return hit ? { range: rg, word: m[0] } : null;
      }
    }
    return null;
  }
  function replaceWord(range, text) {
    if(!range.startContainer.isConnected || !range.toString()) return;
    const c = range.startContainer.parentElement.closest('.content'); if (!c) return;
    c.focus();
    const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
    const w = range.toString();
    document.execCommand('insertText', false, matchCase(w, text));
  }
  function matchCase(src, c) {
    if (src.length > 1 && src === src.toUpperCase() && src !== src.toLowerCase()) return c.toUpperCase();
    if (src[0] !== src[0].toLowerCase() && c[0] === c[0].toLowerCase()) return c[0].toUpperCase() + c.slice(1);
    return c;
  }
  const ptMarkers=new Set('que não uma você está são nós com para dos das pelo pela também isso muito meu sua ele ela'.split(' '));
  const enMarkers=new Set('the and that this with from have has are was were your you they their she he not would could should'.split(' '));
  function domLang(list) {
    let pt = 0, en = 0;
    if(pref()) return pref();
    for(const x of (list||collect())) { const w=normalized(x.word);if(ptMarkers.has(w))pt+=3;else if(enMarkers.has(w))en+=3;else {const v=cache.get(cacheKey(x.word));if(v?.lang==='pt')pt++;else if(v?.lang==='en')en++;} }
    return en > pt * 1.5 ? 'en' : 'pt';
  }

  /* ----- léxico (sinônimos, tradução, dicionário) ----- */
  async function lexCall(msg) {
    const key=JSON.stringify({...msg,word:normalized(msg.word).trim().replace(/\s+/g,' ')});if(lexCache.has(key))return lexCache.get(key);
    if(!lw) {try {lw=spawn('lex-worker.js',()=>{lw=null;});} catch(e) {return Promise.resolve({error:'Motor indisponível'});}}
    const result=await call(lw,msg);if(!result.error)remember(lexCache,key,result,512);return result;
  }
  let menuTok = 0;
  const toggleItem = () => ({ label: (S.spellOff ? '☐ ' : '☑ ') + 'Correção ortográfica', fn: () => { S.spellOff = !S.spellOff; save(false); draw(); if (!S.spellOff) run(); toast(S.spellOff ? 'Correção ortográfica desligada' : 'Correção ortográfica ligada'); } });

  const grammarToggle = () => ({label:(grammarOn()?'☑ ':'☐ ')+'Correção gramatical (experimental)',fn:()=>{S.grammarOff=!S.grammarOff;save(false);draw();if(grammarOn())run();}});
  const langItems = () => [['auto','Automático'],['pt','Português (Brasil)'],['en','Inglês']].map(([v,label])=>({label:(pageLang()===v?'● ':'○ ')+label,fn:()=>{S.pages[S.current].spellLang=v; cache.clear(); save(false); draw(); run();}}));
  const languageItem = (x,y) => ({label:'Idioma desta página  ›',fn:()=>openMenu(x,y,[...langItems(),'-',{text:'Motor: '+(engineName||'a verificar')}])});
  const liveRange = wa => wa.range.startContainer.isConnected && wa.range.toString()===wa.word;
  async function wordMenu(x, y, wa, tableBack) {
    const tok = ++menuTok, word = wa.word, key = cacheKey(word), rev=ctxRevision;
    const tableItems=tableBack ? [{label:'Opções da tabela  ›',fn:tableBack}] : [];
    let info = cache.get(key);
    if (!wa.forceLex && !info) { const r = await spellCall({ op: 'check', words: [word.length>256?'0':word], pref:pref() }); if(r.bad) {info = { bad: !!r.bad[0], lang: r.langs?.[0] }; remember(cache,key,info);} }
    if (tok !== menuTok || rev !== ctxRevision || !liveRange(wa)) return;
    const sel = getSelection(); sel.removeAllRanges(); sel.addRange(wa.range);
    if (info && info.bad && !S.spellOff && !wa.forceLex) {
      openMenu(x, y, [{ header: 'Procurando sugestões…' }, '-', toggleItem()]);
      const loading=ctxRevision;
      const r = await spellCall({ op: 'suggest', word, pref: pref() || domLang() });
      if (tok !== menuTok || loading!==ctxRevision || !liveRange(wa)) return;
      const items = [];
      if (r.list && r.list.length) r.list.forEach((s) => items.push({ label: s, bold: true, fn: () => {if(liveRange(wa))replaceWord(wa.range, s);} }));
      else items.push({ header: r.error || 'Nenhuma sugestão' });
      items.push('-', { label: 'Adicionar ao dicionário', fn: () => { S.userDict = S.userDict || []; if (!S.userDict.includes(normalized(word))) S.userDict.push(normalized(word)); save(false); cache.clear(); cache.set(key, { bad: false, lang: '' }); sendUser(); draw(); toast('“' + word + '” adicionada ao dicionário'); } });
      items.push(toggleItem(), grammarToggle(), languageItem(x,y), {label:'Consultar tradução e dicionário  ›',fn:()=>wordMenu(x,y,{...wa,forceLex:true},tableBack)}, ...tableItems);
      openMenu(x, y, items);
      return;
    }
    const hint = word.trim().includes(' ') ? '' : (info && (info.lang === 'pt' || info.lang === 'en') ? info.lang : pref() || ''), dom = domLang();
    const back = () => wordMenu(x, y, wa, tableBack);
    const lookup = async (kind, direction) => {
      const t = ++menuTok;
      openMenu(x, y, [{ header: 'Carregando…' }]);
      const loading=ctxRevision;
      const r = await lexCall({ word, kind, hint:direction || hint, dom });
      if (t !== menuTok || loading!==ctxRevision || !liveRange(wa)) return null;
      if(r.error) {openMenu(x,y,[{header:r.error},{label:'‹ Voltar',fn:back}]); return null;}
      return r;
    };
    const none = (title) => openMenu(x, y, [{ header: title }, { text: 'Nada encontrado para “' + word + '”.' }, '-', { label: '‹ Voltar', fn: back }]);
    async function showTranslation(direction) {
      const r = await lookup('tr',direction); if(!r) return;
      const its=[];
      if(r.none || !r.groups) its.push({text:'Nada encontrado para “'+word+'”.'});
      else r.groups.forEach((g,i)=>{if(i) its.push('-'); its.push({header:g.title+'  ('+g.lemma+')'});g.items.forEach(t=>its.push({label:t,fn:()=>{if(liveRange(wa))replaceWord(wa.range,t);}}));});
      openMenu(x,y,[...its,'-',{label:'Português → Inglês',fn:()=>showTranslation('pt')},{label:'Inglês → Português',fn:()=>showTranslation('en')},{label:'‹ Voltar',fn:back}]);
    }
    openMenu(x, y, [
      { label: 'Sinônimos  ›', fn: async () => {
        const r = await lookup('syn'); if (!r) return;
        if (r.none || !r.items?.length) return none('Sinônimos');
        openMenu(x, y, [{ header: 'Sinônimos de “' + (r.lemma) + '”' }, ...(normalized(word)!==r.lemma?[{text:'Forma-base: ajuste a flexão ao contexto.'}]:[]), ...r.items.map((s) => ({ label: s, fn: () => {if(liveRange(wa))replaceWord(wa.range, s);} })), '-', { label: '‹ Voltar', fn: back }]);
      } },
      { label: 'Tradução  ›', fn: () => showTranslation() },
      { label: 'Dicionário  ›', fn: async () => {
        const r = await lookup('def'); if (!r) return;
        if (r.none || !r.items?.length) return none('Dicionário');
        openMenu(x, y, [{ header: r.lemma + (r.lang === 'en' ? '  (inglês)' : '  (português)') }, ...r.items.map((d) => ({ text: d.text, pos: d.pos })), '-', { label: '‹ Voltar', fn: back }]);
      } },
      '-', toggleItem(), grammarToggle(), languageItem(x,y), ...tableItems
    ]);
  }

  function insertEmojiValue(v) {
    if (v.slice(0, 4) === 'img:') { const k = v.slice(4); document.execCommand('insertHTML', false, `<img class="eico" data-k="${k}" src="${S.images[k] || ''}">`); }
    else document.execCommand('insertText', false, v);
  }
  /* ----- menu de área vazia ----- */
  function contentForEvent(e) {
    const bl = e.target.closest && e.target.closest('.block');
    const pg = P(S.current);
    let b = bl ? blockById(bl.dataset.id) : pg.blocks[pg.blocks.length - 1];
    const textual = (x) => x && ['text', 'h1', 'h2', 'h3', 'bullet', 'numbered', 'todo', 'toggle', 'quote', 'callout', 'code'].includes(x.type);
    if (!textual(b)) {
      const nb = mkBlock(); if (b && !bl) pg.blocks.push(nb); else if (b) insertAfter(b.id, nb); else pg.blocks.push(nb);
      renderBlocks(nb.id, 'start'); save(); b = nb;
    }
    return { b, c: document.querySelector(`.block[data-id="${b.id}"] .content`) };
  }
  function placeCaret(c, e) {
    c.focus();
    const sel = getSelection();
    let r = document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null;
    if (!r || !c.contains(r.startContainer)) { r = document.createRange(); r.selectNodeContents(c); r.collapse(false); }
    sel.removeAllRanges(); sel.addRange(r);
    return r.cloneRange();
  }
  async function emptyMenu(e) {
    const { b, c } = contentForEvent(e); if (!c) return;
    const range = placeCaret(c, e);
    const info = (window.api && api.clipInfo) ? await api.clipInfo() : { text: true, image: false };
    const items = [];
    if (info.text) items.push({ label: 'Colar', fn: () => { c.focus(); const s = getSelection(); s.removeAllRanges(); s.addRange(range); api.clipPaste(); } });
    if (info.image) items.push({ label: 'Colar imagem', fn: async () => {
      const url = await api.clipImage(); if (!url) return;
      const blob = await (await fetch(url)).blob();
      loadImage(new File([blob], 'imagem.png', { type: 'image/png' }), (src) => {
        let t = blockById(b.id) || b; if (stripHtml(t.html) || t.type !== 'text') { const nb = mkBlock(); insertAfter(t.id, nb); t = nb; }
        setImage(t, src);
      });
    } });
    items.push({ label: 'Inserir emoji', fn: () => {
      const anchor = { getBoundingClientRect: () => ({ left: e.clientX, bottom: e.clientY, top: e.clientY, right: e.clientX }) };
      iconPicker(anchor, (v) => { if (!v) return; c.focus(); const s = getSelection(); s.removeAllRanges(); s.addRange(range); insertEmojiValue(v); }, { svg: false });
    } });
    items.push({ label: 'Inserir imagem', fn: () => {
      let t = blockById(b.id) || b;
      if (stripHtml(t.html) || t.type !== 'text') { const nb = mkBlock(); insertAfter(t.id, nb); t = nb; renderBlocks(nb.id, 'start'); }
      pendingImg = t.id; $('#fileInput').click();
    } });
    items.push('-', toggleItem(), grammarToggle(), languageItem(e.clientX,e.clientY));
    openMenu(e.clientX, e.clientY, items);
  }

  function selectedPhrase(x,y){
    const sel=getSelection();if(!sel||sel.isCollapsed||!sel.rangeCount)return null;
    const range=sel.getRangeAt(0).cloneRange(), word=range.toString();
    const a=range.startContainer.parentElement?.closest('.content'),b=range.endContainer.parentElement?.closest('.content');
    if(!a||a!==b||a.closest(SKIP)||!word.trim().includes(' ')||word.length>160||/[\r\n]/.test(word))return null;
    if(![...range.getClientRects()].some(q=>x>=q.left&&x<=q.right&&y>=q.top&&y<=q.bottom))return null;
    return {range,word,forceLex:true};
  }
  // Safari não possui botão direito no toque: consulta pela seleção ou cursor.
  window.ipadConsult = () => {
    if(!S)return;
    const sel=getSelection();if(!sel||!sel.rangeCount)return toast('Toque em uma palavra ou selecione uma expressão.');
    const r=sel.getRangeAt(0).cloneRange();const a=r.startContainer.parentElement?.closest('.content'), b=r.endContainer.parentElement?.closest('.content');
    if(!a||a!==b||a.closest(SKIP))return toast('Toque em uma palavra ou selecione uma expressão.');
    let word=r.toString();
    if(r.collapsed){const n=r.startContainer;if(n.nodeType!==3)return toast('Toque em uma palavra.');const off=r.startOffset;WORD_RE.lastIndex=0;let m;while((m=WORD_RE.exec(n.nodeValue))){if(off>=m.index&&off<=m.index+m[0].length){r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length);word=m[0];break;}}}
    if(!word.trim()||word.length>160||/[\r\n]/.test(word))return toast('Selecione uma palavra ou expressão curta.');
    const q=r.getBoundingClientRect(), x=q.left+q.width/2,y=q.top+q.height/2;
    const issue=grammarAt(x,y);if(issue){grammarMenu(x,y,issue);return;}
    wordMenu(x,Math.max(8,q.top-20),{range:r,word,forceLex:/\s/.test(word.trim())});
  };
  window.spellTableMenu = (e, back) => {const wa=selectedPhrase(e.clientX,e.clientY);if(wa){wordMenu(e.clientX,e.clientY,wa,back);return true;}const issue=grammarAt(e.clientX,e.clientY);if(issue){grammarMenu(e.clientX,e.clientY,issue,back);return true;}const w=wordAt(e.clientX,e.clientY); if(!w) return false; wordMenu(e.clientX,e.clientY,w,back); return true;};
  document.addEventListener('contextmenu', (e) => {
    if (e.defaultPrevented) return;
    const t = e.target;
    if (!t.closest || t.closest('#sidebar, #tabbar, #findbar, #ctx, .popup, .modal, #backlinks, #ftb, #topbar, #breadcrumb')) return;
    if (!t.closest('#scroll')) return;
    if (t.closest('.t-image, .t-video, .t-table, .t-page, .bctl, #cover, .cover, .page-icon, #title, .title, .page-title, .meta')) return;
    e.preventDefault();
    const al = t.closest('a.alink');
    if (al) { linkMenu(e.clientX, e.clientY, al); return; }
    const phrase=selectedPhrase(e.clientX,e.clientY);if(phrase){wordMenu(e.clientX,e.clientY,phrase);return;}
    const issue=grammarAt(e.clientX,e.clientY);if(issue){grammarMenu(e.clientX,e.clientY,issue);return;}
    const wa = wordAt(e.clientX, e.clientY);
    if (wa) { wordMenu(e.clientX, e.clientY, wa); return; }
    emptyMenu(e);
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(window.spellInit, 0)); else setTimeout(window.spellInit, 0);
})();
