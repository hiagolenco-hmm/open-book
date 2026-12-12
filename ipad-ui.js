(function(){'use strict';
 const status=document.getElementById('ipadStatus');
 function set(text){status.textContent=text;}
 const standalone=()=>window.navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
 async function prepare(){
   if(!window.isSecureContext||!('serviceWorker' in navigator)){set('Offline indisponível: abra por HTTPS');return;}
   set('Preparando modo offline…');
   try{const reg=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});const ready=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Tempo excedido. Tente de novo.')),180000))]);
     const cache=await caches.open('openbook-ipad-'+ready.scope+'-v280beta8tables1');if(!await cache.match(new URL('./index.html',location.href).href)||!await cache.match(new URL('./ocr/htr-pack/htr-small-fp32.onnx',location.href).href))throw Error('Cache incompleto');
     set(standalone()?'✓ Offline preparado':'✓ Preparado · instale na tela inicial');
     if(standalone()&&navigator.storage?.persist)try{await navigator.storage.persist();}catch(e){}
   }catch(e){set('Offline não preparado · toque para repetir');console.warn(e);}
 }
 status.onclick=()=>{if(status.textContent.startsWith('✓'))alert(standalone()?'Modo offline preparado. Exporte backups em Arquivos; o iPadOS pode limpar o armazenamento.':'No Safari: Compartilhar > Adicionar à Tela de Início > Abrir como app. Abra pelo ícone e confira o modo offline antes de importar notas.');else prepare();};
 navigator.serviceWorker?.addEventListener('controllerchange',()=>prepare());
 prepare();
 const v=window.visualViewport;function resize(){const h=v?Math.max(0,innerHeight-v.height-v.offsetTop):0;document.documentElement.style.setProperty('--ipad-keyboard',Math.round(h)+'px');}v?.addEventListener('resize',resize);v?.addEventListener('scroll',resize);resize();
 // Prevent focus loss when touching the toolbar, while retaining native selection gestures in text.
 document.getElementById('mbar').addEventListener('pointerdown',e=>{if(e.target.closest('button'))e.preventDefault();});
 // On touch, keep the system selection menu. The Consultar button is our explicit menu entry.
 document.addEventListener('contextmenu',e=>{if(e.target.closest?.('.content')&&e.pointerType==='touch')e.stopImmediatePropagation();},true);
})();
