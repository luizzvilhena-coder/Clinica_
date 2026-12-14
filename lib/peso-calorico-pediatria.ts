/** Holliday–Segar: referência aritmética de manutenção, não meta nutricional.
 * PCAL expressa a referência em centenas de kcal (equivalente a mL/100).
 * Mantém a faixa de peso admitida pela calculadora de hidratação do P6.
 * Fonte: https://residenciapediatrica.com.br/article/83/nutricao-enteral-em-pediatria
 */
export function pesoCaloricoPediatrico(valor:string|number|undefined){
 if(typeof valor==='string'&&!/^\d+(?:[.,]\d+)?$/.test(valor.trim()))return null
 const peso=typeof valor==='number'?valor:Number(valor?.trim().replace(',','.'))
 if(!Number.isFinite(peso)||peso<3||peso>100)return null
 const manutencaoMlDia=Math.min(10,peso)*100+Math.min(Math.max(peso-10,0),10)*50+Math.max(peso-20,0)*20
 return {peso,pcal:manutencaoMlDia/100,manutencaoMlDia}
}
export function formatarPcalPediatrico(n:number){return n.toLocaleString('pt-BR',{maximumFractionDigits:3,useGrouping:false})}
