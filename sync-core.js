/* OpenBook 2.8: text-only, non-destructive page exchange. */
(function(root){'use strict';
const types=new Set(['text','h1','h2','h3','todo','bullet','numbered','toggle','quote','callout','divider','code','table']);
const safeId=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x)&&!['constructor','prototype','__proto__'].includes(x);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const MAX=4*1024*1024;
// Only a small, inert HTML subset crosses the trust boundary. No URLs, images,
// styles, event handlers, custom elements or external content are accepted.
function html(s){if(typeof s!=='string'||s.length>500000)throw Error('Texto inválido ou muito grande');
 if(/<(?!\/?(?:b|strong|i|em|u|s|strike|del|code|br|div|p|span|sub|sup|mark)(?:\s*\/?>|\s+[^<>]*>))/i.test(s))throw Error('Contém conteúdo não suportado');
 // Preserve simple formatting, remove all attributes (including CSS and scripts).
 return s.replace(/<(\/?)(b|strong|i|em|u|s|strike|del|code|br|div|p|span|sub|sup|mark)\b[^<>]*>/gi,(_,slash,tag)=>'<'+slash+tag.toLowerCase()+'>');
}
function page(p){if(!p||!safeId(p.id)||typeof p.title!=='string'||p.title.length>2000||!Array.isArray(p.blocks)||p.blocks.length>5000)throw Error('Página inválida');
 if(p.trashed||p.syncConflict||p.children?.length||String(p.icon||'').startsWith('img:')||String(p.cover||'').startsWith('img:'))throw Error('Página com subpáginas ou mídia');
 const ids=new Set();const blocks=p.blocks.map(b=>{if(!b||!safeId(b.id)||ids.has(b.id)||!types.has(b.type))throw Error('Bloco não suportado');ids.add(b.id);
 const n={id:b.id,type:b.type,html:html(b.html||''),checked:!!b.checked,indent:Math.max(0,Math.min(20,Number.isInteger(b.indent)?b.indent:0))};
 if(b.type==='toggle')n.open=!!b.open;
 if(b.type==='table'){if(!Array.isArray(b.rows)||!b.rows.length||b.rows.length>1000||b.rows.some(r=>!Array.isArray(r)||r.length>100))throw Error('Tabela inválida');n.rows=b.rows.map(r=>r.map(html));n.hdr=!!b.hdr;}
 return n;});
 return {id:p.id,title:p.title,blocks};
}
const sig=p=>JSON.stringify(page(p));
function collect(state){const pages=[];let skipped=0;for(const p of Object.values(state.pages)){if(p.trashed||p.syncConflict)continue;let a=p,hidden=false;const seen=new Set();while(a){if(a.trashed||seen.has(a.id)){hidden=true;break;}seen.add(a.id);a=state.pages[a.parent];}if(hidden)continue;try{pages.push(page(p));}catch(_){skipped++;}}return {pages,skipped};}
function decode(raw){if(typeof raw!=='string'||raw.length>MAX)throw Error('Pacote acima de 4 MiB');const d=JSON.parse(raw);if(!d||d.format!=='openbook-sync-1'||!Array.isArray(d.pages)||d.pages.length>2000)throw Error('Pacote incompatível');const ids=new Set();return d.pages.map(p=>{const n=page(p);if(ids.has(n.id))throw Error('Página repetida');ids.add(n.id);return n;});}
function classify(state,p){if(!own(state.pages,p.id))return 'new';try{const local=state.pages[p.id];let a=local;const seen=new Set();while(a){if(a.trashed||seen.has(a.id))return 'copy';seen.add(a.id);a=state.pages[a.parent];}return sig(local)===sig(p)?'same':'different';}catch(_){return 'copy';}}
function alreadyCopied(state,p){return Object.values(state.pages).some(x=>{if(x.trashed||x.syncConflict!==p.id)return false;try{return sig({...x,id:p.id,title:x.syncOriginalTitle||p.title,syncConflict:undefined})===sig(p);}catch(_){return false;}});}
function apply(state,p,choice,idFactory,now){const kind=classify(state,p);if(choice==='skip'||kind==='same')return false;
 if(choice==='replace'){if(kind!=='different')throw Error('Página local não pode ser substituída');const local=state.pages[p.id];local.title=p.title;local.blocks=p.blocks;local.updated=now;return true;}
 if(choice==='copy'&&alreadyCopied(state,p))return false;
 let id=kind==='new'?p.id:idFactory();if(!safeId(id)||own(state.pages,id))throw Error('Identificador em conflito');
 const n={id,title:kind==='new'?p.title:p.title+' (cópia recebida)',parent:null,children:[],expanded:false,updated:now,blocks:p.blocks};if(kind!=='new'){n.syncConflict=p.id;n.syncOriginalTitle=p.title;}state.pages[id]=n;state.root.push(id);return true;
}
const api={MAX,page,sig,collect,decode,classify,alreadyCopied,apply};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.OpenBookSync=api;
})(typeof self!=='undefined'?self:globalThis);
