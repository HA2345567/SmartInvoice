'use client';

import { invoicePageSlices } from './invoice-pagination';

const PAPER_WIDTH=760;
const MIN_FIT_SCALE=0.78;

function copyPresentation(source:HTMLElement,target:HTMLElement,view:Window){
  const style=view.getComputedStyle(source);
  for(let index=0;index<style.length;index++){
    const property=style.item(index);
    target.style.setProperty(property,style.getPropertyValue(property));
  }
  target.style.setProperty('box-shadow','none','important');
  target.style.setProperty('outline','none','important');
  target.style.setProperty('overflow','visible','important');
}

/** Prepare only the cloned paper. Live form values, saved data and the editor stay untouched. */
export function prepareInvoicePaperForExport(paper:HTMLElement){
  const doc=paper.ownerDocument,view=doc.defaultView;
  if(!view)throw new Error('Invoice preview window is unavailable');
  paper.style.width=`${PAPER_WIDTH}px`;
  paper.style.maxWidth='none';paper.style.margin='0';paper.style.boxShadow='none';
  // Native fields can be horizontally scrolled to the end after mobile input.
  // Those editor offsets must not carry into the static document.
  paper.querySelectorAll<HTMLElement>('*').forEach(element=>{element.scrollLeft=0;element.scrollTop=0;});
  paper.querySelectorAll('[data-invoice-ui],[data-pdf-hide],datalist,input[type=file]').forEach(element=>element.remove());
  paper.querySelectorAll<HTMLButtonElement>('button').forEach(button=>{
    if(button.classList.contains('invoice-payment-trigger')||button.getAttribute('aria-label')==='Payment method'||button.classList.contains('invoice-business-logo')&&button.querySelector('img')){
      const display=doc.createElement('div');
      display.className=button.className;
      copyPresentation(button,display,view);
      display.innerHTML=button.innerHTML;
      display.querySelectorAll('.lucide-chevron-down,.lucide-pencil').forEach(element=>element.remove());
      button.replaceWith(display);
    }else button.remove();
  });
  paper.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('input,textarea,select').forEach(control=>{
    if(control.tagName==='INPUT'&&control.type==='date'&&control.closest('.invoice-date-value')){control.remove();return;}
    const display=doc.createElement('div');
    display.className=control.className;
    copyPresentation(control,display,view);
    let value=control.value;
    if(control.tagName==='SELECT')value=(control as HTMLSelectElement).selectedOptions[0]?.textContent||value;
    if(control.tagName==='INPUT'&&control.type==='date'&&value){const date=new Date(`${value}T12:00:00`);if(!Number.isNaN(date.getTime()))value=date.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});}
    display.textContent=value;
    display.style.setProperty('white-space','pre-wrap','important');
    display.style.setProperty('overflow-wrap','anywhere','important');
    display.style.setProperty('height','auto','important');
    // Editor textarea heights are viewport-dependent (and may stretch inside
    // grids). Let static text measure itself at the export paper width.
    display.style.setProperty('min-height','0','important');
    display.style.setProperty('max-height','none','important');
    display.style.setProperty('resize','none','important');
    display.style.setProperty('background','transparent','important');
    display.style.setProperty('text-indent','0','important');
    if(control.type==='number'){display.style.setProperty('white-space','nowrap','important');}
    if(control.getAttribute('aria-label')==='Document title')display.textContent=value.toUpperCase();
    control.replaceWith(display);
  });
  paper.querySelectorAll<HTMLElement>('.classic-items-scroll,.design-item-scroll').forEach(element=>{element.style.overflow='visible';});
  paper.querySelectorAll<HTMLElement>('.truncate').forEach(element=>{element.style.setProperty('overflow','visible','important');element.style.setProperty('text-overflow','clip','important');});
  // Fit large monetary values within their existing columns without changing
  // column sizes or the template's normal typography.
  paper.querySelectorAll<HTMLElement>('.invoice-total-row').forEach(row=>{
    const label=row.firstElementChild as HTMLElement|null;
    const amount=row.lastElementChild as HTMLElement|null;
    if(!label||!amount||label===amount)return;
    const available=row.clientWidth-label.getBoundingClientRect().width-(parseFloat(view.getComputedStyle(row).columnGap)||12);
    const measured=amount.getBoundingClientRect().width;
    if(available>0&&measured>available){amount.style.fontSize=`${parseFloat(view.getComputedStyle(amount).fontSize)*available/measured}px`;amount.style.minWidth='0';}
  });
  return paper;
}

