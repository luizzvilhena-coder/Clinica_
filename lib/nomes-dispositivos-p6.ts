// Normalize exact device names; do not collapse distinct central access subtypes.
export function normalizarNomeDispositivoP6(valor:string){
 const n=valor.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim()
 const grupos:[RegExp,string][]=[
  [/^(?:CVC|CATETER VENOSO CENTRAL|ACESSO VENOSO CENTRAL|INTRACAT(?:H|ETER|E)?)$/,'CVC'],
  [/^(?:CDL|CATETER DUPLO LUMEN|CATETER DE DUPLO LUMEN|CATETER PARA HEMODIALISE|SHALDON)$/,'CDL'],
  [/^(?:PICC|CATETER CENTRAL DE INSERCAO PERIFERICA)$/,'PICC'],
  [/^(?:AVP|ACESSO VENOSO PERIFERICO|CATETER VENOSO PERIFERICO)$/,'AVP'],
  [/^(?:SVD|SONDA VESICAL DE DEMORA|CATETER VESICAL DE DEMORA|FOLEY)$/,'SVD'],
  [/^(?:SNG|SONDA NASOGASTRICA)$/,'SNG'],[/^(?:SNE|SONDA NASOENTERAL)$/,'SNE'],
  [/^(?:IOT|TOT|TUBO OROTRAQUEAL|TUBO ENDOTRAQUEAL)$/,'TOT'],[/^(?:TQT|TRAQUEOSTOMIA)$/,'TQT'],
  [/^(?:PAI|CATETER ARTERIAL|LINHA ARTERIAL|PRESSAO ARTERIAL INVASIVA)$/,'PAI'],
  [/^(?:GTT|GASTROSTOMIA)$/,'GTT']
 ]
 return grupos.find(([re])=>re.test(n))?.[1]||valor.trim()
}
