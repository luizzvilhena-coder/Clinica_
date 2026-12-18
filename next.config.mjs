import {cpSync, mkdirSync, realpathSync} from 'node:fs'
import {createRequire} from 'node:module'
import {dirname,join,resolve} from 'node:path'

// Resolução nativa do Node para os dois leitores. Copiar os pacotes instalados
// sem os links do pnpm evita depender dos aliases de módulos do empacotador.
function prepararLeitores(){
  const carregar=createRequire(import.meta.url)
  const destino=join(process.cwd(),'portal-runtime','node_modules')
  const chromium=realpathSync(carregar.resolve('@sparticuz/chromium'))
  const tar=realpathSync(createRequire(chromium).resolve('modern-tar/fs'))
  const pacotes=[
    ['playwright-core',dirname(realpathSync(carregar.resolve('playwright-core')))],
    ['@sparticuz/chromium',resolve(dirname(chromium),'..')],
    ['modern-tar',resolve(dirname(tar),'../..')],
  ]
  mkdirSync(destino,{recursive:true})
  for(const [nome,origem] of pacotes){
    cpSync(origem,join(destino,nome),{recursive:true,dereference:true,filter:p=>!p.startsWith(join(origem,'node_modules'))})
  }
}

export default function config(phase){
  if(phase==='phase-production-build'||phase==='phase-development-server')prepararLeitores()
  const arquivos=['./portal-runtime/node_modules/**/*']
  return {
    outputFileTracingIncludes: { '/api/lab-diagnogest': arquivos, '/api/imagem-mobilemed': arquivos },
    images: {unoptimized:true},
  }
}
