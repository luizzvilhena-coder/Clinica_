/** Compara a mesma medida sem confundir diferença de escrita com novo resultado. */
export function mesmoResultadoLabP6(campo:string,a:unknown,b:unknown){
 const texto=(v:unknown)=>String(v??'').trim().replace(/\s+/g,' ')
 const x=texto(a),y=texto(b)
 if(x===y)return true
 const numero=(s:string)=>{
  const m=s.match(/^([<>≤≥]?)([+-]?\d+(?:[.,]\d+)*)(%?)$/)
  if(!m)return null
  const milhar=/^(?:leuco|plaquetas)$/i.test(campo)&&/^[+-]?\d{1,3}(?:\.\d{3})+$/.test(m[2])
  const n=Number(m[2].includes(',')?m[2].replace(/\./g,'').replace(',','.'):milhar?m[2].replace(/\./g,''):m[2])
  return Number.isFinite(n)?m[1]+n+m[3]:null
 }
 const nx=numero(x),ny=numero(y)
 return nx!==null&&ny!==null&&nx===ny
}
