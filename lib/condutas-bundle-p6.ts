import type {LeitoState} from './uti'
export const campoCondutaBundle=(id:string)=>'condutaBundle:'+id
export function condutaAtualBundle(s:LeitoState,id:string,d:Record<string,string>){return id==='6'&&d.dietaCondutaVia&&d.dietaCondutaVia!==s.dietaVia?'':d[campoCondutaBundle(id)]||''}
export const campoMotivoBundle=(id:string)=>'motivoBundle:'+id
export const CONDUTAS_BUNDLE:Record<string,{titulo:string;opcoes:string[]}>={
 '6':{titulo:'Conduta nutricional',opcoes:['Mantenho a dieta atual','Progrido a dieta','Reduzo a dieta','Suspendo a dieta','Retomo a dieta','Mantenho dieta zero','Programo retorno da dieta']},
 'bundle-hidratacao':{titulo:'Conduta hídrica',opcoes:['Mantenho a hidratação atual','Ajusto a hidratação','Restrinjo o aporte hídrico','Suspendo a hidratação venosa','Programo reavaliação hídrica']},
 'bundle-dor':{titulo:'Conduta de dor e sedação',opcoes:['Mantenho a sedoanalgesia atual','Reduzo a sedação','Ajusto a sedoanalgesia','Suspendo a sedação','Mantenho o paciente sem sedação']},
 'bundle-delirium':{titulo:'Conduta de delirium e sono',opcoes:['Mantenho medidas não farmacológicas','Intensifico medidas não farmacológicas','Ajusto o manejo da agitação','Ajusto medidas para o sono']},
 'bundle-mobilizacao':{titulo:'Conduta de mobilização',opcoes:['Mantenho a mobilização no nível atual','Progrido a mobilização','Reduzo a mobilização','Mantenho mobilização restrita ao leito','Adio a mobilização ativa']},
 'bundle-glicemia':{titulo:'Conduta glicêmica',opcoes:['Mantenho o esquema de insulina prescrito','Ajusto o esquema de insulina','Suspendo a insulinoterapia','Mantenho acompanhamento sem insulina','Trato a hipoglicemia']},
 'bundle-cabeceira':{titulo:'Conduta de posicionamento',opcoes:['Mantenho a cabeceira no ângulo atual','Ajusto a cabeceira para o ângulo alvo','Individualizo o posicionamento']},
}
export const MOTIVOS_MOBILIZACAO=[['mobilHemodinamica','Instabilidade hemodinâmica'],['mobilRespiratoria','Instabilidade respiratória'],['mobilNeuro','Restrição neurológica individualizada'],['mobilFratura','Fratura / lesão instável'],['mobilProcedimento','Restrição de procedimento / pós-operatório'],['mobilBnm','Bloqueio neuromuscular'],['mobilSedacao','Sedação profunda'],['mobilDor','Dor não controlada']] as const
export function motivosDispositivoBundle(nome:string){
 if(/SVD|VESICAL|FOLEY/i.test(nome))return ['Quantificação rigorosa do débito urinário no paciente crítico','Retenção urinária','Indicação perioperatória específica']
 if(/SNG|SNE|NASOG|NASOENT|GASTROST/i.test(nome))return ['Nutrição e medicação por via enteral','Deglutição insegura','Descompressão gástrica']
 if(/CVC|CDL|CENTRAL|PICC|INTRACATH/i.test(nome))return ['Infusão de droga vasoativa','Acesso venoso periférico inviável','Solução que exige acesso central','Terapia renal substitutiva']
 if(/ARTERIAL|PAM|PAI/i.test(nome))return ['Monitorização invasiva da pressão arterial','Coletas arteriais frequentes']
 return []
}
export function alternarMotivoDispositivo(atual:string,motivo:string){const itens=atual.split(';').map(v=>v.trim()).filter(Boolean);return (itens.includes(motivo)?itens.filter(v=>v!==motivo):[...itens,motivo]).join('; ')}
