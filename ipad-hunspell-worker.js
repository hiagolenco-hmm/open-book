'use strict';
importScripts('ipad-hunspell-core.js');
async function init(){
  const {createHunspellFromStrings}=await import('./hunspell-pack/hunspell-wasm/dist/Hunspell.js');
  const read=async path=>{const r=await fetch(path);if(!r.ok)throw Error('Dicionário ausente: '+path);return r.text();};
  const dicts={};
  for(const lang of ['pt','en']){const base='./hunspell-pack/dictionary-'+lang+'/index';const [aff,dic]=await Promise.all([read(base+'.aff'),read(base+'.dic')]);dicts[lang]=await createHunspellFromStrings(aff,dic);}
  if(!dicts.pt.testSpelling('você')||!dicts.en.testSpelling('children')||dicts.pt.testSpelling('zxqqzxqq'))throw Error('Autoteste Hunspell falhou');
  return self.OpenBookHunspell.createAdapter(dicts);
}
const ready=init();ready.catch(()=>{});
self.onmessage=async ({data:{id,msg}})=>{try{self.postMessage({id,result:(await ready)(msg)});}catch(e){self.postMessage({id,error:String(e.message)});}};
