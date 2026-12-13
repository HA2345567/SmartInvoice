export type InvoiceBlock = { top:number; bottom:number };

/** Cut at a gap before a row/total rather than through its text. Oversize blocks may span pages. */
export function invoicePageSlices(height:number,pageHeight:number,blocks:InvoiceBlock[]): Array<{top:number;height:number}> {
  if(!Number.isFinite(height)||!Number.isFinite(pageHeight)||height<=0||pageHeight<=0)throw new Error('Invalid invoice page dimensions');
  const slices:Array<{top:number;height:number}>=[];
  let top=0;
  while(top<height){
    let end=Math.min(height,top+pageHeight);
    if(end<height){
      // Moving one boundary can intersect a parent block, so repeat until stable.
      for(let attempt=0;attempt<blocks.length+1;attempt++){
        const crossing=blocks.filter(block=>block.bottom-block.top<=pageHeight&&block.top>top+1&&block.top<end&&block.bottom>end);
        if(!crossing.length)break;
        end=Math.min(...crossing.map(block=>block.top));
      }
    }
    if(end<=top)end=Math.min(height,top+pageHeight);
    slices.push({top,height:end-top});top=end;
  }
  return slices;
}
