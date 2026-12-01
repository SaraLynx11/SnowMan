'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
class Target{
 constructor(){this.events={};this.attributes={};this.hidden=false;this.focused=false;}
 addEventListener(n,fn){this.events[n]=fn;}setAttribute(n,v){this.attributes[n]=v;}
 contains(e){return e===this||e.parent===this;}focus(){this.focused=true;}
 fire(n,e={}){this.events[n]?.(e);}
}
const doc=new Target(),toggle=new Target(),panel=new Target(),media=new Target(),root={};media.matches=true;
vm.runInNewContext(fs.readFileSync('js/navigation.js','utf8'),{window:root,document:doc});
const nav=root.NavidadNavigation.create({toggle,panel,media});assert(panel.hidden);assert.equal(toggle.attributes['aria-expanded'],'false');
toggle.fire('click');assert(!panel.hidden);assert.equal(toggle.attributes['aria-expanded'],'true');
doc.fire('pointerdown',{target:{parent:panel}});assert(!panel.hidden,'Touches inside menu keep it open');
panel.fire('click',{target:{closest:()=>({})}});assert(panel.hidden,'Dynamic wish and navigation buttons dismiss the menu');
toggle.fire('click');let prevented=false;doc.fire('keydown',{key:'Escape',preventDefault(){prevented=true;}});assert(panel.hidden);assert(toggle.focused);assert(prevented);
toggle.fire('click');doc.fire('pointerdown',{target:{}});assert(panel.hidden);
media.matches=false;media.fire('change');assert(!panel.hidden,'Desktop controls remain visible');assert.equal(toggle.attributes['aria-expanded'],'false');
nav.close();assert(!panel.hidden);media.matches=true;media.fire('change');assert(panel.hidden,'Returning to phone closes the menu');
console.log('PASS: phone menu, dynamic action dismissal, outside touches, Escape focus, breakpoint changes and visible desktop navigation.');
