import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Package,RotateCcw,Plus,Trash2,ArrowDownRight,Truck,MapPin,Scale,BookOpen,X} from 'lucide-react'
import '@fontsource-variable/manrope/index.css'

import '@fontsource/cormorant-garamond/cyrillic-600-italic.css'
import art from './cargo.png'
import {blank,calculate,demo,row,type Form} from './calc'
import type D from 'decimal.js'
import './style.css'
import {Downloads,visibleCosts} from './Downloads'

const key='posylka-v1'
function restore():Form{
 try{const f=JSON.parse(localStorage.getItem(key)||'null');if(f){calculate(f);return f}}catch{}
 return blank()
}
const fmt=(d:D)=>d.toFixed().replace('.',',')
const money=(d:D)=>d.div(100).toFixed(d.mod(100).isZero()?0:2).replace(/\B(?=(\d{3})+(?!\d))/g,' ').replace('.',',')+' ₽'
const labels=['Товары','По Китаю','Карго','По России','За 1 шт.']
// Четыре статьи расходов и средняя цена. Итог строки остаётся в расчётном модуле.

function App(){
 const [f,set]=useState(restore),[sent,send]=useState(false),[dirty,mark]=useState(false),[failed,fail]=useState(false)
 const {result,errors,warning,count,weight,cargo}=calculate(f)
 const items=f.items
 const stats=fmt(count)+' шт. · '+fmt(weight.div(1000))+' кг'
 function edit(change:Partial<Form>,reset=false){
  const next={...f,...change}
  if(sent&&result)mark(true)
  if(reset)mark(false)
  send(false);set(next)
  try{if(reset)localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify(next));fail(false)}catch{fail(true)}
 }
 function field(k:string,title:string,unit='',p?:Form['items'][number],hint='0'){
  const id=(p?.id||'')+k
  const err=sent&&errors[id]
  return <div className="field"><label htmlFor={id}>{title}</label><div className="input">
  <input aria-label={title} id={id} aria-invalid={!!err} inputMode={k==='name'?'text':k==='q'?'numeric':'decimal'} placeholder={hint}
  value={String(p?p[k as keyof typeof p]:f[k as keyof Form])}
  onChange={e=>{const value=e.target.value;p?edit({items:items.map(a=>a===p?{...a,[k]:value}:a)}):edit({[k]:value})}}/>
  {p&&k==='weight'?<select aria-label="Единица веса" value={p.unit} onChange={e=>edit({items:items.map(a=>a===p?{...a,unit:e.target.value}:a)})}><option>г</option><option>кг</option></select>:unit}</div>
  {err&&<small role="alert">{err}</small>}</div>
 }
 function toggle(k:'tariff'|'tk',a:string,b:string){
  return <div className="switch">{[a,b].map((v,i)=><button type="button" aria-pressed={f[k]===!!i} key={v} onClick={()=>edit({[k]:!!i})}>{v}</button>)}</div>
 }
 function jump(sel:string){requestAnimationFrame(()=>{const el=document.querySelector<HTMLElement>(sel);el?.focus({preventScroll:true});el?.scrollIntoView({block:'center'})})}
 return <>
 <header><strong><Package/>Посылка</strong><nav><a href="#goods">Товары</a><a href="#shipping">Доставка</a><button onClick={()=>document.querySelector('dialog')?.showModal()}><BookOpen/>Как считать</button></nav>
 <button onClick={()=>confirm('Очистить форму и сохранённый черновик?')&&edit(blank(),true)}><RotateCcw/>Сбросить</button></header>
 <dialog><button aria-label="Закрыть" onClick={()=>document.querySelector('dialog')?.close()}><X/></button><h2>Как считать</h2><p>Укажите цену и вес одной штуки. Доставка по Китаю вводится за всю строку в юанях.</p><p>Введите курс покупки. Выберите готовый счёт или тариф перевозчика. Вес с упаковкой нужен только для тарифа.</p><p>Карго и доставка по России делятся между строками пропорционально весу товаров. Сумма за штуку — среднее по строке с округлением до копейки.</p></dialog>
 <main>
 <section className="hero"><div><div className="route">Китай <span><Truck/></span> Россия</div>
 <h1>Калькулятор <i>себестоимости</i><br/>посылки из Китая</h1>
 <button type="button" className="mint" onClick={()=>{if(JSON.stringify({...f,items:items.map(({id,...r})=>r)})===JSON.stringify({...blank(),items:blank().items.map(({id,...r})=>r)})||confirm('Заменить текущие данные учебным примером?')){edit(demo());jump('#goods')}}}>Заполнить примером <ArrowDownRight/></button></div>
 <aside><img src={art} alt=""/></aside></section>
 {failed&&<p role="alert">Хранилище недоступно. Изменения останутся только в этой вкладке.</p>}
 <form onSubmit={e=>{e.preventDefault();send(true);mark(false);jump(result?'#result':'[aria-invalid=true],.empty')}}>
 <section className="card" id="goods"><div className="title"><h2><b>01</b>Товары в посылке</h2><span className="stats"><Scale/>{stats}</span></div>
 <div className="grid headings">{['Название товара','Кол-во, шт.','Цена за шт.','Вес за шт.','По Китаю, ¥'].map(t=><span key={t}>{t}</span>)}</div>
 {items.map((p,i)=><div className="grid product" key={p.id}>
 {field('name','Название товара','',p,'Например, футболка')}{field('q','Количество','шт.',p)}{field('price','Цена за шт.','¥',p)}{field('weight','Вес за шт.','',p)}{field('china','По Китаю','¥',p)}
 <button type="button" aria-label={'Удалить товар '+(i+1)} onClick={()=>edit({items:items.filter(a=>a!==p)})}><Trash2/></button></div>)}
 {sent&&errors.items&&<small className="empty" tabIndex={-1}>{errors.items}</small>}
 <div className="bottom"><button type="button" className="add" onClick={()=>{const n=row();edit({items:[...items,n]});jump('[id="'+n.id+'name"]')}}><Plus/>Добавить товар</button><span>Доставка по Китаю — за всю строку. Если бесплатно, оставьте поле пустым.</span></div></section>
 <div className="pair" id="shipping"><section className="card"><h2><b>02</b>Курс и карго<Truck/></h2>
 {field('rate','Курс за 1 юань','₽')}{toggle('tariff','По счёту','По тарифу')}
 {f.tariff?<>{field('fee','Тариф','₽/кг')}{field('kg','Вес по счёту с упаковкой','кг')}{field('min','Минимальный вес','кг')}
 <select aria-label="Правило перевозчика" value={+f.limit} onChange={e=>edit({limit:!!+e.target.value})}><option value="0">Минимальный оплачиваемый вес</option><option value="1">Минимум для приёма посылки</option></select>
 {warning&&<p role="alert">{warning}</p>}{!errors.fee&&!errors.kg&&!errors.min&&<p>Карго по тарифу · {money(cargo)}</p>}</>:field('bill','Фактическая сумма карго','₽')}</section>
 <section className="card"><h2><b>03</b>Получение в России<MapPin/></h2>{toggle('tk','Самовывоз','Транспортная компания')}
 {f.tk?field('ru','Доставка до вашего города','₽'):<p>При самовывозе доставка по России составляет 0 ₽.</p>}
 <p>Карго и доставку по России распределим по весу товаров без упаковки.</p></section></div>
 {dirty&&<p role="status">Данные изменены. Рассчитайте стоимость заново.</p>}
 <button className="submit">Рассчитать <ArrowDownRight/></button></form>
 {sent&&result&&<section id="result" tabIndex={-1}><div className="summary"><div>{f.tariff?'Предварительная оценка':'Полная стоимость посылки'}<strong>{money(result.total)}</strong><div className="metric">{stats}</div><div className="delivery">В том числе доставка <span>{money(result.total.minus(result.totals[0]))}</span></div></div>
 <div>{warning&&<p>{warning}</p>}<div className="bar">{result.totals.map((v,i)=><span key={i} style={{flex:v.toNumber()}}/>)}</div>
 {result.totals.map((v,i)=><div className="line" key={i}>{labels[i]} <span className="percent">{result.total.gt(0)?fmt(v.times(100).div(result.total).toDecimalPlaces(1))+"%":"—"}</span><span>{money(v)}</span></div>)}</div></div>
 <div className="card"><h2>Себестоимость товаров</h2><div className="detail headings"><span>Название</span>{labels.map(l=><span key={l}>{l}</span>)}</div>
 {result.rows.map((r,i)=><div className="detail costs" key={items[i].id}><strong>{items[i].name} · {items[i].q} шт.</strong>{visibleCosts(r).map((v,j)=><span key={j}><em>{labels[j]}</em>{money(v)}</span>)}</div>)}<Downloads f={f} result={result} warning={warning} stats={stats}/></div></section>}
 </main><footer>Посылка · Учебный проект <span>Расчёты выполняются в браузере</span></footer></>
}
createRoot(document.getElementById('root')!).render(<App/>)





