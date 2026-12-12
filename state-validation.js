/* Validação compartilhada entre editor, importação e armazenamento. */
(function(root){
'use strict';
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const safe=k=>typeof k==='string'&&k.length>0&&!['__proto__','constructor','prototype'].includes(k);
const optional=(x,fn)=>x===undefined||x===null||fn(x);
const str=x=>typeof x==='string';
const strings=x=>Array.isArray(x)&&x.every(str);
const images=x=>obj(x)&&Object.entries(x).every(([k,v])=>safe(k)&&str(v));
const blocks=x=>Array.isArray(x)&&x.every(b=>obj(b)&&optional(b.html,str)&&optional(b.rows,r=>Array.isArray(r)&&r.every(strings))&&optional(b.id,safe)&&optional(b.type,str));
function valid(d){
 if(!obj(d)||!obj(d.pages)||!Object.keys(d.pages).length)return false;
 const pages=d.pages,ids=Object.keys(pages),exists=k=>safe(k)&&own(pages,k);
 if(!ids.every(id=>safe(id)&&obj(pages[id])&&pages[id].id===id&&blocks(pages[id].blocks)&&Array.isArray(pages[id].children)&&pages[id].children.every(exists)&&new Set(pages[id].children).size===pages[id].children.length&&optional(pages[id].parent,safe)&&optional(pages[id].title,str)&&optional(pages[id].icon,str)))return false;
 if(!optional(d.root,r=>Array.isArray(r)&&r.every(exists)&&new Set(r).size===r.length)||!optional(d.images,images)||!optional(d.userDict,strings)||!optional(d.coverLib,strings)||!optional(d.tplHidden,strings)||!optional(d.emojis,a=>Array.isArray(a)&&a.every(e=>obj(e)&&safe(e.id)))||!optional(d.templates,a=>Array.isArray(a)&&a.every(t=>obj(t)&&blocks(t.blocks)&&optional(t.name,str)&&optional(t.icon,str)))||!optional(d.versions,v=>obj(v)&&Object.entries(v).every(([k,a])=>safe(k)&&Array.isArray(a)&&a.every(t=>obj(t)&&blocks(t.blocks)&&optional(t.title,str)&&optional(t.icon,str))))||!optional(d.tabs,a=>Array.isArray(a)&&a.every(t=>obj(t)&&optional(t.hist,strings))))return false;
 // Percursos iterativos: não estouram a pilha com árvores profundas.
 const parentDone=new Set();
 for(const id of ids){const chain=new Set();let k=id;while(exists(k)&&!parentDone.has(k)){if(chain.has(k))return false;chain.add(k);k=pages[k].parent;}for(const k of chain)parentDone.add(k);}
 const done=new Set(),active=new Set();
 for(const id of ids){if(done.has(id))continue;const stack=[[id,0]];active.add(id);while(stack.length){const f=stack[stack.length-1],children=pages[f[0]].children;if(f[1]===children.length){active.delete(f[0]);done.add(f[0]);stack.pop();continue;}const child=children[f[1]++];if(active.has(child))return false;if(!done.has(child)){active.add(child);stack.push([child,0]);}}}
 return true;
}
const api={valid,images};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.OpenBookState=api;
})(typeof self!=='undefined'?self:globalThis);
