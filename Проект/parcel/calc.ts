import D from 'decimal.js'
D.set({precision:150})
export const row=(name='',price='',weight='',unit='г')=>({id:crypto.randomUUID(),name,price,weight,unit,q:'1',china:''})
export const blank=()=>({items:[row()],rate:'',tariff:false,bill:'',kg:'',min:'0',limit:false,fee:'',tk:false,ru:''})
export type Form=ReturnType<typeof blank>
export const demo=()=>({...blank(),items:[row('Футболка','25','500'),row('Штаны','60','1','кг'),row('Учебный комплект','200','11,5','кг')],rate:'12',bill:'6500',tk:true,ru:'1300'})
export const sum=(xs:D[])=>xs.reduce((a,b)=>a.plus(b),new D(0))
export function split(amount:D,w:D[]){
 const total=sum(w)
 const shares=w.map((v,i)=>{
   const n=v.times(amount)
   return {i,value:n.divToInt(total),rest:n.mod(total)}
 })
 const left=amount.minus(sum(shares.map(s=>s.value))).toNumber()
 for(const s of [...shares].sort((a,b)=>b.rest.cmp(a.rest)||a.i-b.i).slice(0,left)) s.value=s.value.plus(1)
 return shares.map(s=>s.value)
}
export function calculate(f:Form){
 const errors:Record<string,string>={}
 function read(key:string,s:string,positive=false,int=false){
  const v=s.trim().replace(',','.')
  if(!/^(?:\d+\.?\d*|\.\d+)$/.test(v)||v.length>24){
   errors[key]=!v?'Заполните поле':'Введите число от 0 (до 24 знаков)'
   return new D(0)
  }
  const x=new D(v)
  if(positive&&!x.gt(0))errors[key]='Укажите больше нуля'
  if(int&&(!x.isInteger()||x.lt(1))) errors[key]='Целое число от 1'
  return x
 }
 if(!f.items.length)errors.items='Добавьте хотя бы один товар'
 const rate=read('rate',f.rate,true)
 const goods=f.items.map(p=>{
  if(!p.name.trim()) errors[p.id+'name']='Введите название'
  const q=read(p.id+'q',p.q,true,true)
  const w=read(p.id+'weight',p.weight,true).times(q).times(p.unit==='г'?1:1000)
  const cost=read(p.id+'price',p.price).times(rate).times(q).times(100).round()
  const china=read(p.id+'china',p.china.trim()||'0').times(rate).times(100).round()
  return {q,w,cost,china}
 })
 const kg=f.tariff?read('kg',f.kg,true):new D(0)
 const min=f.tariff?read('min',f.min):new D(0)
 const warning=f.limit&&kg.gt(0)&&kg.lt(min)?'Перевозчик принимает от '+f.min+' кг. Отправка недоступна, показана только оценка.':''
 const cargo=(f.tariff?read('fee',f.fee).times(f.limit?kg:D.max(kg,min)):read('bill',f.bill)).times(100).round()
 const ru=f.tk?read('ru',f.ru).times(100).round():new D(0)
 if(errors.ru&&!f.ru.trim())errors.ru='Укажите стоимость доставки по России'
 const weights=goods.map(a=>a.w)
 const base={errors,warning,weight:sum(weights),count:sum(goods.map(a=>a.q)),cargo}
 if(Object.keys(errors).length)return {...base,result:null}
 const c=split(cargo,weights), r=split(ru,weights)
 const rows=goods.map((a,i)=>{
   const parts=[a.cost,a.china,c[i],r[i]]
   const total=sum(parts)
   return [...parts,total,total.div(a.q).round()]
 })
 const totals=[0,1,2,3].map(i=>sum(rows.map(x=>x[i])))
 return {...base,result:{rows,totals,total:sum(totals)}}
}
