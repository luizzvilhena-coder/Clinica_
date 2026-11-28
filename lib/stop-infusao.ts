import {DVAS,SEDATIVOS,type LeitoState} from './uti'
type Tipo='dva'|'sedo'
export function nomesStopInfusao(s:LeitoState,tipo:Tipo){
 const salvos=tipo==='dva'?s.dvaStopDrogas:s.sedoStopDrogas
 if(salvos?.length)return salvos
 const catalogo=tipo==='dva'?DVAS:SEDATIVOS
 return catalogo.filter(d=>{const v=s[tipo]?.[d.k];return v&&(v.on===true||Boolean(v.vazao?.trim()||v.textoImportado?.trim()))}).map(d=>d.n)
}
export function atualizarStopInfusao(s:LeitoState,tipo:Tipo,stop:boolean,data:string,hora:string):LeitoState{
 if(tipo==='dva')return {...s,dvaStop:stop,dvaStopData:stop?(s.dvaStopData||data):'',dvaStopHora:stop?(s.dvaStopHora||hora):'',dvaStopDrogas:stop?nomesStopInfusao(s,tipo):[],dvaSim:stop?false:s.dvaSim,dva:stop?Object.fromEntries(Object.entries(s.dva).map(([k,v])=>[k,{...v,on:false}])):s.dva}
 return {...s,sedoStop:stop,sedoStopData:stop?(s.sedoStopData||data):'',sedoStopHora:stop?(s.sedoStopHora||hora):'',sedoStopDrogas:stop?nomesStopInfusao(s,tipo):[],sedoSim:stop?false:s.sedoSim,sedo:stop?Object.fromEntries(Object.entries(s.sedo).map(([k,v])=>[k,{...v,on:false}])):s.sedo}
}

export function textoStopInfusao(s:LeitoState,tipo:Tipo){
 const data=tipo==='dva'?s.dvaStopData:s.sedoStopData,hora=tipo==='dva'?s.dvaStopHora:s.sedoStopHora
 const dia=data?data.slice(0,10).split('-').reverse().join('/'):'data não registrada'
 return (tipo==='dva'?'DVA suspensas':'Sedação suspensa')+' — '+dia+' às '+(hora||'hora não registrada')
}
