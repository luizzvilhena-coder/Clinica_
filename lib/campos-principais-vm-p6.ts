export function camposPrincipaisVmP6(modo:string):string[]{
 const m=modo.trim().toLocaleUpperCase('pt-BR')
 const comuns=['fio2','peep','pressaoPico','frequencia']
 if(/PSV|PRESSURE SUPPORT|SUPORTE|CPAP/.test(m))return [...comuns,'pressaoSuporte']
 if(/VCV|SIMV.*VC|VOLUME|PRVC/.test(m))return [...comuns,'volumeCorrente']
 if(/PCV|PRESS[AÃ]O|BIPAP/.test(m))return [...comuns,'pressaoInspiratoria']
 return comuns
}
