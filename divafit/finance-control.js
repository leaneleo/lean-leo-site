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
 const members=new Map(book.rows.filter(r=>r.kind==='member'&&r.person==='leonardo').map(r=>[r.id,r]));
 const clients=data.clients.map(c=>c.bucket==='leonardo'&&members.has(c.code)?{...c,member:members.get(c.code)}:c);
 const ids=new Set(clients.filter(c=>c.member?.barter||(c.bucket==='leandro'&&book.barter.includes(c.id))).map(c=>c.id));
 const entries=data.entries.map(r=>r.kind==='aula'&&ids.has(r.client_id)?{...r,cents:0,barter:true}:r);
 return {...data,clients,entries,book,barterIds:ids};
}

export const companyLabels={team:'Elisângela',mei:'Taxa do MEI (DAS)',ads:'Tráfego pago',gpt:'ChatGPT',claude:'Claude',other:'Outros'};
export function companySummary(book,period){
 const items=book.rows.filter(r=>r.kind==='company'&&r.month.startsWith(period));
 const sum=list=>list.reduce((s,r)=>s+r.cents,0);
 const confirmed=items.filter(r=>!r.pending);
 return {items,total:sum(confirmed),card:sum(confirmed.filter(r=>r.method==='card')),
  team:sum(confirmed.filter(r=>r.group==='team')),pending:sum(items.filter(r=>r.pending))};
}
// Normalized statement rows only. The user must verify the beneficiary.
export function pixCandidates(transactions,book){
 const seen=new Set();
 return transactions.filter(t=>{
  if(t.method!=='pix'||t.direction!=='out'||t.status!=='settled'||!t.id||seen.has(t.id)||!Number.isSafeInteger(t.cents)||t.cents<=0)return false;
  seen.add(t.id);
  return /^elisangela(?:\s|$)/i.test(String(t.recipient).trim().normalize('NFD').replace(/[\u0300-\u036f]/g,''));
 }).map(t=>({...t,matches:book.rows.filter(r=>r.kind==='company'&&r.group==='team'&&r.month===t.day.slice(0,7)&&r.cents===t.cents).map(r=>r.id)}));
}

export function personalView(book,who){
 return {...book,rows:book.rows.filter(r=>(r.person??'leandro')===who&&r.kind!=='company')};
}
export function household(book,month,sums){
 const parts={};
 for(const who of ['leandro','leonardo']){
  const b=personalView(book,who);
  const extra=b.rows.filter(r=>r.kind==='extra'&&r.month===month).reduce((n,r)=>n+r.cents,0);
  const home=costsAt(b,month).filter(r=>r.area==='Casa');
  parts[who]={income:sums[who]+extra,home};
 }
 const pension=book.rows.find(r=>r.kind==='pension'&&r.month===month)?.cents??null;
 return {parts,pension,income:parts.leandro.income+parts.leonardo.income+(pension??0)};
}
