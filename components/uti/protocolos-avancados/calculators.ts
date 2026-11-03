/** Clinical arithmetic only. Never converts missing values to zero. Review before clinical use. */
export type Datum = number | null | undefined;
export const valid = (x:Datum):x is number => typeof x==='number' && Number.isFinite(x);
export const meanArterialPressure=(s:Datum,d:Datum):number|null=>valid(s)&&valid(d)?(s+2*d)/3:null;
export const shockIndex=(hr:Datum,sbp:Datum):number|null=>valid(hr)&&valid(sbp)&&sbp>0?hr/sbp:null;
export const systemicVascularResistance=(map:Datum,cvp:Datum,co:Datum):number|null=>valid(map)&&valid(cvp)&&valid(co)&&co>0?80*(map-cvp)/co:null;
export const correctedSodium=(na:Datum,glucoseMgDl:Datum,coefficient=1.6):number|null=>valid(na)&&valid(glucoseMgDl)?na+coefficient*(glucoseMgDl-100)/100:null;
export const anionGap=(na:Datum,cl:Datum,bicarb:Datum):number|null=>valid(na)&&valid(cl)&&valid(bicarb)?na-cl-bicarb:null;
export const effectiveOsmolality=(na:Datum,glucoseMgDl:Datum):number|null=>valid(na)&&valid(glucoseMgDl)?2*na+glucoseMgDl/18:null;
export const totalOsmolality=(na:Datum,glucoseMgDl:Datum,ureaMgDl:Datum):number|null=>valid(na)&&valid(glucoseMgDl)&&valid(ureaMgDl)?2*na+glucoseMgDl/18+ureaMgDl/6:null;
export const pafi=(pao2:Datum,fio2:Datum):number|null=>valid(pao2)&&valid(fio2)&&fio2>0&&fio2<=1?pao2/fio2:null;
export const rox=(spo2:Datum,fio2:Datum,rr:Datum):number|null=>valid(spo2)&&valid(fio2)&&valid(rr)&&fio2>0&&fio2<=1&&rr>0?(spo2/fio2)/rr:null;
export const infusionMlH=(dosePerHour:Datum,concentrationPerMl:Datum):number|null=>valid(dosePerHour)&&valid(concentrationPerMl)&&dosePerHour>=0&&concentrationPerMl>0?dosePerHour/concentrationPerMl:null;
export const mcgKgMinToMlH=(mcgKgMin:Datum,weightKg:Datum,mcgPerMl:Datum):number|null=>valid(mcgKgMin)&&valid(weightKg)&&valid(mcgPerMl)&&mcgKgMin>=0&&weightKg>0&&mcgPerMl>0?mcgKgMin*weightKg*60/mcgPerMl:null;
export const doseByWeight=(weightKg:Datum,mgKg:Datum,maxMg:Datum):number|null=>valid(weightKg)&&valid(mgKg)&&weightKg>0&&mgKg>=0?Math.min(weightKg*mgKg,valid(maxMg)?maxMg:Infinity):null;
export type ScoreItem = {id:string;label:string;options:ReadonlyArray<{label:string;points:number}>};
export const NIHSS_ITEMS:ReadonlyArray<ScoreItem>=[
{id:'loc',label:'1a. Consciência',options:[{label:'Alerta',points:0},{label:'Sonolento / desperta a estímulo leve',points:1},{label:'Requer estímulo repetido / doloroso',points:2},{label:'Coma / não responde',points:3}]},
{id:'questions',label:'1b. Perguntas (idade, mês)',options:[{label:'Ambas corretas',points:0},{label:'Uma correta',points:1},{label:'Nenhuma correta',points:2}]},
{id:'commands',label:'1c. Comandos',options:[{label:'Dois corretos',points:0},{label:'Um correto',points:1},{label:'Nenhum correto',points:2}]},
{id:'gaze',label:'2. Melhor olhar',options:[{label:'Normal',points:0},{label:'Paralisia parcial',points:1},{label:'Desvio forçado / paresia total',points:2}]},
{id:'visual',label:'3. Campos visuais',options:[{label:'Sem perda',points:0},{label:'Hemianopsia parcial',points:1},{label:'Hemianopsia completa',points:2},{label:'Hemianopsia bilateral',points:3}]},
{id:'facial',label:'4. Paresia facial',options:[{label:'Normal',points:0},{label:'Leve',points:1},{label:'Parcial',points:2},{label:'Completa',points:3}]},
{id:'armL',label:'5a. Braço esquerdo',options:[{label:'Sem queda',points:0},{label:'Queda',points:1},{label:'Algum esforço',points:2},{label:'Sem esforço antigravitacional',points:3},{label:'Sem movimento',points:4}]},
{id:'armR',label:'5b. Braço direito',options:[{label:'Sem queda',points:0},{label:'Queda',points:1},{label:'Algum esforço',points:2},{label:'Sem esforço antigravitacional',points:3},{label:'Sem movimento',points:4}]},
{id:'legL',label:'6a. Perna esquerda',options:[{label:'Sem queda',points:0},{label:'Queda',points:1},{label:'Algum esforço',points:2},{label:'Sem esforço antigravitacional',points:3},{label:'Sem movimento',points:4}]},
{id:'legR',label:'6b. Perna direita',options:[{label:'Sem queda',points:0},{label:'Queda',points:1},{label:'Algum esforço',points:2},{label:'Sem esforço antigravitacional',points:3},{label:'Sem movimento',points:4}]},
{id:'ataxia',label:'7. Ataxia de membros',options:[{label:'Ausente',points:0},{label:'Em um membro',points:1},{label:'Em dois membros',points:2}]},
{id:'sensory',label:'8. Sensibilidade',options:[{label:'Normal',points:0},{label:'Redução leve/moderada',points:1},{label:'Perda grave/total',points:2}]},
{id:'language',label:'9. Linguagem',options:[{label:'Sem afasia',points:0},{label:'Afasia leve/moderada',points:1},{label:'Afasia grave',points:2},{label:'Mutismo/afasia global',points:3}]},
{id:'dysarthria',label:'10. Disartria',options:[{label:'Normal',points:0},{label:'Leve/moderada',points:1},{label:'Grave/ininteligível',points:2}]},
{id:'neglect',label:'11. Extinção/desatenção',options:[{label:'Ausente',points:0},{label:'Uma modalidade',points:1},{label:'Múltiplas modalidades',points:2}]}
];
export function nihssScore(values:Record<string,string>):{score:number|null;missing:string[];notTestable:string[]}{
 const missing:string[]=[],notTestable:string[]=[];let score=0;
 for(const item of NIHSS_ITEMS){const v=values['nihss_'+item.id];if(v==='NT'){notTestable.push(item.label);continue;}if(v===undefined||v===''){missing.push(item.label);continue;}const o=item.options.find(x=>String(x.points)===v);if(!o){missing.push(item.label);continue;}score+=o.points}
 return {score:missing.length||notTestable.length?null:score,missing,notTestable};
}
export const SOFA_SYSTEMS=['Respiratório','Coagulação','Hepático','Cardiovascular','Neurológico','Renal'] as const;
export type SOFASystem=typeof SOFA_SYSTEMS[number];
/** SOFA original (Sepsis-3), não SOFA-2. A opção descreve o achado antes de atribuir pontos. */
export const SOFA_CRITERIA:Record<SOFASystem,readonly string[]>={
 'Respiratório':['PaO₂/FiO₂ ≥400','PaO₂/FiO₂ <400','PaO₂/FiO₂ <300','PaO₂/FiO₂ <200 com suporte respiratório','PaO₂/FiO₂ <100 com suporte respiratório'],
 'Coagulação':['Plaquetas ≥150.000/µL','Plaquetas <150.000/µL','Plaquetas <100.000/µL','Plaquetas <50.000/µL','Plaquetas <20.000/µL'],
 'Hepático':['Bilirrubina <1,2 mg/dL','Bilirrubina 1,2–1,9 mg/dL','Bilirrubina 2,0–5,9 mg/dL','Bilirrubina 6,0–11,9 mg/dL','Bilirrubina >12 mg/dL'],
 'Cardiovascular':['PAM ≥70 mmHg, sem critério de vasopressor','PAM <70 mmHg, sem critério de vasopressor','Dopamina ≤5 µg/kg/min ou dobutamina em qualquer dose','Dopamina >5 a ≤15 µg/kg/min, ou adrenalina/noradrenalina ≤0,1 µg/kg/min','Dopamina >15 µg/kg/min, ou adrenalina/noradrenalina >0,1 µg/kg/min'],
 'Neurológico':['Glasgow 15','Glasgow 13–14','Glasgow 10–12','Glasgow 6–9','Glasgow <6'],
 'Renal':['Creatinina <1,2 mg/dL','Creatinina 1,2–1,9 mg/dL','Creatinina 2,0–3,4 mg/dL','Creatinina 3,5–4,9 mg/dL ou diurese <500 mL/24h','Creatinina >5,0 mg/dL ou diurese <200 mL/24h']
};
export function sofaScore(parts:Partial<Record<SOFASystem,number|null>>):{total:number|null;missing:SOFASystem[]}{
 const missing=SOFA_SYSTEMS.filter(x=>!valid(parts[x])||parts[x]!<0||parts[x]!>4);
 return {total:missing.length?null:SOFA_SYSTEMS.reduce((a,x)=>a+(parts[x]||0),0),missing};
}
