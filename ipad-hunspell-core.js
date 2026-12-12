'use strict';
// Shared engine adapter. No network, filesystem paths or arbitrary code from the renderer.
const norm = w => w.normalize('NFC').replace(/’/g,"'");
const lower = w => norm(w).toLowerCase();
function validate(m) {
  if (!m || !['check','suggest'].includes(m.op) || ![undefined,null,'pt','en'].includes(m.pref)) return false;
  const word = w => typeof w === 'string' && w.length <= 256 && !w.includes('\0');
  return Array.isArray(m.user) && m.user.length <= 20000 && m.user.every(word) &&
    (m.op==='check' ? Array.isArray(m.words) && m.words.length<=1500 && m.words.every(word) : word(m.word));
}
function createAdapter(dicts) {
  const known = (lang,w) => dicts[lang].testSpelling(w);
  const langs = w => {const p=known('pt',w),e=known('en',w);return p?(e?'both':'pt'):(e?'en':'');};
  function check(m) {
    if (!validate(m)) throw Error('Consulta ortográfica inválida');
    const user=new Set(m.user.map(lower));
    const active=m.pref?[m.pref]:['pt','en'];
    const exempt=w=>!w||w.length===1||w.length>64||/\d/.test(w)||user.has(lower(w));
    if (m.op==='check') {
      const bad=[], detected=[];
      for (const raw of m.words) {const w=norm(raw);if(exempt(w)){bad.push(0);detected.push('');continue;}const l=langs(w);detected.push(l);bad.push(active.some(x=>l===x||l==='both')?0:1);}
      return {bad,langs:detected,engine:'hunspell'};
    }
    const w=norm(m.word),list=[];
    if (!exempt(w)) for (const l of active) for (const s of dicts[l].getSpellingSuggestions(w)) if(typeof s==='string'&&s!==w&&!list.includes(s)&&list.length<6) list.push(s);
    return {list,lang:exempt(w)?'':langs(w),engine:'hunspell'};
  }
  return check;
}
self.OpenBookHunspell={validate,createAdapter};
