import {household} from './finance-control.js';
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
const valid=n=>Number.isSafeInteger(n)&&n>=0;
export const FINANCE_NAMES={divafit:'Le&LeoFit',leandro:'Personal Leandro Romacheli',leonardo:'Personal Leonardo Landim',familia:'Família'};
export const ONLINE_REPORT_LABEL='Faturamento Le&LeoFit';
export const EXPENSE_CATEGORIES=['Moradia','Mercado','Contas da casa','Transporte','Saúde','Educação','Lazer','Cartão de crédito','Equipe (Elisângela)','Ferramentas e sistemas','Impostos e taxas','Outros'];
const isReport=e=>e.kind==='recebimento'&&e.source?.rotulo===ONLINE_REPORT_LABEL;
export function reportCoverageEnd(entries){let end='';for(const e of entries??[])if(isReport(e)&&!e.archived&&e.status!=='cancelado'&&(e.source?.cobertura_fim??'')>end)end=e.source.cobertura_fim;return end;}
export const MONTHS=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
export function faturamento(data,payments,period){
 const lessons=(data.book?.rows??[]).filter(r=>r.kind==='lesson'&&r.person==='leonardo');
 const imported=new Set(lessons.map(r=>r.month));
 const reports=(data.entries??[]).filter(e=>!(e.bucket==='leonardo'&&imported.has(e.day?.slice(0,7)))&&e.kind==='recebimento'&&e.source?.type==='personal_monthly_revenue'&&['leandro','leonardo'].includes(e.bucket)&&!e.archived&&e.status==='confirmado'&&valid(e.cents)&&e.source?.month===e.day?.slice(0,7));
 const closed=new Set();
 for(const r of data.book?.rows??[]){
  if(r.kind!=='reconciled'||!r.month.startsWith(period)||closed.has(r.month))continue;
  closed.add(r.month);
 }
 const coveredPersonal=new Set(reports.map(e=>e.bucket+'|'+e.source.month));
 const sums={divafit:0,leandro:0,leonardo:0},counts={leandro:0,leonardo:0},pending={leandro:0,leonardo:0};
 for(const e of data.entries??[]){if(e.duplicate||e.kind!=='aula'||e.archived||e.status==='cancelado'||!e.day?.startsWith(period)||!(e.bucket in counts))continue;
  if(e.bucket==='leandro'&&closed.has(e.day.slice(0,7)))continue;
  if(e.status!=='confirmado'||!valid(e.cents)){pending[e.bucket]++;continue;}if(!coveredPersonal.has(e.bucket+'|'+e.day.slice(0,7)))sums[e.bucket]+=e.cents;counts[e.bucket]+=e.quantity;
 }
 for(const r of lessons){
  if(!r.month.startsWith(period))continue;
  if(r.reason||!valid(r.cents)||!valid(r.count)||!valid(r.rate)||r.rate*r.count!==r.cents){pending.leonardo++;continue;}
  sums.leonardo+=r.cents;counts.leonardo+=r.count;
 }
 for(const m of closed){
  const r=data.book.rows.find(x=>x.kind==='reconciled'&&x.month===m);
  sums.leandro+=r.cents;counts.leandro+=r.count;
 }
 for(const e of reports)if(e.day.startsWith(period)&&!(e.bucket==='leandro'&&closed.has(e.day.slice(0,7))))sums[e.bucket]+=e.cents;
 // Relatórios mensais da InfinitePay (consultoria online): contam como Le&LeoFit.
 for(const e of data.entries??[]){if(!isReport(e)||e.archived||e.status!=='confirmado'||!e.day?.startsWith(period)||!valid(e.cents))continue;sums.divafit+=e.cents;}
 // Pagamentos dentro do período já coberto por relatório não são somados outra vez.
 const covered=reportCoverageEnd(data.entries);
 const seen=new Set();for(const p of payments??[]){if(seen.has(p.id)||p.archived||p.status!=='Pago'||!p.paid_on?.startsWith(period)||(covered&&p.paid_on<=covered))continue;seen.add(p.id);
 const cents=p.import_data?.principal_cents??(p.amount===null||p.amount===''?null:Math.round(Number(p.amount)*100));if(valid(cents))sums.divafit+=cents;}
 return {sums,counts,pending,total:Object.values(sums).reduce((a,b)=>a+b,0)};
}
export function annualRevenueToDate(data,payments,year,asOf){
 return faturamento({...data,entries:(data.entries??[]).filter(e=>e.day&&e.day<=asOf)},(payments??[]).filter(p=>p.paid_on&&p.paid_on<=asOf),String(year));
}
export function annualSeries(data,payments,year){return MONTHS.map((name,i)=>{const period=year+'-'+String(i+1).padStart(2,'0');return {name,period,...faturamento(data,payments,period)};});}
export function rateFor(rates,id,day){return rates.filter(r=>r.client_id===id&&r.starts_on<=day).sort((a,b)=>b.starts_on.localeCompare(a.starts_on))[0]?.cents??null;}
export function saudacao(now=new Date()){const h=Number(new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',hourCycle:'h23'}).format(now));return h>=5&&h<12?'Bom dia':h>=12&&h<18?'Boa tarde':'Boa noite';}
function trainingDays(rows,label='Dias das sessões'){
 const days=[...new Set(rows.filter(r=>r.quantity>0&&!r.unresolved).flatMap(r=>r.days??[]))]
  .filter(n=>Number.isInteger(n)&&n>=1&&n<=31).sort((a,b)=>a-b);
 return days.length?'\n'+label+': '+days.map(n=>String(n).padStart(2,'0')).join(' - '):'';
}
export function closingDetails(snapshot){
 if(snapshot.format_version!==2)return {text:'Atualize o fechamento para conferir os participantes das aulas.',unresolved:true};
 if(snapshot.recipient_only&&snapshot.contact&&snapshot.rows?.length){
  const rows=snapshot.rows.map(r=>({...r,people:[{code:'recipient',name:snapshot.contact,recipient:true}]}));
  return closingDetails({...snapshot,recipient_only:false,rows});
 }
 const rows=snapshot.rows??[],lines=[],compact=[],count=n=>`${n} ${n===1?'aula':'aulas'}`;
 if(rows.length&&rows.every(r=>!r.service&&!r.unresolved&&r.people?.length===1&&r.people[0].code===rows[0].people?.[0]?.code)){const quantity=rows.reduce((sum,r)=>sum+(r.quantity??0),0);return {text:quantity?`${rows[0].people[0].name} teve ${count(quantity)}.`+trainingDays(rows):'',unresolved:false};}
 let unresolved=false;
 const join=names=>names.length<3?names.join(' e '):names.slice(0,-1).join(', ')+' e '+names.at(-1);
 for(const row of rows){
  const quantity=row.quantity??0;
  if(row.unresolved||(!row.service&&!row.people?.length)){unresolved=true;lines.push(`${count(quantity)} com participantes a conferir.`);continue;}
  if(row.service){if(quantity)lines.push(`${row.label}: ${count(quantity)}.`);continue;}
  if(!quantity)continue;
  const people=[...row.people].sort((a,b)=>Number(Boolean(b.recipient))-Number(Boolean(a.recipient))||a.name.localeCompare(b.name,'pt-BR'));
  if(snapshot.compact_person&&people.some(p=>p.code===snapshot.compact_person)){compact.push({...row,people});continue;}
  const names=people.map(p=>p.recipient?'você':p.name),subject=join(names).replace(/^você/,'Você');
  if(people.length===1){const gender=people[0].gender,mode=gender==='f'?'sozinha':gender==='m'?'sozinho':'individualmente';lines.push(`${subject} treinou ${mode} em ${count(quantity)}.`);}
  else{const mode=people.every(p=>p.gender==='f')?'juntas':people.every(p=>['f','m'].includes(p.gender))?'juntos':people.length===2?'em dupla':people.length===3?'em trio':'em grupo';lines.push(`${subject} treinaram ${mode} em ${count(quantity)}.`);}
 }
 if(compact.length){
  const person=compact[0].people.find(p=>p.code===snapshot.compact_person),bySize=new Map();
  for(const row of compact)bySize.set(row.people.length,(bySize.get(row.people.length)||0)+row.quantity);
  const segments=[...bySize].sort(([a],[b])=>a-b).map(([size,quantity])=>`${size===1?(person.gender==='f'?'sozinha':person.gender==='m'?'sozinho':'individualmente'):size===2?'em dupla':size===3?'em trio':'em grupo'} em ${count(quantity)}`);
  lines.unshift(`${person.name} treinou ${join(segments)}.`);
 }
 return {text:lines.join('\n')+trainingDays(rows),unresolved};
}
export function closingText(closing,now=new Date()){
 const s=closing.snapshot,month=Number(closing.month.slice(5,7))-1;
 const money=n=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n/100);
 const vars={saudacao:saudacao(now),tratamento:s.address||s.contact,mes:MONTHS[month].toLocaleUpperCase('pt-BR'),ano:closing.month.slice(0,4),detalhes:closingDetails(s).text,valor:money(s.total_cents),despedida:s.closing||''};
 return String(s.template||'{saudacao} {tratamento}\n*FECHAMENTO {mes} - {ano}*\n{detalhes}\nTotal: {valor}\n{despedida}').replace(/\\+n/g,'\n').replace(/\{saudacao\}\s+\{tratamento\}/,'{saudacao}, {tratamento}.').replace(/\{([a-z_]+)\}/g,(all,key)=>vars[key]??all).trim();
}
export function parseClassNames(text,clients,bucket){
 let s=normalize(text).replace(/^[\s]*(hoje|ontem)\s+/,'').replace(/\s+trein(?:ou|aram)(?:\s+com\s+(?:leandro|leonardo))?[.!]?$/,'').trim();
 if(!s||s.length>1000)throw Error('Informe quem treinou.');
 const parts=s.split(/\s*,\s*|\s+e\s+/).filter(Boolean);if(parts.length>20)throw Error('Registre no máximo 20 pessoas por vez.');
 const ids=new Set(),result=[];for(let name of parts){if(name==='alexander')name='alexsander';const matches=clients.filter(c=>c.bucket===bucket&&!c.archived&&(normalize(c.name)===name||normalize(c.code)===name));
  if(matches.length!==1)throw Error('Confira o nome “'+name+'” na aba Alunos e valores.');if(ids.has(matches[0].id))throw Error('Uma pessoa foi informada duas vezes.');ids.add(matches[0].id);result.push(matches[0]);}
 return result;
}
export function weekDays(day,length=5){const d=new Date(day+'T12:00:00Z'),dow=d.getUTCDay();d.setUTCDate(d.getUTCDate()-(dow===0?6:dow-1));return Array.from({length},(_,i)=>{const v=new Date(d);v.setUTCDate(v.getUTCDate()+i);return v.toISOString().slice(0,10);});}
export function shiftDay(day,n){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
export function activePersonal(data,bucket,day){const start=shiftDay(day,-90),ids=new Set();for(const e of data.entries??[]){if(e.bucket!==bucket||e.kind!=='aula'||e.status!=='confirmado'||e.day<start||e.day>day)continue;const members=e.source?.participants?.length?e.source.participants:[e.client_id];members.forEach(id=>ids.add(id));}return ids.size;}
export function onlineActivity(payments,month){
 const first=new Map();for(const p of payments){if(p.status!=='Pago'||!p.paid_on||p.archived)continue;for(const id of p.student_ids??[])if(!first.has(id)||p.paid_on<first.get(id))first.set(id,p.paid_on);}
 const fresh=new Set();let renewals=0;for(const p of payments){if(p.status!=='Pago'||!p.paid_on?.startsWith(month)||p.archived)continue;let renewed=false;for(const id of p.student_ids??[]){if(first.get(id)===p.paid_on)fresh.add(id);else renewed=true;}if(renewed)renewals++;}return {fresh:fresh.size,renewals};
}

// Cadastros de cobrança e modalidades não representam um status de pessoa ativa.
export function calculatorPeople(data,contacts,bucket,all=false){
 const clients=(data.clients??[]).filter(c=>c.bucket===bucket&&!c.archived);
 const confirmed=contacts.filter(c=>c.bucket===bucket&&c.source?.calculator?.active===true&&c.source.calculator.kind==='pessoa');
 const codes=new Set(confirmed.length?confirmed.flatMap(c=>c.source.calculator.people):contacts.filter(c=>c.bucket===bucket).flatMap(c=>[c.name,...c.client_codes]));
 return clients.filter(c=>{
  if(bucket==='leonardo'&&c.code?.startsWith('sheet-group-'))return false;
  if(bucket==='leonardo'&&clients.some(x=>x.member))return Boolean(c.member)||(!c.code.startsWith('sheet-person-')&&all);
  if(bucket==='leonardo'&&c.code?.startsWith('sheet-person-'))return true;
  if(!data.rates.some(r=>r.client_id===c.id))return false;
  if(/\d$/.test(c.code)||/^(laboral|lab|avaliação|avaliacao)/i.test(c.code))return false;
  if(clients.some(base=>base.id!==c.id&&normalize(base.code)===normalize(c.code.slice(0,-1))&&/[AR]$/.test(c.code)))return false;
  return all||!codes.size||codes.has(c.code);
 }).map(c=>({...c,label:bucket==='leonardo'?(c.member?.short||c.name):c.name})).sort((a,b)=>a.label.localeCompare(b.label,'pt-BR'));
}
export function studentRateRows(data,contacts,bucket,day){
 const clients=(data.clients??[]).filter(c=>c.bucket===bucket&&!c.archived),rules=contacts.filter(c=>c.bucket===bucket&&c.source?.calculator?.active===true&&c.source.calculator.starts_on<=day),configured=contacts.some(c=>c.bucket===bucket&&typeof c.source?.calculator?.active==='boolean');
 const label=code=>{const contact=rules.find(c=>c.source.calculator.people?.includes(code));return contact?.source?.closing?.people?.[code]?.name||clients.find(c=>c.code===code)?.name||code;};
 const rows=[],seen=new Set();
 const add=(code,title,kind)=>{const client=clients.find(c=>c.code===code);if(!client||seen.has(client.id))return;seen.add(client.id);rows.push({...client,label:title,kind});};
 for(const contact of rules){const rule=contact.source.calculator;
  if(rule.kind==='servico'){for(const code of rule.people??[])add(code,label(code),'servico');continue;}
  if(rule.kind!=='pessoa')continue;
  for(const code of rule.people??[])add(code,label(code),'pessoa');
  for(const [size,code]of Object.entries(rule.tariffs??{})){if(!['2','3'].includes(size))continue;add(code,'Grupo de '+(rule.people??[]).map(label).join(', ')+' · '+(size==='2'?'dupla':'trio'),'grupo');}
 }
 if(bucket==="leonardo")for(const c of clients.filter(c=>c.code?.startsWith("sheet-person-")))add(c.code,c.name,"pessoa");
 if(!configured)for(const c of calculatorPeople(data,contacts,bucket))add(c.code,c.label,'pessoa');
 const order={pessoa:0,grupo:1,servico:2};return rows.sort((a,b)=>order[a.kind]-order[b.kind]||a.label.localeCompare(b.label,'pt-BR'));
}
export function calculatorTap(groups,id,join=false){
 if(groups.some(g=>g.includes(id)))throw Error('Esse aluno já está no visor.');
 const next=groups.map(g=>[...g]);
 if(join){if(!next.length)throw Error('Escolha o primeiro aluno antes do +.');if(next.at(-1).length>=3)throw Error('Este atendimento já tem três pessoas.');next.at(-1).push(id);}else next.push([id]);
 return next;
}
export function knownGroupRate(entries,participants,day){
 const key=[...participants].sort().join('|');
 return entries.filter(v=>v.kind==='aula'&&v.status==='confirmado'&&v.day<=day&&v.source?.participants?.length>1&&[...v.source.participants].sort().join('|')===key).sort((a,b)=>b.day.localeCompare(a.day))[0]?.client_id??null;
}

export function confirmedActivePeople(contacts,bucket){
 const rules=contacts.filter(c=>c.bucket===bucket&&c.source?.calculator?.active===true&&c.source.calculator.kind==='pessoa');
 return rules.length?new Set(rules.flatMap(c=>c.source.calculator.people)).size:null;
}
export function configuredGroupRate(data,contacts,bucket,participants,day){
 if(participants.length<2||participants.length>3)return null;
 const codes=participants.map(id=>data.clients.find(c=>c.id===id&&c.bucket===bucket)?.code);if(codes.some(c=>!c))return null;
 const rules=contacts.filter(c=>c.bucket===bucket&&c.source?.calculator?.active===true&&c.source.calculator.kind==='pessoa'&&c.source.calculator.starts_on<=day&&codes.every(code=>c.source.calculator.people.includes(code)));
 if(rules.length!==1)return null;const code=rules[0].source.calculator.tariffs?.[String(participants.length)];return data.clients.find(c=>c.bucket===bucket&&c.code===code&&!c.archived)?.id??null;
}

// Família: entradas (faturamento registrado) x saídas (gastos da casa).
export function familySummary(data,payments,period){
 const revenue=faturamento(data,payments,period);
 let entradas=revenue.total,saidas=0;const byCategory={},items=[],sources={leandro:0,leonardo:0,pension:0},housing={leandro:0,leonardo:0};
 if(data.book){
  entradas=0;
  const months=period.length===4?MONTHS.map((_,i)=>period+'-'+String(i+1).padStart(2,'0')):[period];
  for(const m of months){
   const h=household(data.book,m,faturamento(data,payments,m).sums);
   entradas+=h.income;sources.pension+=h.pension??0;
   for(const [who,part] of Object.entries(h.parts)){
    sources[who]+=part.income;
    for(const r of part.home){
     saidas+=r.cents;housing[who]+=r.cents;
     const label='Casa · '+(who==='leandro'?'Leandro':'Leonardo');
     byCategory[label]=(byCategory[label]??0)+r.cents;
    }
   }
  }
 }
 for(const e of data.entries??[]){if(e.kind!=='despesa'||e.bucket!=='familia'||e.archived||e.status!=='confirmado'||!e.day?.startsWith(period)||!valid(e.cents))continue;
  saidas+=e.cents;const c=e.category||'Outros';byCategory[c]=(byCategory[c]??0)+e.cents;items.push(e);}
 const ranking=Object.entries(byCategory).map(([category,cents])=>({category,cents,share:saidas?cents/saidas:0})).sort((a,b)=>b.cents-a.cents);
 return {sources,housing,entradas,saidas,saldo:entradas-saidas,ranking,items:items.sort((a,b)=>b.day.localeCompare(a.day))};
}
export function familySeries(data,payments,year){return MONTHS.map((name,i)=>{const period=year+'-'+String(i+1).padStart(2,'0');return {name,period,...familySummary(data,payments,period)};});}

// MD5 de "uuid:índice" em ASCII, sempre um único bloco.
function batchHash(s){
 const w=new Int32Array(16),rot=[7,12,17,22,5,9,14,20,4,11,16,23,6,10,15,21];
 for(let i=0;i<s.length;i++)w[i>>2]|=s.charCodeAt(i)<<((i%4)*8);
 w[s.length>>2]|=128<<((s.length%4)*8);w[14]=s.length*8;
 const init=[0x67452301,0xefcdab89,0x98badcfe,0x10325476];
 let [a,b,c,d]=init;
 for(let i=0;i<64;i++){
  const f=i<16?(b&c)|(~b&d):i<32?(d&b)|(~d&c):i<48?b^c^d:c^(b|~d);
  const g=(i<16?i:i<32?5*i+1:i<48?3*i+5:7*i)%16,r=rot[(i>>4)*4+i%4];
  const x=(a+f+w[g]+Math.floor(Math.abs(Math.sin(i+1))*2**32))|0;
  a=d;d=c;c=b;b=(b+((x<<r)|(x>>>(32-r))))|0;
 }
 return [a,b,c,d].map((v,i)=>[0,8,16,24].map(r=>((v+init[i])>>>r&255).toString(16).padStart(2,'0')).join('')).join('');
}
function orderedLessons(rows){
 const ties=new Map(),cache=new Map();
 rows.sort((a,b)=>a.day.localeCompare(b.day)||(a.created_at||'').localeCompare(b.created_at||''));
 rows.forEach((v,i)=>{
  const batch=v.source?.batch;
  if(!batch||!v.request_id)return;
  const key=[v.day,v.created_at,batch].join('|');
  if(!ties.has(key))ties.set(key,[]);
  ties.get(key).push(i);
 });
 // Só reocupa posições com índice conhecido, mesmo com lotes intercalados.
 for(const slots of ties.values()){
  if(slots.length<2)continue;
  const batch=rows[slots[0]].source.batch;
  if(!cache.has(batch)){
   const indices=new Map();
   for(let i=1;i<=30;i++)indices.set(batchHash(batch+':'+i),i);
   cache.set(batch,indices);
  }
  const index=v=>cache.get(batch).get(v.request_id.replace(/-/g,''));
  const known=slots.filter(i=>index(rows[i]));
  const sorted=known.map(i=>rows[i]).sort((a,b)=>index(a)-index(b));
  known.forEach((slot,i)=>rows[slot]=sorted[i]);
 }
 return rows;
}
// Aba "Mês": quem teve aula em cada dia do mês (nomes curtos), a partir das aulas registradas
// e, nos meses fechados pelo Excel, da grade conferida.
export function monthLessons({entries=[],clients=[],grid=null,bucket,month}){
 const name=id=>clients.find(c=>c.id===id)?.name||'Aluno',days={};
 const add=(d,n)=>{(days[d]??=[]);if(!days[d].includes(n))days[d].push(n);};
 if(grid)for(const r of grid)add(Number(r.day),String(r.label||'').trim()||'Aluno');
 else for(const v of orderedLessons(entries.filter(v=>v.bucket===bucket&&v.kind==='aula'&&v.status==='confirmado'&&!v.archived&&v.day?.startsWith(month)))){
  const ids=v.source?.participants?.length?v.source.participants:[v.client_id];
  for(const id of ids)add(Number(v.day.slice(8)),name(id));
 }
 return days;
}
export const shortName=n=>{const p=String(n).trim().split(/\s+/);return p.length>1&&p[0].length<=3?p.slice(0,2).join(' '):p[0];};
export function isVariableIncome(name){return /a[cç][oõ]es|\bfii\b|\betf\b|\bbdr\b|\bfia\b|multimercado|cripto|bitcoin|\bbtc\b|bolsa|ibov|stock|small caps/i.test(String(name));}
