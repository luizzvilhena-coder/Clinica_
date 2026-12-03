'use client'
import type {ReactNode} from 'react'
import {ChevronDown} from 'lucide-react'
import type {ResumoPerfilP6} from '@/lib/perfil-paciente-p6'

type Props={nome:string;idade?:string;diagnostico?:string;perfil?:ResumoPerfilP6;temPaciente:boolean;somenteLeitura?:boolean;naoSalvo?:boolean;bodyId:string;onRecolher:()=>void;onPerfil:()=>void;aviso?:ReactNode}
export function CabecalhoPacienteLateral({nome,idade,diagnostico,perfil,temPaciente,somenteLeitura=false,naoSalvo=false,bodyId,onRecolher,onPerfil,aviso}:Props){
 const cor=perfil?.categoria==='instavel'?'#b91c1c':perfil?.categoria==='observacao'?'#a16207':'#15803d'
 return <header className="p6-paciente-cabecalho-unico">
  <button type="button" className="p6-paciente-identidade" aria-expanded={true} aria-controls={bodyId} aria-label={'Recolher prontuário de '+nome} onClick={onRecolher}>
   <span><strong>{nome}</strong>{idade&&<small>{idade}</small>}</span><ChevronDown size={14} aria-hidden="true"/>
  </button>
  <div className="p6-paciente-hd-perfil">
   <span className="p6-paciente-hd" title={diagnostico}>{diagnostico?'HD: '+diagnostico:''}</span>
   {temPaciente&&<button type="button" className="p6-paciente-perfil-inline" style={{color:perfil?cor:undefined}} disabled={somenteLeitura} onClick={onPerfil} aria-label={perfil?'Editar perfil do paciente: '+perfil.rotulo:'Adicionar perfil do paciente'}>
    {perfil&&<span className="p6-paciente-perfil-ponto" aria-hidden="true"/>}<span>{perfil?.rotulo||'Perfil +'}</span>{perfil?.ordemGeral!=null&&<b>{perfil.ordemGeral}</b>}
   </button>}
  </div>
  {naoSalvo&&<span className="text-xs font-bold text-red-700">NÃO SALVO</span>}
  {aviso}
 </header>
}
