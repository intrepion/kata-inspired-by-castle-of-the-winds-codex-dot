import {test} from 'node:test';
import assert from 'node:assert/strict';
import {load,SAVE_KEY,BACKUP_KEY} from '../../../src/save.ts';

test('refuge purchase, keyboard descent, and restart confirmation use the real save state',async()=>{
 const data=new Map(), handle={};
 const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const app={innerHTML:'',querySelectorAll(){
  return [...this.innerHTML.matchAll(/<button\b([^>]*)>/g)].map(([,a])=>{
   const attrs=Object.fromEntries([...a.matchAll(/data-([a-z]+)="([^"]*)"/g)].map(([,k,v])=>[k,v]));
   const button={dataset:attrs,disabled:/\bdisabled\b/.test(a),addEventListener(_type,fn){this.click=fn;}};
   buttons.set(attrs.action??attrs.x+':'+attrs.y,button); return button;
  });
 }};
 const buttons=new Map();
 const globals={document:{querySelector:()=>app},localStorage:storage,HTMLElement:class{},window:{addEventListener:(k,f)=>handle[k]=f}};
 const old=Object.fromEntries(Object.keys(globals).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 for(const [k,v] of Object.entries(globals))Object.defineProperty(globalThis,k,{value:v,configurable:true});
 const click=k=>{const b=buttons.get(k);assert.ok(b&&!b.disabled,k);b.click();};
 const press=(key,props={})=>{let prevented=false;handle.keydown({key,preventDefault(){prevented=true;},...props});return prevented;};
 try{
  await import('../../../src/main.ts');
  assert.match(app.innerHTML,/A moment of shelter/);
  assert.equal(press('ArrowRight',{repeat:true}),false);
  assert.equal(data.size,0);
  click('tab:guide'); assert.match(app.innerHTML,/A careful descent/);
  click('tab:spells'); assert.match(app.innerHTML,/No additional spells learned/);
  click('tab:shop'); assert.match(app.innerHTML,/The provisioner/);
  click('buy:Draught');
  let g=load(storage).game;
  assert.equal(g.gold,10);
  assert.match(app.innerHTML,new RegExp(g.potions+' draughts'));
  click('tab:journal');
  assert.match(app.innerHTML,/Draught/i);
  for(let i=0;i<6;i++)assert.equal(press('ArrowRight'),true);
  for(let i=0;i<2;i++)assert.equal(press('s'),true);
  assert.deepEqual(load(storage).game.pos,{x:7,y:3});
  assert.equal(press('e'),true);
  g=load(storage).game;
  assert.equal(g.floor,1);
  assert.match(app.innerHTML,/Below the tide line/);
  assert.match(app.innerHTML,/class="tile unknown"/);
  assert.ok(data.has(BACKUP_KEY));
  click('restart');
  assert.match(app.innerHTML,/Confirm new expedition/);
  assert.equal(load(storage).game.floor,1);
  click('restart');
  assert.equal(load(storage).game.seed,3715);
  assert.equal(load(storage).game.floor,0);
  assert.ok(data.has(SAVE_KEY));
  assert.match(app.innerHTML,/A moment of shelter/);
 }finally{for(const [k,d] of Object.entries(old))if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}
});
