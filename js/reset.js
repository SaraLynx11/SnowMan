/* Reset only this edition's own saved visitor data. */
(function(root){
'use strict';
const keys=Object.freeze(['navidad4-2026-v5-test','navidad4-2026-v5-daily','navidad4-player-v1','navidad4-preferences-v3','navidad4-cards-v3','navidad4-audio-v3']);
function clear(storage){
 try{for(const key of keys)storage.removeItem(key);return true;}catch{return false;}
}
root.Navidad4Reset=Object.freeze({clear});
})(window);
