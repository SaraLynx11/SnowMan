/* Public adapter for the supplied server-side handler. No credential values. */
'use strict';
const assignRole=require('../lib/asignar-rol.js');
const OPENS_AT=Date.parse('2026-12-24T00:00:00-03:00');
// Temporary test setting. Set false to restore the December 24 date gate.
const ALLOW_EARLY_CLAIMS_FOR_TESTING=true;
module.exports=async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Vary','Origin');
 const origin=req.headers?.origin;
 const allowed=(process.env.ALLOWED_ORIGINS||'null,https://navidad2026-tau.vercel.app').split(',').map(v=>v.trim()).filter(Boolean);
 if(origin&&!allowed.includes(origin))return res.status(403).json({ok:false,error:'Origen no permitido'});
 if(origin)res.setHeader('Access-Control-Allow-Origin',origin);
 res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');
 if(req.method==='OPTIONS')return res.status(204).end();
 if(req.method!=='POST'){res.setHeader('Allow','POST, OPTIONS');return res.status(405).json({ok:false,error:'Método no permitido'});}
 if(process.env.DISCORD_CLAIMS_ENABLED!=='true')return res.status(503).json({ok:false,error:'Canje todavía no habilitado'});
 if(!process.env.DISCORD_TOKEN||!/^\d{17,20}$/.test(process.env.GUILD_ID||'')||!/^\d{17,20}$/.test(process.env.ROLE_ID||''))return res.status(503).json({ok:false,error:'Canje todavía no configurado'});
 if(!ALLOW_EARLY_CLAIMS_FOR_TESTING&&Date.now()<OPENS_AT)return res.status(403).json({ok:false,error:'El rol se podrá reclamar desde el 24 de diciembre de 2026, horario de Argentina'});
 const type=String(req.headers?.['content-type']||'').split(';')[0].trim().toLowerCase();
 if(type!=='application/json')return res.status(415).json({ok:false,error:'Formato no permitido'});
 let body=req.body;if(typeof body==='string'){if(Buffer.byteLength(body)>256)return res.status(413).json({ok:false,error:'Solicitud demasiado grande'});try{body=JSON.parse(body);}catch{return res.status(400).json({ok:false,error:'Solicitud inválida'});}}
 if(!body||Array.isArray(body)||Object.keys(body).length!==1||typeof body.userId!=='string'||!/^\d{17,20}$/.test(body.userId.trim()))return res.status(400).json({ok:false,error:'ID inválido'});
 req.body={userId:body.userId.trim()};
 return assignRole(req,res);
};
