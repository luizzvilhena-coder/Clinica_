const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')()
const rows=[]
const ctx=new Proxy({fillStyle:'',measureText:t=>({width:String(t).length*5}),fillRect(x,y,w,h){if(y>=117&&w===1107)rows.push(this.fillStyle)}},{get(o,k){return k in o?o[k]:()=>{}}})
global.document={createElement:tipo=>tipo==='canvas'?{width:0,height:0,getContext:()=>ctx,toDataURL:()=> 'data:image/jpeg;base64,/9j/2Q=='}:{click(){},remove(){}},body:{appendChild(){}}}
global.URL={createObjectURL:()=> 'blob:teste',revokeObjectURL(){}}
const timer=global.setTimeout;global.setTimeout=()=>0
try{load('lib/pdf-download.ts').downloadPrescricaoModeloPdf('teste.pdf',{nomeCompleto:'PACIENTE SINTÉTICO'},['MEDICAMENTO A 8/8H','MEDICAMENTO B 12/12H','MEDICAMENTO C SOS','CUIDADO: SINAIS VITAIS 2/2H']);assert.deepEqual(rows,['#fff','#fff','#e3eae8','#e3eae8']);console.log('OK: PDF real desenha todos os itens de horário em branco e SOS/cuidados com o tom escuro existente.')}finally{global.setTimeout=timer}
