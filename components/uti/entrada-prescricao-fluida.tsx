'use client'
import type {ComponentPropsWithoutRef} from 'react'
import {useCampoTextoFluido} from './campo-texto-fluido'

type EntradaProps=Omit<ComponentPropsWithoutRef<'input'>,'value'|'onChange'>&{value:string;onValueChange:(valor:string)=>void}
export function EntradaPrescricaoFluida({value,onValueChange,onBlur,...props}:EntradaProps){
 const campo=useCampoTextoFluido(value,onValueChange,false)
 return <input {...props} data-p6-digitacao-prescricao="true" value={campo.texto} onChange={e=>campo.digitar(e.target.value)} onBlur={e=>{campo.confirmar();onBlur?.(e)}}/>
}
type AreaProps=Omit<ComponentPropsWithoutRef<'textarea'>,'value'|'onChange'>&{value:string;onValueChange:(valor:string)=>void}
export function AreaPrescricaoFluida({value,onValueChange,onBlur,...props}:AreaProps){
 const campo=useCampoTextoFluido(value,onValueChange,false)
 return <textarea {...props} data-p6-digitacao-prescricao="true" value={campo.texto} onChange={e=>campo.digitar(e.target.value)} onBlur={e=>{campo.confirmar();onBlur?.(e)}}/>
}
