export function equalSplit(cents:number, people:string[]) {
 const shares:Record<string,number>={}; if(!people.length)return shares;
 const base=Math.floor(cents/people.length), rem=cents%people.length;
 people.forEach((p,i)=>{shares[p]=base+(i<rem?1:0)});return shares;
}
export type BalanceRow={kind:'expense'|'settlement';cents:number;payer:string;receiver:string|null;participants:string;shares:string;paid?:string|null};
export function transfers(r:BalanceRow) {
 if(r.kind==='settlement')return r.receiver?[{from:r.receiver,to:r.payer,cents:r.cents}]:[];
 const shares=JSON.parse(r.shares) as Record<string,number>;
 const paid=r.paid?JSON.parse(r.paid) as Record<string,number>:{[r.payer]:r.cents};
 const people=JSON.parse(r.participants) as string[];
 const debtors=people.map(p=>({p,n:(shares[p]||0)-(paid[p]||0)})).filter(x=>x.n>0);
 const creditors=people.map(p=>({p,n:(paid[p]||0)-(shares[p]||0)})).filter(x=>x.n>0);
 const results:{from:string;to:string;cents:number}[]=[];
 for(const d of debtors)for(const c of creditors){const n=Math.min(d.n,c.n);if(n>0){results.push({from:d.p,to:c.p,cents:n});d.n-=n;c.n-=n;}}
 return results;
}
export function balancesFor(rows:BalanceRow[],me:string){const map:Record<string,number>={};for(const r of rows)for(const t of transfers(r)){if(t.from===me)map[t.to]=(map[t.to]||0)-t.cents;if(t.to===me)map[t.from]=(map[t.from]||0)+t.cents;}return map;}
export function validAmounts(value:unknown, people:string[], cents:number): value is Record<string,number>{if(!value||typeof value!=='object'||Array.isArray(value))return false;const v=value as Record<string,number>;return Object.keys(v).every(k=>people.includes(k))&&people.every(p=>Number.isSafeInteger(v[p]??0)&&(v[p]??0)>=0)&&Object.values(v).reduce((a,b)=>a+b,0)===cents;}
