/*
 * Cart navigation in course metres. The driver steers. Routes only provide
 * waypoints. The same clearances protect the cart during manual driving.
 */
(() => {
  'use strict';
  const {min,max,abs,hypot,sin,cos,PI,floor,round,ceil}=Math;
  const distance=(a,b)=>hypot(a.x-b.x,a.d-b.d);
  const position=(a,b,t)=>({x:a.x+(b.x-a.x)*t,d:a.d+(b.d-a.d)*t});
  const treeCache=new WeakMap();
  function obstacles(h){
    const trees=h.trees;
    if(!trees?.length)return null;
    if(treeCache.has(trees))return treeCache.get(trees);
    const cells=new Map();
    for(const tree of trees){
      if(tree.type>=2)continue;
      // The collision radius follows the tapered trunk at vehicle height.
      const {x,d}=tree,r=1.02+.00925*tree.ht;
      for(let i=floor((x-3)/6);i<=floor((x+3)/6);i++){
        for(let j=floor((d-3)/6);j<=floor((d+3)/6);j++){
          const key=i*4096+j;
          if(!cells.has(key))cells.set(key,[]);
          cells.get(key).push({x,d,r});
        }
      }
    }
    treeCache.set(trees,cells);
    return cells;
  }
  function free(h,grid,x,d,pad=0){
    if(d< -18||d>h.length+44||abs(x-h.center(d))>59||!Number.isFinite(x+d))return false;
    let onDeck=false;
    for(const b of h.bridges){
      const offset=abs(x-b.x),half=b.width*.5;
      const along=min(d-b.start,b.end-d);
      if(along>=-1.19-pad*4&&offset<half+1.05+pad){
        if(offset>half-1.23-pad) return false;
        onDeck=along>=0&&h.deck(x,d)!=null;
      }
    }
    if(!onDeck&&h.ponds.length&&h.water(x,d)<1.02+pad)return false;
    const trunks=grid?.get(floor(x/6)*4096+floor(d/6));
    if(trunks)for(const t of trunks){
      if((x-t.x)**2+(d-t.d)**2<(t.r+pad)**2)return false;
    }
    return true;
  }
  function canDrive(h,x,d){return free(h,obstacles(h),x,d);}
  const disconnected=(h,g,a,b,pad)=>{
    const count=ceil(distance(a,b)/(pad>.4?.78:.34));
    for(let i=1;i<count;i++){
      const t=i/count;
      if(!free(h,g,a.x+(b.x-a.x)*t,a.d+(b.d-a.d)*t,pad))return true;
    }
    return false;
  };
  function parking(h,g,spot,toward,pad){
    if(free(h,g,spot.x,spot.d,pad))return {x:spot.x,d:spot.d};
    const heading=Math.atan2(toward.x-spot.x,toward.d-spot.d);
    for(let i=1;i<=38;i++){
      const r=i*.25;
      for(let k=0;k<32;k++){
        const a=heading+PI*(k%2?1:-1)*ceil(k/2)/16;
        const x=spot.x+sin(a)*r,d=spot.d+cos(a)*r;
        if(free(h,g,x,d,pad))return {x,d};
      }
    }
    return null;
  }
  // Weighted A* with eight neighbours. Put a column exactly down the centre
  // of the bridge, so a valid crossing is preserved even on the sparse grid.
  function path(h,g,start,end,pad,step){
    if(!disconnected(h,g,start,end,pad))return [start,end];
    const anchor=h.bridges[0]?.x??0,heap=[],nodes=new Map();
    function visit(i,j){
      const key=i*4096+j;
      if(nodes.has(key))return nodes.get(key);
      const x=anchor+i*step,d=j*step;
      const cell=free(h,g,x,d,pad)?{x,d,i,j,cost:Infinity,closed:false,remain:hypot(x-end.x,d-end.d)}:null;
      nodes.set(key,cell);return cell;
    }
    function offer(node,parent,cost){
      if(cost>=node.cost)return;
      node.cost=cost;node.parent=parent;
      const priority=cost+1.12*node.remain;
      let i=heap.length;
      while(i>0){
        const p=(i-1)>>1;
        if(heap[p].priority<=priority)break;
        heap[i]=heap[p];i=p;
      }
      heap[i]={node,priority};
    }
    function pop(){
      const v=heap[0].node,last=heap.pop();
      if(heap.length){
        let i=0;
        while(i*2+1<heap.length){
          let k=i*2+1;
          if(k+1<heap.length&&heap[k+1].priority<heap[k].priority)k++;
          if(heap[k].priority>=last.priority)break;
          heap[i]=heap[k];i=k;
        }
        heap[i]=last;
      }
      return v;
    }
    const ci=round((start.x-anchor)/step),cj=round(start.d/step);
    for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){
      const next=visit(i,j);
      if(next&&!disconnected(h,g,start,next,pad))offer(next,start,distance(start,next));
    }
    while(heap.length){
      const v=pop();
      if(v.closed)continue;
      v.closed=true;
      if(v.remain<=4.2*step&&!disconnected(h,g,v,end,pad)){
        const result=[end];
        for(let p=v;p;p=p.parent)result.push({x:p.x,d:p.d});
        return result.reverse();
      }
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        const n=visit(v.i+i,v.j+j);
        if(!n||n.closed)continue;
        const nextCost=v.cost+step*(i&&j?Math.SQRT2:1);
        if(nextCost>=n.cost||disconnected(h,g,v,n,pad))continue;
        const lie=h.lie(n.x,n.d);
        offer(n,v,nextCost+step*(lie==='sand'?.85:lie==='rough'?.12:0));
      }
    }
    return null;
  }
  // Remove grid steps in open ground, then cut corners while preserving
  // clearance. Leave long, straight segments through the bridge approaches.
  function smooth(h,g,raw,pad){
    const result=[raw[0]];
    for(let i=0;i<raw.length-1;){
      let j=raw.length-1;
      while(j>i+1&&disconnected(h,g,raw[i],raw[j],pad))j--;
      result.push(raw[j]);i=j;
    }
    const out=[];
    for(let i=1;i<result.length-1;i++){
      const a=result[i-1],b=result[i],c=result[i+1];
      const before=distance(a,b),after=distance(b,c);
      const step=min(5,.37*before,.37*after);
      if(step>1.8){
        const p=position(b,a,step/before),q=position(b,c,step/after);
        if(!disconnected(h,g,p,q,max(.12,pad*.49))){
          out.push(p,q);continue;
        }
      }
      if(before>.03&&after>.03)out.push(b);
    }
    out.push(result.at(-1));return out;
  }
  function cartRoute(h,start,dest){
    const g=obstacles(h);
    let best=null,miss=Infinity;
    for(const [pad,step] of [[.78,2],[.31,1.5],[.065,.8]]){
      const a=parking(h,g,start,dest,pad),b=parking(h,g,dest,start,pad);
      if(!a||!b)continue;
      if(canDrive(h,start.x,start.d)&&disconnected(h,g,start,a,0))continue;
      const route=path(h,g,a,b,pad,step);
      if(!route)continue;
      const out=smooth(h,g,route,pad);
      if(distance(start,a)>.005)out.unshift(a);
      if(distance(dest,b)>.005&&free(h,g,dest.x,dest.d)&&!disconnected(h,g,b,dest,0)){
        out.push({x:dest.x,d:dest.d});
      }
      const gap=distance(dest,out.at(-1));
      if(gap<=2.75)return out;
      if(gap<miss){best=out;miss=gap;}
    }
    if(best)return best;
    // A disconnected pocket is safer to stop at than to route across water.
    const stop=parking(h,g,start,dest,0);
    return stop?[stop]:[];
  }
  window.canDrive=canDrive;
  window.cartRoute=cartRoute;
})();
