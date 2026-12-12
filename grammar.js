/* Regras locais, conservadoras. Não é um analisador gramatical completo. */
(function(root){
'use strict';
const rules = {
 pt: [
  [/\ba gente (fomos|vamos|estamos|somos|temos|éramos|estávamos|fizemos|queremos|podemos)\b/giu, 'Concordância: “a gente” pede verbo no singular.', m=>'a gente '+({fomos:'foi',vamos:'vai',estamos:'está',somos:'é',temos:'tem',éramos:'era',estávamos:'estava',fizemos:'fez',queremos:'quer',podemos:'pode'}[m[1].toLowerCase()])],
  [/(?<![\p{L}\p{M}])nós (vai|foi|está|é|tem|faz|quer|pode|precisa)(?![\p{L}\p{M}])/giu, 'Concordância: “nós” pede verbo no plural.', m=>'nós '+({vai:'vamos',foi:'fomos','está':'estamos','é':'somos',tem:'temos',faz:'fazemos',quer:'queremos',pode:'podemos',precisa:'precisamos'}[m[1].toLowerCase()])],
  [/\b(os) (meu|seu|nosso)\b/giu, 'Concordância do possessivo.', m=>m[1].toLowerCase()+' '+m[2].toLowerCase()+'s'],
  [/\b(as) (minha|sua|nossa)\b/giu, 'Concordância do possessivo.', m=>m[1].toLowerCase()+' '+m[2].toLowerCase()+'s'],
  [/(?<![\p{L}\p{M}])vocês (vai|foi|está|é|tem|faz|quer|pode|precisa)(?![\p{L}\p{M}])/giu, 'Concordância: “vocês” pede verbo no plural.', m=>'vocês '+({vai:'vão',foi:'foram','está':'estão','é':'são',tem:'têm',faz:'fazem',quer:'querem',pode:'podem',precisa:'precisam'}[m[1].toLowerCase()])],
  [/(?<![\p{L}\p{M}])eu (vamos|fomos|estamos|somos|temos|fizemos|queremos|podemos)(?![\p{L}\p{M}])/giu, 'Concordância: “eu” pede verbo na primeira pessoa do singular.', m=>'eu '+({vamos:'vou',fomos:'fui',estamos:'estou',somos:'sou',temos:'tenho',fizemos:'fiz',queremos:'quero',podemos:'posso'}[m[1].toLowerCase()])],
  [/\bmais melhor\b/giu, 'Evite o comparativo redundante.', ()=> 'melhor'],
  [/\bmais pior\b/giu, 'Evite o comparativo redundante.', ()=> 'pior']
 ],
 en: [
  [/\b(I) (is|are)\b/gu, 'Subject–verb agreement.', ()=> 'I am'],
  [/\b(he|she|it) (are|have|do)\b/giu, 'Subject–verb agreement.', m=>m[1].toLowerCase()+' '+({are:'is',have:'has',do:'does'}[m[2].toLowerCase()])],
  [/\b(we|they|you) (is|has|does)\b/giu, 'Subject–verb agreement.', m=>m[1].toLowerCase()+' '+({is:'are',has:'have',does:'do'}[m[2].toLowerCase()])]
 ]
};
function matchCase(src,dst){return src===src.toUpperCase()&&src!==src.toLowerCase()?dst.toUpperCase():src[0]===src[0].toUpperCase()?dst[0].toUpperCase()+dst.slice(1):dst;}
function check(text, lang){
 if(!Object.prototype.hasOwnProperty.call(rules,lang) || typeof text!=='string') return [];
 const out=[], protectedRanges=[];
 for(const m of text.matchAll(/(?:https?:\/\/|www\.)\S+|[\w.+-]+@[\w.-]+\.[a-z]{2,}|`[^`]+`/gi)) protectedRanges.push([m.index,m.index+m[0].length]);
 const add=(m,message,replacement)=>{const start=m.index,end=start+m[0].length;if(protectedRanges.some(([a,b])=>start<b&&end>a)||out.some(x=>start<x.end&&end>x.start))return;out.push({start,end,original:m[0],message,replacement:matchCase(m[0],replacement)});};
 for(const [re,msg,fix] of rules[lang]){re.lastIndex=0;for(const m of text.matchAll(re)){const before=text.slice(Math.max(0,m.index-100),m.index);
 if(lang==='pt'&&/^(nós|vocês|eu|a gente) /iu.test(m[0])&&/(?:^|[^\p{L}])(?:para|pra|por|de|em|entre|sobre|contra|até|perante|sem|com|e|nem)\s+$/iu.test(before))continue;
 // Em perguntas inglesas, o auxiliar já flexionado exige o verbo na forma-base.
 if(lang==='en'&&/^(he|she|it|we|they|you) /i.test(m[0])&&/\b(?:do|does|did|can|could|will|would|shall|should|may|might|must)\s+(?:not\s+)?$/i.test(before))continue;
 add(m,msg,fix(m));}}
 // Só repetições consecutivas sem pontuação, como “o o” ou “the the”.
 for(const m of text.matchAll(/(?<![\p{L}\p{M}])([\p{L}\p{M}]{1,})[ \t]+\1(?![\p{L}\p{M}])/giu)){
  if(/^(muito|muita|muitos|muitas|não|sim|bem|mais|tão|corre|vai|very|really|no|yes|so|had|that|can)$/i.test(m[1]))continue;
  add(m,lang==='pt'?'Possível palavra repetida.':'Possible repeated word.',m[1]);
 }
 for(const m of text.matchAll(/[\p{L}\p{M}][ \t]+[,;:!?](?![!?])/gu))add(m,lang==='pt'?'Espaço antes da pontuação.':'Space before punctuation.',m[0].replace(/[ \t]+/,''));
 for(const m of text.matchAll(/[,;](?=[\p{L}\p{M}])/gu))add(m,lang==='pt'?'Possível espaço ausente após pontuação.':'Possible missing space after punctuation.',m[0]+' ');
 return out.sort((a,b)=>a.start-b.start);
}
root.OpenBookGrammar={check};
})(typeof self!=='undefined'?self:globalThis);
