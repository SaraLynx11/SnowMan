'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8'),ui=fs.readFileSync('js/cookies/workshop.js','utf8'),css=fs.readFileSync('css/cookies.css','utf8');
// Real generic hiding selectors from EasyList Cookie, used by Brave.
const filters=['cookie-stage','cookie-choice','cookie-hint','cookie-counter','cookie-status'];
const classes=new Set([...html.matchAll(/class="([^"]+)"/g)].flatMap(m=>m[1].split(/\s+/)));
for(const match of ui.matchAll(/el\([^,]+,\s*'([^']+)'/g))for(const cls of match[1].split(/\s+/))classes.add(cls);
for(const cls of filters)assert(!classes.has(cls),'The real cookie-notice filter must not match workshop content: '+cls);
for(const cls of ['bakery-stage','bakery-choice','bakery-hint','bakery-counter','bakery-status'])assert(classes.has(cls));
const ids=new Set([...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]));
for(const selector of ui.matchAll(/\$\('#(bakery[A-Za-z]+)'\)/g))assert(ids.has(selector[1]),'Renamed control resolves: '+selector[1]);
assert(css.includes('#bakeryWorkshop[hidden]'));assert(html.includes('id="bakeryBtn"'));assert(!html.includes('id="cookiesBtn"'));
const root={};vm.runInNewContext(fs.readFileSync('js/cookies/core.js','utf8'),root);const core=root.NavidadCookieCore;
assert.equal(core.KEY,'navidad4-cookies-v1');
let old=core.empty();old.draft.base='star';old.draft.message='Mi galletita guardada';old=core.save(old,'cookie-existing-one');
assert.deepEqual(JSON.parse(JSON.stringify(core.validate(JSON.parse(JSON.stringify(old))))),JSON.parse(JSON.stringify(old)),'Existing gallery, draft and IDs survive DOM naming changes');
assert(ui.includes("'cookie-'+Date.now()"),'Keep persisted cookie IDs compatible');
console.log('PASS: workshop avoids real EasyList cookie hiding selectors; renamed controls resolve; saved cookie gallery and identifiers remain compatible.');
