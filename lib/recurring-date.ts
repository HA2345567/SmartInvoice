const cycles:Record<string,number>={monthly:1,quarterly:3,yearly:12,annual:12,annually:12};
export function advanceBillingDate(value:string,cycle:string):string{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))throw new RangeError('Invalid recurring billing date');
 const date=new Date(value+'T00:00:00.000Z');
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value)throw new RangeError('Invalid recurring billing date');
 const frequency=cycle.toLowerCase();
 if(frequency==='weekly'||frequency==='biweekly')date.setUTCDate(date.getUTCDate()+(frequency==='weekly'?7:14));
 else{
  const months=cycles[frequency];if(!months)throw new RangeError('Unsupported recurring billing cycle');
  const day=date.getUTCDate();date.setUTCDate(1);date.setUTCMonth(date.getUTCMonth()+months);
  const end=new Date(date);end.setUTCMonth(end.getUTCMonth()+1);end.setUTCDate(0);
  date.setUTCDate(Math.min(day,end.getUTCDate()));
 }
 return date.toISOString().slice(0,10);
}
