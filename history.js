/* In-memory document history. View navigation and export scale are not edits. */
(function(root){
'use strict';
function create({limit=80,maxBytes=64*1024*1024}={}){
 let entries=[],cursor=-1,group=null,bytes=0;
 const encode=scene=>JSON.stringify({version:scene.version,nodes:scene.nodes,ranges:scene.ranges||[]});
 const size=value=>value.length*2;
 function reset(scene){const value=encode(scene);entries=[value];cursor=0;group=null;bytes=size(value);}
 function commit(scene,key=null){const value=encode(scene);if(entries[cursor]===value)return false;
  if(cursor<0){reset(scene);return false;}
  for(const old of entries.splice(cursor+1))bytes-=size(old);
  if(key!==null&&key===group&&cursor>0){bytes-=size(entries[cursor]);entries[cursor]=value;}
  else{entries.push(value);cursor++;}bytes+=size(value);group=key;
  if(cursor>0&&entries[cursor]===entries[cursor-1]){bytes-=size(entries.pop());cursor--;}
  while(entries.length>2&&(entries.length>limit+1||bytes>maxBytes)){bytes-=size(entries.shift());cursor--;}
  return true;
 }
 function peek(delta,scene){const next=cursor+delta;if(next<0||next>=entries.length)return null;return {...scene,...JSON.parse(entries[next])};}
 function move(delta){if(cursor+delta<0||cursor+delta>=entries.length)return false;cursor+=delta;group=null;return true;}
 return {reset,commit,peek,move,get canUndo(){return cursor>0;},get canRedo(){return cursor>=0&&cursor<entries.length-1;},get length(){return entries.length;}};
}
const api={create};if(typeof module!=='undefined')module.exports=api;else root.SceneHistory=api;
})(globalThis);
