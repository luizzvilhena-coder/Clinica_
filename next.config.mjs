import {cpSync, createReadStream, mkdirSync, realpathSync} from 'node:fs'
import {createRequire} from 'node:module'
import {dirname,join,resolve} from 'node:path'
import {pipeline} from 'node:stream/promises'
import {pathToFileURL} from 'node:url'
import {createBrotliDecompress} from 'node:zlib'

// Preparar o navegador no build para que a função não dependa de links do pnpm
// nem de carregadores ESM na inicialização. Só o executável fica comprimido.
async function prepararLeitores(){
  const carregar=createRequire(import.meta.url)
  const destino=join(process.cwd(),'portal-runtime','node_modules')
  const chromium=realpathSync(carregar.resolve('@sparticuz/chromium'))
  const bin=resolve(dirname(chromium),'../bin')
  const {unpackTar}=await import(pathToFileURL(createRequire(chromium).resolve('modern-tar/fs')).href)
  const origem=dirname(realpathSync(carregar.resolve('playwright-core')))
  mkdirSync(destino,{recursive:true})
  cpSync(origem,join(destino,'playwright-core'),{recursive:true,dereference:true,filter:p=>!p.startsWith(join(origem,'node_modules'))})
  const pasta=join(destino,'navegador')
  mkdirSync(pasta,{recursive:true})
  cpSync(join(bin,'chromium.br'),join(pasta,'chromium.br'))
  for(const pacote of ['al2023','fonts','swiftshader']){
    const dir=join(pasta,pacote)
    mkdirSync(dir,{recursive:true})
    await pipeline(createReadStream(join(bin,pacote+'.tar.br')),createBrotliDecompress(),unpackTar(dir,{strict:true}))
  }
}

export default async function config(phase){
  if(phase==='phase-production-build'&&process.env.VERCEL&&process.env.VERCEL_GIT_COMMIT_MESSAGE?.includes('[verificar-agentes]')){
    const {verificarAgentesOpenai}=await import('./scripts/verificar-agentes-openai.mjs')
    await verificarAgentesOpenai()
  }
  if(phase==='phase-production-build'||phase==='phase-development-server')await prepararLeitores()
  const arquivos=['./portal-runtime/node_modules/playwright-core/**/*','./portal-runtime/node_modules/navegador/**/*']
  return {
    outputFileTracingIncludes: { '/api/lab-diagnogest': arquivos, '/api/imagem-mobilemed': arquivos },
    images: {unoptimized:true},
  }
}
