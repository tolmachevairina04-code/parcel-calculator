import {useState} from 'react'
import {FileSpreadsheet,FileText} from 'lucide-react'
import {jsPDF} from 'jspdf'
import {autoTable} from 'jspdf-autotable'
import writeExcel, {type Row} from 'write-excel-file/browser'
import font from './Lato-Regular.ttf?inline'
import type {Form,calculate} from './calc'
import type D from 'decimal.js'

type Props={f:Form,result:NonNullable<ReturnType<typeof calculate>['result']>,stats:string,warning:string}
export const visibleCosts=([goods,china,cargo,ru,,unit]:D[])=>[goods,china,cargo,ru,unit]
const columns=['Название','Кол-во','Товары, ₽','По Китаю, ₽','Карго, ₽','По России, ₽','За 1 шт., ₽']
const plum='#1D0445', mint='#30D5C8'
const rub=(d:D)=>d.div(100).toFixed(2).replace('.',',')
function report({f,result,stats,warning}:Props){
 const date=new Date().toLocaleDateString('ru-RU')
 const title=f.tariff?'Предварительная оценка':'Расчёт по счёту'
 const details=[title+'   /   '+date+'   /   '+stats,
  'Курс  '+f.rate+' ₽ за 1 юань     •     '+(f.tk?'Транспортная компания':'Самовывоз')]
 if(f.tariff)details.push('Тариф  '+f.fee+' ₽/кг     •     Вес по счёту  '+f.kg+' кг     •     Минимум '+(f.limit?'приёма':'оплаты')+'  '+f.min+' кг')
 if(warning)details.push(warning)
 const rows=result.rows.map((r,i)=>({name:f.items[i].name.trim(),qty:f.items[i].q,costs:visibleCosts(r)}))
 return {date,details,rows,total:result.total,totals:result.totals,delivery:result.total.minus(result.totals[0])}
}
type Report=ReturnType<typeof report>

function pdf(data:Report){
 const doc=new jsPDF({orientation:'landscape',unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true})
 doc.addFileToVFS('Lato.ttf',font.split(',')[1])
 doc.addFont('Lato.ttf','Lato','normal')
 doc.setFont('Lato','normal')
 doc.setFillColor(plum).roundedRect(12,12,273,30,4,4,'F')
 doc.setTextColor('#FFFFFF').setFontSize(17).text('Посылка   /   Китай — Россия',18,25)
 doc.setFontSize(11).text('В том числе доставка   '+rub(data.delivery)+' руб.',18,35)
 doc.text('Полная стоимость',278,22,{align:'right'})
 doc.setTextColor(mint).setFontSize(19).text(rub(data.total)+' руб.',278,35,{align:'right'})
 const lines=doc.setFontSize(11).splitTextToSize(data.details.join('\n').replaceAll('₽','руб.'),268)
 doc.setTextColor(plum).text(lines,14,51)
 autoTable(doc,{startY:55+lines.length*5,margin:{top:15,left:12,right:12,bottom:18},
  head:[columns.map(c=>c.replace('₽','руб.'))],body:data.rows.map(r=>[r.name,r.qty,...r.costs.map(rub)]),
  foot:[['Итого','',...data.totals.map(rub),'']],showFoot:'lastPage',
  theme:'plain',styles:{font:'Lato',fontStyle:'normal',fontSize:10,cellPadding:3,halign:'right',textColor:plum},
  headStyles:{fontStyle:'normal',fillColor:plum,textColor:'#FFFFFF'},
  footStyles:{fontStyle:'normal',fillColor:'#DBF6F2',textColor:plum},
  alternateRowStyles:{fillColor:'#F5F2FA'},columnStyles:{0:{cellWidth:67,halign:'left'},6:{fillColor:'#E0F8F5'}},
  didParseCell:({column,cell})=>{if(column.index===0)cell.styles.halign='left'},
  didDrawPage:({pageNumber})=>{doc.setFont('Lato','normal').setTextColor(plum).setFontSize(9).text('Посылка   /   '+data.date,12,201).text(String(pageNumber),284,201,{align:'right'})}
 })
 return doc.output('blob')
}

function excel(data:Report){
 const header={backgroundColor:plum,textColor:'#FFFFFF',fontWeight:'bold' as const}
 const amount=(d:D,accent=false)=>{
  const n=d.div(100)
  const style=accent?{backgroundColor:'#DBF6F2',textColor:plum,fontWeight:'bold' as const}:{}
  // Preserve values beyond Excel's 15 significant digits as exact text.
  return n.sd()>15?{...style,value:rub(d)}:{...style,value:n.toNumber(),format:'#,##0.00'}
 }
 const summary:Row[]=[
  ['Посылка • Китай — Россия','Значение'].map(value=>({value,...header})),
  ['Полная стоимость, ₽',amount(data.total,true)],['Вся доставка, ₽',amount(data.delivery)],
  ...data.totals.map((v,i)=>[columns[i+2],amount(v)]),
  ...data.details.map((s,i)=>[i?'Условия':'Расчёт',{value:s,wrap:true}])
 ]
 const items:Row[]=[columns.map(value=>({value,...header})),
  ...data.rows.map(r=>[{value:r.name,type:String,wrap:true},r.qty.length>15?r.qty:Number(r.qty.replace(',','.')),...r.costs.map((v,j)=>amount(v,j===4))]),
  [{value:'Итого за всю посылку',...header},null,...data.totals.map(v=>amount(v,true)),{...amount(data.total),...header}]]
 return writeExcel([{sheet:'Итоги',data:summary,columns:[{width:34},{width:85}]},
  {sheet:'Товары',data:items,stickyRowsCount:1,columns:[38,12,19,19,19,19,19].map(width=>({width}))}]).toBlob()
}

export function Downloads(props:Props){
 const [busy,setBusy]=useState(false),[error,setError]=useState(false)
 async function save(kind:'pdf'|'xlsx'){
  setBusy(true);setError(false)
  try{
   const data=report(props)
   const blob=kind==='pdf'?pdf(data):await excel(data)
   const link=document.createElement('a')
   link.href=URL.createObjectURL(blob)
   link.download='Посылка-'+data.date+'.'+kind
   document.body.append(link);link.click();link.remove()
   setTimeout(()=>URL.revokeObjectURL(link.href),60000)
  }catch(e){console.error(e);setError(true)}finally{setBusy(false)}
 }
 return <div className="downloads">
  <button disabled={busy} onClick={()=>save('pdf')}><FileText/>Скачать PDF</button>
  <button disabled={busy} onClick={()=>save('xlsx')}><FileSpreadsheet/>Скачать Excel</button>
  {error&&<small role="alert">Не удалось создать файл. Повторите попытку.</small>}
 </div>
}



