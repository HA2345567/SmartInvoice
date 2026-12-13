export const csvImportSamples:Record<string,string>={
 Customers:'name,email,company,address,currency\nExample Customer,customer@example.com,Example Studio,123 Main Street,USD\n',
 Projects:'name,description,clientEmail,budget,currency\nWebsite,Website redesign,customer@example.com,2500,USD\n',
 Tasks:'title,projectId,status,priority\nReview homepage,REPLACE_WITH_PROJECT_ID,todo,normal\n',
 Expenses:'description,amount,date,currency,category,vendor,paymentMethod\nOffice supplies,25.50,2026-12-01,USD,Office,Example Vendor,Card\n',
 Invoices:'invoiceNumber,clientName,clientEmail,description,quantity,rate,date,dueDate,currency\nIMPORT-001,Example Customer,customer@example.com,Design services,2,125,2026-12-01,2026-12-31,USD\n',
};

/** Bounded CSV parser supporting BOM, CRLF, quoted commas/newlines and escaped quotes. */
export function parseCsv(source:string):string[][]{
 if(source.length>512*1024)throw new Error('CSV must be smaller than 512 KB.');
 const input=source.replace(/^\uFEFF/,''),rows:string[][]=[];
 let row:string[]=[],cell='',quoted=false,closed=false;
 const endCell=()=>{row.push(cell);cell='';closed=false;if(row.length>30)throw new Error('CSV has too many columns.');};
 const endRow=()=>{endCell();if(row.some(v=>v.trim()!==''))rows.push(row);row=[];if(rows.length>101)throw new Error('Import at most 100 records per file.');};
 for(let i=0;i<input.length;i++){
  const c=input[i];
  if(quoted){if(c==='"'){if(input[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=c;}
  else if(c===',')endCell();
  else if(c==='\r'||c==='\n'){if(c==='\r'&&input[i+1]==='\n')i++;endRow();}
  else if(c==='"'){if(cell||closed)throw new Error('Invalid quote in CSV field.');quoted=true;}
  else {if(closed)throw new Error('Unexpected characters after a quoted CSV field.');cell+=c;}
  if(cell.length>10000)throw new Error('CSV field is too long.');
 }
 if(quoted)throw new Error('Unclosed CSV quote.');
 if(cell||row.length||closed)endRow();
 if(rows.length<2)throw new Error('CSV needs a header and at least one record.');
 if(rows.some(r=>r.length!==rows[0].length))throw new Error('Every CSV record must have the same number of columns as the header.');
 const headers=rows[0].map(normalizeCsvHeader);
 if(headers.some(h=>!h)||new Set(headers).size!==headers.length)throw new Error('CSV headers must be nonempty and unique.');
 return rows;
}
export function normalizeCsvHeader(value:string){return value.trim().toLowerCase().replace(/[ _-]/g,'');}
