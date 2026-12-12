/* Consultas de organização locais; não alteram o estado. */
(function(root){
'use strict';
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const compact=s=>String(s??'').replace(/\s+/g,' ').trim();
const title=p=>compact(p.title)||'Sem título';
const get=(pages,id)=>Object.prototype.hasOwnProperty.call(pages,id)?pages[id]:null;
function active(pages,p){const seen=new Set();while(p){if(p.trashed||seen.has(p.id))return false;seen.add(p.id);p=p.parent?get(pages,p.parent):null;}return true;}
function path(pages,p){const names=[],seen=new Set();while(p&& !seen.has(p.id)){seen.add(p.id);names.unshift(title(p));p=p.parent?get(pages,p.parent):null;}return names.join(' / ');}
function recent(pages){return Object.values(pages).filter(p=>active(pages,p)).sort((a,b)=>(Number(b.updated)||0)-(Number(a.updated)||0)||title(a).localeCompare(title(b),'pt-BR'));}
function snippet(text,q){const chars=Array.from(text),map=[];let folded='';for(let i=0;i<chars.length;i++){const x=norm(chars[i]);folded+=x;for(let j=0;j<x.length;j++)map.push(i);}const at=folded.indexOf(q);if(at<0)return chars.slice(0,100).join('');const first=Math.max(0,map[at]-25),last=Math.min(chars.length,map[at+q.length-1]+65);return (first?'…':'')+chars.slice(first,last).join('')+(last<chars.length?'…':'');}
function search(pages,query,blockText,opts={}){const q=norm(compact(query));const out=[];for(const p of recent(pages)){const name=norm(title(p)),base={p,path:path(pages,p),snip:'',score:0};if(opts.exclude&&opts.exclude(p))continue;if(!q){out.push(base);continue;}if(name.includes(q)){out.push({...base,score:name===q?0:name.startsWith(q)?1:2});continue;}if(opts.titleOnly)continue;for(const b of p.blocks||[]){const text=compact(blockText(b));if(norm(text).includes(q)){out.push({...base,score:3,snip:snippet(text,q),blockId:b.id});break;}}}return out.sort((a,b)=>a.score-b.score);}
function outline(page,blockText){return (page?.blocks||[]).filter(b=>['h1','h2','h3'].includes(b.type)).map(b=>({blockId:b.id,level:Number(b.type[1]),text:compact(blockText(b))||'Título sem texto'}));}
function tasks(pages,blockText,{pageId=null,status='pending',query=''}={}){const q=norm(compact(query)),out=[];for(const p of recent(pages)){if(pageId&&p.id!==pageId)continue;const pagePath=path(pages,p);for(const b of p.blocks||[]){if(b.type!=='todo')continue;const checked=!!b.checked;if(status==='pending'&&checked||status==='done'&&!checked)continue;const text=compact(blockText(b))||'Tarefa sem texto';if(q&&!norm(text+' '+pagePath).includes(q))continue;out.push({pageId:p.id,blockId:b.id,path:pagePath,text,checked});}}return out;}
// Retorna apenas toggles ancestrais, inclusive os que estão ocultos por outro toggle.
function enclosingToggles(blocks,blockId){const stack=[];for(const b of blocks){const indent=Number(b.indent)||0;while(stack.length&&stack[stack.length-1].indent>=indent)stack.pop();if(b.id===blockId)return stack.map(x=>x.block);if(b.type==='toggle')stack.push({indent,block:b});}return [];}
// Navegação por páginas editadas recentemente e favoritos, sem gravar estado novo.
function pageList(pages,{query='',favorites=false}={}){
  const q=norm(compact(query));return recent(pages).filter(p=>!favorites||p.fav).map(p=>({pageId:p.id,text:title(p),path:path(pages,p),favorite:!!p.fav,updated:Number(p.updated)||0})).filter(p=>!q||norm(p.path).includes(q));
}
function statistics(page,blockText){
  const texts=[],blocks=page?.blocks||[];let headings=0,tasks=0,done=0;
  for(const b of blocks){if(['h1','h2','h3'].includes(b.type))headings++;if(b.type==='todo'){tasks++;if(b.checked)done++;}
    if(['page','image','video','embed','divider'].includes(b.type))continue;
    const text=String(blockText(b)??'').trim();if(text)texts.push(text.normalize('NFC'));
  }
  const body=texts.join('\n');
  const words=(body.match(/[\p{L}\p{N}]+(?:[’'\-][\p{L}\p{N}]+)*/gu)||[]).length;
  return {words,characters:Array.from(body).length,charactersNoSpaces:Array.from(body.replace(/\s/gu,'')).length,blocks:blocks.length,headings,tasks,done,readingMinutes:words/200,speakingMinutes:words/130};
}
// Índices UTF-16 para Range do navegador, incluindo acentos combinantes e emoji.
function foldedMap(value){
  const text=String(value??''),starts=[],ends=[];let folded='',offset=0;
  for(const char of text){const start=offset;offset+=char.length;let part=norm(char);
    if(!part){if(ends.length)ends[ends.length-1]=offset;continue;}
    if(/\s/u.test(char)){part=' ';if(folded.endsWith(' ')){ends[ends.length-1]=offset;continue;}}
    folded+=part;for(let i=0;i<part.length;i++){starts.push(start);ends.push(offset);}
  }return {folded,starts,ends};
}
function matchSpans(text,query,limit=Infinity){
  const q=foldedMap(query).folded.trim();if(!q||limit<=0)return [];
  const {folded,starts,ends}=foldedMap(text),out=[];let from=0,at;
  while(out.length<limit&&(at=folded.indexOf(q,from))!==-1){out.push({start:starts[at],end:ends[at+q.length-1]});from=at+q.length;}
  return out;
}
const api={norm,compact,active,path,recent,search,outline,tasks,enclosingToggles,pageList,statistics,matchSpans};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.OpenBookOrganizer=api;
})(typeof self!=='undefined'?self:globalThis);
