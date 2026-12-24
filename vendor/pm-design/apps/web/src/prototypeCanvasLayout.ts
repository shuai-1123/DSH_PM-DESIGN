import type {CanvasPage} from '../../shared/prototypeCanvas';
export function canvasPagePositions(pages:CanvasPage[],gap=24){
 const widths=[0,0,0],heights:number[]=[];
 pages.forEach((page,i)=>{widths[i%3]=Math.max(widths[i%3],page.platform==='mobile'?292:562);heights[Math.floor(i/3)]=Math.max(heights[Math.floor(i/3)]||0,page.platform==='mobile'?723:467);});
 return Object.fromEntries(pages.map((page,i)=>[page.id,{x:widths.slice(0,i%3).reduce((sum,w)=>sum+w+gap,0),y:heights.slice(0,Math.floor(i/3)).reduce((sum,h)=>sum+h+gap,0)}]));
}
export function latestGeneratingPage(pages:CanvasPage[]){
 return pages.filter(page=>page.status==='generating').sort((a,b)=>(b.startedAt||0)-(a.startedAt||0)||pages.indexOf(b)-pages.indexOf(a))[0];
}

export function focusedCanvasViewport(page:CanvasPage,position:{x:number;y:number},width:number,height:number){
 const w=page.platform==='mobile'?292:562,h=page.platform==='mobile'?723:467;
 const zoom=Math.max(.12,Math.min(1.8,(width-40)/w,(height-40)/h));
 return {x:(width-w*zoom)/2-position.x*zoom,y:(height-h*zoom)/2-position.y*zoom,zoom};
}
