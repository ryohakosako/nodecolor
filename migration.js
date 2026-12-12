/* Explicit v1-v5 -> range-only migration. Never writes the original document. */
(function(root){
'use strict';
const V5=typeof module!=='undefined'?require('./compat-v5.js'):root.ColorModelV5;
const copy=v=>JSON.parse(JSON.stringify(v));
function convert(data,bounds){
 const old=V5.validate(data);
 if((old.ranges||[]).length&&!bounds)throw Error('旧範囲の中心判定に必要なノード寸法がありません。元データを保持しました。');
 if(bounds)V5.setNodeBounds(old,bounds);
 const groups=new Map(),used=new Set([...old.nodes.map(n=>n.id),...(old.ranges||[]).map(r=>r.id)]);
 let serial=0;const uid=()=>{let id;do{id='migrated-'+(++serial);}while(used.has(id));used.add(id);return id;};
 for(const n of old.nodes.filter(n=>n.type==='base')){const sources=V5.collectLights(old,n),key=JSON.stringify({sources:sources.map(n=>n.id).sort(),backgrounds:sources.filter(n=>n.kind==='background').map(n=>n.id)});if(!groups.has(key))groups.set(key,{sources,bases:[]});groups.get(key).bases.push(n);}
 if(groups.size>100)throw Error('旧接続のグループが100個を超えます。元データを保持しました。');
 const nodes=[],ranges=[],taken=new Set(),names=new Set();let y=40,clones=0;
 const size=n=>bounds?.get(n.id)||{width:n.type==='base'?476:352,height:n.type==='base'?620:650};
 for(const group of groups.values()){
  const r={id:uid(),name:'',x:0,y:y-30,width:600,height:100};let x=30,maxHeight=0;
  const sourceIds=new Set(group.sources.map(n=>n.id));
  const previous=(old.ranges||[]).find(q=>!names.has(q.name)&&group.bases.every(n=>V5.rangeInfo(old,q.id)?.bases.some(v=>v.id===n.id))&&V5.rangeInfo(old,q.id)?.lights.length===sourceIds.size&&V5.rangeInfo(old,q.id).lights.every(n=>sourceIds.has(n.id)));
  r.name=previous?.name||'移行グループ'+(ranges.length+1);while(names.has(r.name))r.name=('移行グループ'+(ranges.length+1)+'・'+(++serial)).slice(0,60);names.add(r.name);
  const lightWidth=Math.max(0,...group.sources.map(n=>size(n).width)),baseWidth=Math.max(476,...group.bases.map(n=>size(n).width));
  const place=(items,left,cellWidth)=>{let top=y,height=0;items.forEach((original,i)=>{if(i&&i%2===0){top+=height+32;height=0;}const n=copy(original);if(taken.has(n.id)){n.id=uid();clones++;}taken.add(original.id);n.x=left+(i%2)*(cellWidth+32);n.y=top;nodes.push(n);const s=size(original);height=Math.max(height,s.height);maxHeight=Math.max(maxHeight,top-y+s.height);x=Math.max(x,n.x+s.width+30);});};
  place(group.sources,30,lightWidth);place(group.bases,group.sources.length?30+2*(lightWidth+32):30,baseWidth);
  r.width=Math.max(600,x);r.height=maxHeight+80;ranges.push(r);y+=r.height+100;
 }
 // Unused lights and all images remain available, parked outside every range.
 let x=30,rowHeight=0;for(const original of old.nodes.filter(n=>n.type!=='hub'&&!taken.has(n.id))){const n=copy(original),s=size(original);n.x=x;n.y=y;nodes.push(n);taken.add(n.id);rowHeight=Math.max(rowHeight,s.height);x+=s.width+32;if(x>4000){x=30;y+=rowHeight+60;rowHeight=0;}}
 if(nodes.length>1500||nodes.some(n=>Math.abs(n.x)>100000||Math.abs(n.y)>100000)||ranges.some(r=>r.width>100000||r.height>100000))throw Error('移行後のサイズが保存上限を超えます。元データを保持しました。');
 return {scene:{version:6,nodes,ranges,view:{x:20,y:20,scale:.5},exportScale:old.exportScale},report:{groups:ranges.length,clones,previousRanges:(old.ranges||[]).map(r=>r.name)}};
}
const api={convert};if(typeof module!=='undefined')module.exports=api;else root.RangeMigration=api;
})(globalThis);
