export const classeCardPrescricao=(_n:number,sos=false,cuidado=false)=>
 'p6-prescricao-item min-w-0 max-w-full uppercase flex flex-wrap items-center gap-1 rounded border px-1 py-0.5'
 +(cuidado?' p6-prescricao-item-cuidado':sos?' p6-prescricao-item-sos':'')