export async function createSelectedInvoicePdf(paper:HTMLElement):Promise<Blob>{
  const [{default:html2canvas},{jsPDF}]=await Promise.all([import('html2canvas'),import('jspdf')]);
  await document.fonts.ready;
  await Promise.all(Array.from(paper.querySelectorAll('img')).map(async image=>{
    try {await image.decode();}catch{throw new Error('An invoice image could not be loaded. Re-upload the logo or cover and try again.');}
  }));
  // A separate paper copy prevents mobile breakpoints, focus, scroll and dialogs from leaking into the file.
  const host=document.createElement('div');
  host.className='dashboard-dark';
  host.dataset.invoiceExportHost='true';
  host.style.cssText='position:absolute;left:-20000px;top:0;width:760px;pointer-events:none;';
  const copy=paper.cloneNode(true) as HTMLElement;
  // html2canvas can omit external SVG images. Decode them with the browser
  // and give the export copy a bitmap of the exact same artwork.
  const originalImages=Array.from(paper.querySelectorAll('img'));
  const copiedImages=Array.from(copy.querySelectorAll('img'));
  for(let index=0;index<originalImages.length;index++){
    const image=originalImages[index];
    if(!/\.svg(?:\?|$)/i.test(image.currentSrc||image.src))continue;
    const raster=document.createElement('canvas');
    raster.width=Math.max(image.naturalWidth,image.clientWidth*3,1200);
    raster.height=Math.round(raster.width*(image.naturalHeight/image.naturalWidth||image.clientHeight/image.clientWidth));
    const context=raster.getContext('2d');
    if(!context)throw new Error('Invoice image conversion is unavailable');
    context.drawImage(image,0,0,raster.width,raster.height);
    copiedImages[index].removeAttribute('srcset');
    copiedImages[index].src=raster.toDataURL('image/png');
    await copiedImages[index].decode();
  }
  copy.dataset.invoiceExportPaper='true';
  copy.style.width=`${PAPER_WIDTH}px`;copy.style.maxWidth='none';
  host.append(copy);document.body.append(host);
  copy.querySelectorAll<HTMLElement>('*').forEach(element=>{element.scrollLeft=0;element.scrollTop=0;});
  let blocks:Array<{top:number;bottom:number}>=[],background='#ffffff';
  try{
    const canvas=await html2canvas(copy,{
      scale:2,useCORS:true,allowTaint:false,backgroundColor:null,logging:false,
      windowWidth:1280,windowHeight:1000,scrollX:0,scrollY:0,
      onclone:async clonedDocument=>{
        await clonedDocument.fonts.ready;
        const clonedPaper=clonedDocument.querySelector<HTMLElement>('[data-invoice-export-paper]');
        if(!clonedPaper)throw new Error('Selected invoice paper was not found');
        const clonedHost=clonedPaper.parentElement!;
        clonedHost.style.left='0';clonedHost.style.zIndex='2147483647';
        prepareInvoicePaperForExport(clonedPaper);
        const rect=clonedPaper.getBoundingClientRect();
        const view=clonedDocument.defaultView!;
        background=view.getComputedStyle(clonedPaper).backgroundColor||'#ffffff';
        blocks=Array.from(clonedPaper.querySelectorAll<HTMLElement>('tr,.design-totals,.classic-invoice-totals,.invoice-signature-section,.design-signature,.invoice-parties > section,.design-parties > section,.classic-invoice-parties > section,.design-document-footer > section,.classic-invoice-notes,.invoice-paper-content > section,.invoice-paper-content .group.grid')).map(element=>{
          const block=element.getBoundingClientRect();return {top:Math.max(0,block.top-rect.top),bottom:block.bottom-rect.top};
        });
      },
    });
    if(!canvas.width||!canvas.height)throw new Error('Invoice capture was empty');
    const pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});
    const width=pdf.internal.pageSize.getWidth(),height=pdf.internal.pageSize.getHeight();
    const cssHeight=canvas.height/(canvas.width/PAPER_WIDTH);
    // Fit typical invoices with a few items on one A4 page. Long invoices retain
    // the existing safe page breaks instead of shrinking their text excessively.
    const pageHeight=PAPER_WIDTH*height/width;
    const requiredScale=Math.min(1,pageHeight/cssHeight);
    const fitScale=requiredScale>=MIN_FIT_SCALE?requiredScale:1;
    const pages=invoicePageSlices(cssHeight,pageHeight/fitScale,blocks);
    const scale=canvas.width/PAPER_WIDTH;
    for(let index=0;index<pages.length;index++){
      const page=pages[index];if(index)pdf.addPage();
      const segment=document.createElement('canvas');segment.width=canvas.width;segment.height=Math.ceil(page.height*scale);
      const context=segment.getContext('2d');if(!context)throw new Error('PDF drawing context is unavailable');
      context.fillStyle=background;context.fillRect(0,0,segment.width,segment.height);
      context.drawImage(canvas,0,Math.round(page.top*scale),canvas.width,segment.height,0,0,segment.width,segment.height);
      // Fill unused A4 space in the selected template's own paper color.
      const rgb=background.match(/[\d.]+/g)?.map(Number);
      if(rgb&&rgb.length>=3)pdf.setFillColor(rgb[0],rgb[1],rgb[2]);else pdf.setFillColor(background);
      pdf.rect(0,0,width,height,'F');
      const imageWidth=width*fitScale;
      pdf.addImage(segment.toDataURL('image/png'),'PNG',(width-imageWidth)/2,0,imageWidth,segment.height/canvas.width*imageWidth,undefined,'FAST');
      segment.width=0;segment.height=0;
    }
    canvas.width=0;canvas.height=0;
    return pdf.output('blob');
  }finally{host.remove();}
}

export function downloadInvoicePdf(blob:Blob,filename:string){
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),60_000);
}
