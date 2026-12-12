/* Paint all nodes and ranges into a standalone PNG, independent of viewport. */
(function(root){
'use strict';
function measure(scene,{cardFor,scale:requested=1}){
 if(!scene.nodes.length&&!(scene.ranges||[]).length)throw Error('保存するノードや接続範囲がありません。');

 const cards=scene.nodes.map(n=>({node:n,card:cardFor(n.id)}));
 const ranges=scene.ranges||[],minX=Math.min(...cards.map(c=>c.node.x),...ranges.map(r=>r.x-8))-35,minY=Math.min(...cards.map(c=>c.node.y),...ranges.map(r=>r.y-20))-35,maxX=Math.max(...cards.map(c=>c.node.x+c.card.offsetWidth),...ranges.map(r=>r.x+r.width+8))+35,maxY=Math.max(...cards.map(c=>c.node.y+c.card.offsetHeight),...ranges.map(r=>r.y+r.height+8))+35,w=maxX-minX,h=maxY-minY;
 if(w>60000||h>60000)throw Error('ノードが離れすぎています。近くに配置してから保存してください。');
 if(!Number.isFinite(requested)||requested<.25||requested>4)throw Error('倍率は0.25〜4にしてください。');const scale=Math.min(requested,8192/Math.max(w,h),Math.sqrt(24000000/(w*h)));return {cards,minX,minY,w,h,scale,width:Math.ceil(w*scale),height:Math.ceil(h*scale)};
}
async function createCanvas(scene,options){await document.fonts.ready;const {cardFor}=options,{cards,minX,minY,w,h,scale,width,height}=measure(scene,options),canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d');ctx.scale(scale,scale);ctx.translate(-minX,-minY);ctx.fillStyle='#17191e';ctx.fillRect(minX,minY,w,h);
 for(const r of scene.ranges||[]){ctx.save();ctx.strokeStyle='#79bdb3';ctx.fillStyle='#5ca69809';ctx.lineWidth=2;ctx.setLineDash([8,6]);ctx.beginPath();ctx.roundRect(r.x,r.y,r.width,r.height,8);ctx.fill();ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#20332f';const labelWidth=Math.min(r.width-28,Math.max(20,r.name.length*14+16));ctx.fillRect(r.x+14,r.y-17,labelWidth,34);ctx.beginPath();ctx.rect(r.x+14,r.y-17,labelWidth,34);ctx.clip();ctx.font='14px "Yu Gothic UI", sans-serif';ctx.textBaseline='middle';ctx.fillStyle='#dcf3ec';ctx.fillText(r.name,r.x+22,r.y);ctx.restore();}
 for(const {node,card}of cards){
  const rect=card.getBoundingClientRect(),unit=scene.view.scale;ctx.fillStyle='#24272f';ctx.strokeStyle=getComputedStyle(card).borderTopColor||'#474d5d';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(node.x,node.y,card.offsetWidth,card.offsetHeight,10);ctx.fill();ctx.stroke();
  for(const element of card.querySelectorAll('*')){
   if(!element.getClientRects().length||element.hidden)continue;const style=getComputedStyle(element);if(style.display==='none'||style.visibility==='hidden')continue;
   const r=element.getBoundingClientRect(),x=node.x+(r.left-rect.left)/unit,y=node.y+(r.top-rect.top)/unit,width=r.width/unit,height=r.height/unit;
   if(width<=0||height<=0)continue;
   if(element.tagName==='CANVAS'){ctx.drawImage(element,x,y,width,height);continue;}
   if(element.classList.contains('node-header')||['BUTTON','INPUT','SELECT'].includes(element.tagName)){
    ctx.fillStyle=style.backgroundColor==='rgba(0, 0, 0, 0)'?'#24272f':style.backgroundColor;
    if(element.type==='color')ctx.fillStyle=element.value;
    ctx.fillRect(x,y,width,height);
   }
   if(element.type==='checkbox'){ctx.strokeStyle=style.color;ctx.strokeRect(x+1,y+1,width-2,height-2);if(element.checked){ctx.fillStyle=style.accentColor;ctx.fillRect(x+4,y+4,width-8,height-8);}continue;}
   if(element.type==='range'){
    const t=(Number(element.value)-Number(element.min))/(Number(element.max)-Number(element.min));ctx.fillStyle='#484e5c';ctx.fillRect(x,y+height/2-2,width,4);ctx.fillStyle=style.accentColor;ctx.fillRect(x,y+height/2-2,width*t,4);continue;
   }
   if(element.type==='color'||element.type==='file')continue;
   let text='';if(['INPUT','SELECT'].includes(element.tagName))text=element.tagName==='SELECT'?element.selectedOptions[0]?.textContent:element.value;
   else if(element.childElementCount===0)text=element.textContent.trim();
   if(!text)continue;ctx.save();ctx.beginPath();ctx.rect(x,y,width,height);ctx.clip();ctx.fillStyle=style.color;ctx.font=style.font||'12px sans-serif';ctx.textBaseline='middle';const padding=parseFloat(style.paddingLeft)||0;ctx.fillText(text,x+padding,y+height/2,Math.max(1,width-padding*2));ctx.restore();
  }
 }
 return canvas;
}
root.SceneExporter={createCanvas,measure};
})(globalThis);
