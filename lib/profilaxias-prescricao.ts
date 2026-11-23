import type {LeitoState} from './uti'
const normal=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
export function lerProfilaxiaPrescrita(texto:string):{campo:'lamgTxt'|'tevTxt';nome:string;texto:string}|null{
 const n=normal(texto).replace(/^\s*(?:\d+[.)-]\s*|\(mav\)\s*)/,'').trim()
 if(/\b(?:stop|suspens[ao]|suspendid[oa]|contraindicad[oa]|alergia|nao (?:usar|prescrever|administrar))\b/.test(n))return null
 const protetor=/^(omeprazol|pantoprazol|famotidina)\b/.exec(n)?.[1]
 if(protetor)return {campo:'lamgTxt',nome:protetor[0].toUpperCase()+protetor.slice(1),texto:texto.trim()}
 if(/^(?:enoxaparina|enoxa|clexane|heparina|hnf)\b/.test(n)&&!/^heparina\s+(?:fracionada|de\s+baixo\s+peso)/.test(n)){
  const enoxa=/^(?:enoxaparina|enoxa|clexane)\b/.test(n)
  const valor=enoxa?texto.replace(/\b(?:enoxa|clexane)\b/i,'Enoxaparina'):texto.replace(/\b(?:hnf|heparina(?:\s+s[óo]dica|\s+n[aã]o\s+fracionada)?)\b/i,'Heparina não fracionada')
  return {campo:'tevTxt',nome:enoxa?'Enoxaparina':'Heparina não fracionada',texto:valor.trim()}
 }
 return null
}
/** Copy an active prescription into the existing prophylaxis controls. The
 * original order retains its dose/route; no dose or new order is inferred. */
export function aplicarProfilaxiasPrescritas(s:LeitoState,itens:string[],ignorar:string[]=[]):LeitoState{
 const next={...s}
 for(const texto of itens){
  const perfil=lerProfilaxiaPrescrita(texto)
  if(!perfil||ignorar.includes(perfil.campo))continue
  next[perfil.campo]=perfil.texto
  next[perfil.campo==='lamgTxt'?'lamgSim':'tevSim']=true
 }
 return next
}
