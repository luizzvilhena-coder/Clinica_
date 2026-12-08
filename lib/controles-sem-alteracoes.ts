import type {LeitoState} from './uti'

type EstadoControles = LeitoState & {tempStatus?:string;temperaturaConfirmada?:boolean}
const nomes=(s:LeitoState)=>s.sexo==='Feminino'
  ? {fc:'Normocárdica',pa:'Normotensa',glicemia:'Euglicêmica'}
  : {fc:'Normocárdico',pa:'Normotenso',glicemia:'Euglicêmico'}

export function controlesSemAlteracoesAtivo(s:LeitoState,data:string){
  const normal=nomes(s),atual=s as EstadoControles
  return s.controlesSemAlteracoesDataP6===data
    &&s.fc===normal.fc&&s.pa===normal.pa&&s.glicemia===normal.glicemia
    &&atual.tempStatus==='Afebril'&&s.spo2Status==='Adequada'
}

/** Alterna classificações explícitas; nunca inventa medidas numéricas. */
export function alternarControlesSemAlteracoes(s:LeitoState,data:string):LeitoState{
  const atual=s as EstadoControles
  if(controlesSemAlteracoesAtivo(s,data)){
    const anterior=s.controlesSemAlteracoesAnteriorP6
    if(!anterior)return {
      ...s,fc:'',fcManual:false,pa:'',paManual:false,
      tempStatus:'',temperaturaConfirmada:false,febreSim:false,hipotermiaSim:false,
      spo2Status:'',glicemia:'',confirmacoes:{...s.confirmacoes,glicemia:false},
      controlesSemAlteracoesDataP6:undefined,
    }
    return {
      ...s,fc:anterior.fc,fcManual:anterior.fcManual,
      pa:anterior.pa,paManual:anterior.paManual,
      tempStatus:anterior.tempStatus,temperaturaConfirmada:anterior.temperaturaConfirmada,
      febreSim:anterior.febreSim,hipotermiaSim:anterior.hipotermiaSim,
      glicemia:anterior.glicemia,spo2Status:anterior.spo2Status||'',
      confirmacoes:{...s.confirmacoes,glicemia:!!anterior.glicemiaConfirmada},
      controlesSemAlteracoesDataP6:undefined,controlesSemAlteracoesAnteriorP6:undefined,
    }
  }
  const normal=nomes(s)
  return {
    ...s,
    controlesSemAlteracoesAnteriorP6:{
      fc:s.fc,fcManual:s.fcManual,pa:s.pa,paManual:s.paManual,
      tempStatus:atual.tempStatus,temperaturaConfirmada:atual.temperaturaConfirmada,
      febreSim:s.febreSim,hipotermiaSim:s.hipotermiaSim,
      glicemia:s.glicemia,glicemiaConfirmada:s.confirmacoes?.glicemia,spo2Status:s.spo2Status,
    },
    controlesSemAlteracoesDataP6:data,
    fc:normal.fc,fcManual:true,pa:normal.pa,paManual:true,
    tempStatus:'Afebril',temperaturaConfirmada:true,febreSim:false,hipotermiaSim:false,
    spo2Status:'Adequada',glicemia:normal.glicemia,confirmacoes:{...s.confirmacoes,glicemia:true},
  }
}
