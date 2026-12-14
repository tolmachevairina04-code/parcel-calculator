import {test,expect} from 'vitest'
import {calculate,demo,row,split} from './calc'
import D from 'decimal.js'
test('Счёт и самовывоз',()=>{
 const f=demo(),a=calculate(f)
 expect(a.weight.toNumber()).toBe(13000)
 expect(a.result!.rows.map(r=>+r[4])).toEqual([60000,132000,930000])
 expect(+a.result!.total).toBe(1122000)
 expect(+calculate({...f,tk:false}).result!.total).toBe(992000)
})
test('Упаковка и минимум',()=>{
 const f={...demo(),tariff:true,fee:'500',kg:'13',min:'5'}
 f.items[2].weight='11'
 expect(calculate(f).result!.rows.map(r=>+r[2])).toEqual([26000,52000,572000])
 f.kg='3'
 expect(+calculate(f).cargo).toBe(250000)
 f.limit=true
 expect(calculate(f).warning).toBeTruthy()
 expect(+calculate(f).cargo).toBe(150000)
})
test('Количество и локальная доставка',()=>{
 const f={...demo(),bill:'0',tk:false,items:[{...row('А','25','0.5','кг'),q:'3',china:'10'}]}
 expect(+calculate(f).result!.rows[0][5]).toBe(34000)
 expect(+calculate(f).weight).toBe(1500)
})
test('Копейки и проверка ввода',()=>{
 expect(split(new D(10000),[1,1,1].map(x=>new D(x))).map(Number)).toEqual([3334,3333,3333])
 for(const change of [{ru:''},{rate:'0'},{items:[]},{bill:'-2'},{items:[{...demo().items[0],q:'1,2'}]}])expect(calculate({...demo(),...change}).result).toBeNull()
})
