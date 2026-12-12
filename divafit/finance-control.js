// All amounts are integer cents. A revision applies from its month onward.
export function costsAt(book,month){
 const active=new Map();
 for(const row of [...book.rows].filter(r=>r.month<=month&&r.kind==='cost').sort((a,b)=>a.month.localeCompare(b.month))){
   if(row.month===month||row.mode==='fixed') active.set(row.id,row);
   else active.delete(row.id);
 }
 return [...active.values()];
}
export function positions(book,year){
 const assets=new Map();
 for(const r of book.rows.filter(x=>x.kind==='asset'&&x.month.slice(0,4)<=String(year)).sort((a,b)=>a.month.localeCompare(b.month)))assets.set(r.id,r);
 return [...assets.values()];
}
export function controlYear(book,year){
 const monthly=Array.from({length:12},(_,i)=>{
  const month=year+'-'+String(i+1).padStart(2,'0');
  const costs=costsAt(book,month).reduce((n,r)=>n+r.cents,0);
  const extra=book.rows.filter(r=>r.month===month&&r.kind==='extra').reduce((n,r)=>n+r.cents,0);
  return {month,costs,extra};
 });
 return {monthly,costs:monthly.reduce((n,m)=>n+m.costs,0),extra:monthly.reduce((n,m)=>n+m.extra,0)};
}
export function applyBook(data,book){
 const ids=new Set(data.clients.filter(c=>c.bucket==='leandro'&&book.barter.includes(c.id)).map(c=>c.id));
 const entries=data.entries.map(r=>r.bucket==='leandro'&&r.kind==='aula'&&ids.has(r.client_id)?{...r,cents:0,barter:true}:r);
 return {...data,entries,book,barterIds:ids};
}
