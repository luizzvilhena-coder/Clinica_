export type ConfirmacaoEmail={tipo:'codigo';token:string}|{tipo:'hash';tokenHash:string}|{tipo:'sessao';acesso:string;renovacao:string}
/** Parse only; session credentials are always verified against this project's Auth server. */
export function lerConfirmacaoEmail(raw:string,supabaseUrl:string,appOrigin:string):ConfirmacaoEmail{
 const texto=raw.trim()
 // Provider error returns contain no usable credential; do not treat them as links.
 if(/(?:[#&?])error_code=otp_expired(?:&|$)/.test(texto))throw Error('Este link já foi usado ou expirou. Ele não contém uma confirmação válida. Solicite uma nova confirmação e use somente o e-mail mais recente.')
 if(/(?:[#&?])error=access_denied(?:&|$)/.test(texto))throw Error('O Supabase recusou esta confirmação. Este endereço de erro não pode confirmar o cadastro.')
 if(/^\d{6,10}$/.test(texto))return {tipo:'codigo',token:texto}
 try{
  const url=new URL(/^localhost:3000\//i.test(texto)?'http://'+texto:texto)
  if(!['https:','http:'].includes(url.protocol))throw Error()
  const hash=new URLSearchParams(url.hash.slice(1)),acesso=hash.get('access_token'),renovacao=hash.get('refresh_token')
  if(acesso&&renovacao){
   const localhost=url.hostname==='localhost'&&url.port==='3000'
   if(!localhost&&url.origin!==appOrigin)throw Error()
   if(acesso.length>12000||renovacao.length>2000)throw Error()
   return {tipo:'sessao',acesso,renovacao}
  }
  if(url.origin===new URL(supabaseUrl).origin&&url.pathname==='/auth/v1/verify'){
   const tokenHash=url.searchParams.get('token')||url.searchParams.get('token_hash')
   if(tokenHash&&tokenHash.length<=2000)return {tipo:'hash',tokenHash}
  }
 }catch{}
 throw Error('Cole o código, o link de confirmação do e-mail ou o endereço completo do retorno em localhost.')
}
