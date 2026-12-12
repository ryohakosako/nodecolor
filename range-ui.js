/* World-space range editing. The rectangle never moves its member nodes. */
(function(root){
'use strict';
function create({getScene,point,startGesture,refresh,save,notify}){
 let active=false,draft=null,layer;const rangeNumbers=new WeakMap();
 const scene=()=>getScene(),ranges=()=>scene().ranges||(scene().ranges=[]);
 function ensure(){if(!layer){layer=document.createElement('div');layer.id='connection-ranges';document.querySelector('#world').prepend(layer);}return layer;}
 function arm(value){active=value;document.body.classList.toggle('range-create-mode',active);const b=document.querySelector('#add-range');if(b)b.setAttribute('aria-pressed',String(active));const status=document.querySelector('#connection-status');if(status)status.textContent=active?'キャンバスをドラッグして接続範囲を作成（Escで中止）':'';}
 function add(){if(ranges().length>=100){notify('接続範囲は100個までです。');return;}arm(!active);}
 function style(card,r){Object.assign(card.style,{left:r.x+'px',top:r.y+'px',width:r.width+'px',height:r.height+'px'});}
 function render(){const parent=ensure();parent.replaceChildren();for(const r of [...ranges(),...(draft?[draft]:[])]){
  const card=document.createElement('section');card.className='connection-range'+(r===draft?' range-draft':'');card.dataset.rangeId=r.id;card.setAttribute('aria-label',r.name);style(card,r);
  const title=document.createElement('div');title.className='range-title';
  const name=document.createElement('span');name.className='range-name';name.textContent=r.name;name.tabIndex=0;name.title='ダブルクリックまたはEnterで名前を編集';
  const edit=()=>{if(title.querySelector('input'))return;const input=document.createElement('input');input.className='range-name-input';input.value=r.name;input.maxLength=60;input.setAttribute('aria-label','接続範囲の名前');name.replaceWith(input);input.focus();input.select();let done=false;const finish=commit=>{if(done)return;done=true;if(commit){r.name=input.value.trim()||r.name;refresh(false,true);save();}render();};input.onpointerdown=e=>e.stopPropagation();input.ondblclick=e=>e.stopPropagation();input.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();finish(true);}if(e.key==='Escape'){e.preventDefault();finish(false);}};input.onblur=()=>finish(true);};
  name.onpointerdown=e=>e.stopPropagation();name.ondblclick=e=>{e.stopPropagation();edit();};name.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();edit();}};
  const remove=document.createElement('button');remove.type='button';remove.className='range-delete';remove.textContent='×';remove.setAttribute('aria-label',r.name+'を削除');remove.onclick=()=>{ColorModel.removeRange(scene(),r.id);refresh(true,true);save();};
  const begin=e=>{if(e.target.closest('input,button')||active||r===draft)return;e.stopPropagation();startGesture(e,{kind:'range-move',range:r,x:r.x,y:r.y});};
  const grip=document.createElement('span');grip.className='range-move-grip';grip.textContent='⠿';grip.title='ドラッグで範囲だけ移動';title.onpointerdown=begin;title.append(grip,name,remove);card.append(title);
  for(const edge of ['n','s','e','w']){const rail=document.createElement('div');rail.className='range-rail range-rail-'+edge;rail.onpointerdown=begin;card.append(rail);}
  for(const corner of ['nw','ne','sw','se']){const handle=document.createElement('button');handle.type='button';handle.className='range-handle range-handle-'+corner;handle.setAttribute('aria-label',r.name+'の'+({nw:'左上',ne:'右上',sw:'左下',se:'右下'}[corner])+'でサイズ変更');handle.onpointerdown=e=>{if(active)return;e.stopPropagation();startGesture(e,{kind:'range-resize',range:r,corner,original:{x:r.x,y:r.y,width:r.width,height:r.height}});};card.append(handle);}
  const status=document.createElement('div');status.className='range-status';status.textContent='照明 → 固有色（自動）';card.append(status);parent.append(card);
 }update();}
 function down(e){if(!active||e.button!==0)return false;e.stopPropagation();const p=point(e.clientX,e.clientY),names=new Set(ranges().map(r=>r.name));let i=Math.max(ranges().length+1,rangeNumbers.get(scene())||1);while(names.has('接続範囲'+i))i++;rangeNumbers.set(scene(),i+1);draft={id:crypto.randomUUID(),name:'接続範囲'+i,x:p.x,y:p.y,width:0,height:0};startGesture(e,{kind:'range-create',origin:p});render();return true;}
 function move(g,e){const dx=(e.clientX-g.startX)/scene().view.scale,dy=(e.clientY-g.startY)/scene().view.scale;
  if(g.kind==='range-create'){const p=point(e.clientX,e.clientY);draft.x=Math.min(g.origin.x,p.x);draft.y=Math.min(g.origin.y,p.y);draft.width=Math.abs(p.x-g.origin.x);draft.height=Math.abs(p.y-g.origin.y);}
  else if(g.kind==='range-move'){g.range.x=Math.max(-100000,Math.min(100000,g.x+dx));g.range.y=Math.max(-100000,Math.min(100000,g.y+dy));}
  else if(g.kind==='range-resize'){const a=g.original,right=a.x+a.width,bottom=a.y+a.height;let x=a.x,y=a.y,w=a.width,h=a.height;if(g.corner.includes('w')){x=Math.max(-100000,Math.min(right-40,a.x+dx));w=right-x;}else w=Math.max(40,Math.min(100000,a.width+dx));if(g.corner.includes('n')){y=Math.max(-100000,Math.min(bottom-40,a.y+dy));h=bottom-y;}else h=Math.max(40,Math.min(100000,a.height+dy));Object.assign(g.range,{x,y,width:Math.min(100000,w),height:Math.min(100000,h)});}
  else return false;
  if(g.kind==='range-create')render();else{const card=ensure().querySelector('[data-range-id="'+CSS.escape(g.range.id)+'"]');if(card)style(card,g.range);refresh(false);}return true;
 }
 function finish(g){if(g.kind==='range-create'){if(draft&&draft.width>=40&&draft.height>=40&&draft.width<=100000&&draft.height<=100000&&Math.abs(draft.x)<=100000&&Math.abs(draft.y)<=100000){try{ColorModel.addRange(scene(),draft);}catch(error){notify(error.message);}}else notify('40×40以上の接続範囲を描いてください。');draft=null;arm(false);refresh(true,true);save();return true;}if(g.kind.startsWith('range-')){refresh(false);save();return true;}return false;}
 function update(){for(const r of ranges()){const card=ensure().querySelector('[data-range-id="'+CSS.escape(r.id)+'"]'),info=ColorModel.rangeInfo(scene(),r.id);if(card&&info)card.querySelector('.range-status').textContent='照明 '+info.lights.length+' → 固有色 '+info.bases.length+'（中心で判定）';}}
 function cancel(){draft=null;arm(false);render();}
 return {render,update,add,down,move,finish,cancel,get active(){return active;}};
}
root.ConnectionRangeUI={create};
})(globalThis);
