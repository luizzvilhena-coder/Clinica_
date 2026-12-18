import type {UnidadeImagem} from './portal-imagem'

// Somente no servidor de produção. Nenhuma unidade usa a conta de outra.
export function contaDoPortal(tipo:'IMAGEM'|'LAB',cnes:UnidadeImagem){
 if(process.env.VERCEL_ENV&&process.env.VERCEL_ENV!=='production')return null
 const hospital=cnes==='2694778'?'GUAMA':cnes==='2337339'?'PINOTTI':null
 if(!hospital)return null
 const chave='ECLINIC_'+tipo+'_'+hospital
 const usuario=process.env[chave+'_USUARIO']?.trim(),senha=process.env[chave+'_SENHA']
 return usuario&&senha?{usuario,senha}:null
}
