(function(root){
'use strict';
function create({toggle,panel,media=root.matchMedia('(max-width:1000px)')}){
 let expanded=false;
 function close(restore=false){expanded=false;sync();if(restore&&media.matches)toggle.focus({preventScroll:true});}
 function sync(){panel.hidden=media.matches&&!expanded;toggle.setAttribute('aria-expanded',String(media.matches&&expanded));toggle.setAttribute('aria-label',expanded?'Cerrar menú':'Abrir menú');}
 toggle.addEventListener('click',()=>{expanded=!expanded;sync();});
 panel.addEventListener('click',e=>{if(e.target.closest('button'))close();});
 document.addEventListener('pointerdown',e=>{if(expanded&&!panel.contains(e.target)&&!toggle.contains(e.target))close();},{passive:true});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&expanded){e.preventDefault();close(true);}});
 media.addEventListener('change',()=>close());sync();
 return Object.freeze({close});
}
root.NavidadNavigation=Object.freeze({create});
})(window);
