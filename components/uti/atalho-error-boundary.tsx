'use client'

import {Component,type ErrorInfo,type ReactNode} from 'react'

type Props={nome:string;onClose:()=>void;children:ReactNode;inline?:boolean}
type State={erro:Error|null;componentes:string}

/** Impede que dados incompletos derrubem todo o painel; nada é modificado no prontuário. */
export class AtalhoErrorBoundary extends Component<Props,State>{
  state:State={erro:null,componentes:''}
  static getDerivedStateFromError(erro:Error):Partial<State>{return {erro}}
  componentDidCatch(erro:Error,informacoes:ErrorInfo){
    console.error('[P6] Falha ao renderizar '+this.props.nome,erro,informacoes.componentStack)
    this.setState({componentes:String(informacoes.componentStack||'').slice(0,1200)})
  }
  render(){
    if(!this.state.erro)return this.props.children
    return <div role="alert" className={this.props.inline?'my-2 rounded-lg border-2 border-destructive/70 bg-card p-2 text-xs text-foreground':'fixed inset-x-2 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-[12000] mx-auto max-w-lg rounded-lg border-2 border-destructive bg-card p-3 text-sm text-foreground shadow-2xl'}>
      <strong>Falha ao abrir {this.props.nome}</strong>
      <p className="mt-1 text-xs text-muted-foreground">{this.props.inline?'Erro de exibição somente neste tópico.':'Erro de exibição; os demais leitos permanecem disponíveis.'}</p>
      <p className="mt-1 break-words rounded border border-destructive/20 bg-background p-1.5 font-mono text-[10px]">{this.state.erro.name}: {this.state.erro.message.slice(0,260)}</p>
      <details className="mt-1 text-[10px]"><summary className="cursor-pointer font-semibold">Detalhes técnicos</summary><pre className="max-h-36 overflow-auto whitespace-pre-wrap break-all">{this.state.componentes}</pre></details>
      <div className="mt-2 flex flex-wrap gap-2" data-p6-acoes="linha">
        <button type="button" className="rounded-md border border-primary px-3 py-2 text-xs font-bold text-primary" onClick={()=>this.setState({erro:null,componentes:''})} data-p6-acao="secundaria">Tentar novamente</button>
        <button type="button" className="rounded-md border px-3 py-2 text-xs font-bold" onClick={this.props.onClose} data-p6-acao="secundaria">Fechar</button>
      </div>
    </div>
  }
}
