import {KABIVEN_1026 as kabiven} from './kabiven-1026-p6'

export type FormulaNutricional={id:string;nome:string;via:'enteral'|'oral'|'parenteral';tipo:string;kcalMl:number;proteinaGL:number;volumes:number[];fonte:string;edicao:string;acesso?:'central'|'periferico';mercado?:string;maxMlKgH?:number;maxMlKgDia?:number;semEletrolitosAdicionados?:boolean}
const danone='https://danonenutricia.com.br/produtos/details/'
const guiaDanone='https://www.danonehealthacademy.com.br/content/dam/sn/local/bra/academia/material-cientifico/institucional/guia-produtos-hospitalar/guia-produtos-adultos-hospitalar-2024.pdf'
const nestle='https://www.avantenestle.com.br/sites/default/files/2022-08/Pocket%20UTI%202021.pdf'
const baxter='https://guiafarmaceutico.hsl.org.br/nutricao-enteral-e-parenteral/PublishingImages/formulas-manipuladas-padronizadas-no-hsl/Guia%20de%20Produtos%20Nutricao%20Baxter.pdf'
const smof='https://www.fresenius-kabi.com/content/dam/fresenius-kabi/br/documents/bulas/medicamentos/SMOFKABIVEN%C2%AE%20e%20SMOFKABIVEN%C2%AE%20Peripheral%20%28poliamino%C3%A1cidos%20e%20glicose%20e%20emuls%C3%A3o%20lip%C3%ADdica%29%20-%20Bula%20Paciente%20%28338%20KB%29.pdf.coredownload.inline.pdf'
const clinimix='https://baxterpi.com/pi-pdf/Clinimix_PI.pdf'
const e=(id:string,nome:string,kcalMl:number,proteinaGL:number,fonte:string,volumes:number[]=[],tipo='Polimérica'):FormulaNutricional=>({id,nome,via:'enteral',tipo,kcalMl,proteinaGL,fonte,volumes,edicao:'Ficha do fabricante consultada em 29/11/2026'})
const oral=(id:string,nome:string,kcalMl:number,proteinaGL:number,volume:number,fonte:string):FormulaNutricional=>({...e(id,nome,kcalMl,proteinaGL,fonte,[volume]),via:'oral',tipo:'Suplemento oral'})
const pn=(id:string,nome:string,volume:number,kcal:number,proteina:number,fonte:string,acesso:'central'|'periferico'='central',extra:Partial<FormulaNutricional>={}):FormulaNutricional=>({id,nome,via:'parenteral',tipo:'3 em 1',kcalMl:kcal/volume,proteinaGL:proteina*1000/volume,volumes:[volume],fonte,edicao:'Bula / guia do fabricante; composição após mistura',acesso,...extra})
export const FORMULAS_NUTRICIONAIS:FormulaNutricional[]=[
 e('fresubin-original','FRESUBIN ORIGINAL',1,38,'https://www.fresubin.com/br/product/fresubin-original-tube-feed',[500,1000]),
 e('fresubin-original-fibre','FRESUBIN ORIGINAL FIBRE',1,38,'https://www.fresubin.com/br/product/fresubin-original-fibre-tube-feed',[1000]),
 e('fresubin-energy','FRESUBIN ENERGY',1.5,56,'https://www.fresubin.com/br/product/fresubin-energy-tube-feed',[500,1000]),
 e('fresubin-energy-fibre','FRESUBIN ENERGY FIBRE',1.5,56,'https://www.fresubin.com/br/product/fresubin-energy-fibre-tube-feed',[500,1000]),
 e('fresubin-hp','FRESUBIN HP ENERGY',1.5,75,'https://www.fresubin.com/br/product/fresubin-hp-energy-tube-feed'),
 e('fresubin-2hp','FRESUBIN 2 KCAL HP',2,100,'https://www.fresubin.com/br/product/fresubin-2kcal-hp',[500]),
 e('diben','DIBEN',1,46,'https://www.fresubin.com/br/product/diben',[1000],'Controle glicêmico'),
 e('diben-15','DIBEN 1.5 KCAL HP',1.5,75,'https://www.fresubin.com/br/product/diben-15-kcal-hp',[],'Controle glicêmico'),
 e('survimed','SURVIMED OPD',1,45,'https://www.fresubin.com/br/product/survimed-opd',[500,1000],'Oligomérica'),
 e('supportan','SUPPORTAN',1.5,100,'https://www.fresubin.com/br/product/supportan'),
 e('isosource15','ISOSOURCE 1.5 — SISTEMA FECHADO',1.5,63,'https://www.nestlehealthscience.com.br/marcas/isosource/1-5-sistema-fechado-1l',[1000]),
 {...e('peptamen15','PEPTAMEN 1.5 — ULTRAPAK (guia 2021)',1.5,68,nestle,[1000],'Oligomérica'),edicao:'Guia Nestlé UTI 2021 — conferir a edição do rótulo'},
 {...e('peptamenhn','PEPTAMEN HN (guia 2021)',1.3,66,nestle,[500],'Oligomérica'),edicao:'Guia Nestlé UTI 2021 — conferir a edição do rótulo'},
 {...e('novasource-hp','NOVASOURCE HIPROTEIN (guia 2021)',1.5,77,nestle,[1000]),edicao:'Guia Nestlé UTI 2021 — conferir a edição do rótulo'},
 {...e('novasourcegc','NOVASOURCE GC 1.5 (guia 2021)',1.5,75,nestle,[1000],'Controle glicêmico'),edicao:'Guia Nestlé UTI 2021 — conferir a edição do rótulo'},
 {...e('impact15','IMPACT 1.5 — ULTRAPAK (guia 2021)',1.5,94,nestle,[1000],'Imunomoduladora'),edicao:'Guia Nestlé UTI 2021 — conferir a edição do rótulo'},
 e('nutrison-ppe','NUTRISON PROTEIN PLUS ENERGY',1.5,75,danone+'Nutrison-protein-plus-energy'),
 e('nutrison-ppmf','NUTRISON PROTEIN PLUS MULTI FIBER',1.25,63,danone+'nutrison-protein-plus-multi-fiber'),
 e('nutrison-diason','NUTRISON ADVANCED DIASON',1.02,43,danone+'nutrison-advanced-diason',[],'Controle glicêmico'),
 e('nutrison-peptisorb','NUTRISON ADVANCED PEPTISORB',1,40,danone+'nutrison-advanced-peptisorb',[],'Oligomérica'),
 e('nutrison-cubison','NUTRISON ADVANCED CUBISON',1.01,56,danone+'Nutrison-advanced-Cubison'),
 oral('nutridrink-protein','NUTRIDRINK PROTEIN LÍQUIDO',1.5,92,200,guiaDanone),
 oral('nutridrink-compact','NUTRIDRINK COMPACT PROTEIN — BAUNILHA (guia 2024)',2.41,150,125,guiaDanone),
 oral('fresubin-drink','FRESUBIN 2 KCAL FIBRE DRINK — CHOCOLATE',2,100,200,'https://www.fresubin.com/br/product/fresubin-2-kcal-fibre-drink'),
 pn(kabiven.id,kabiven.nome,kabiven.volume,kabiven.kcal,kabiven.proteina,kabiven.fonte,'central',{maxMlKgH:kabiven.maxMlKgH,maxMlKgDia:kabiven.maxMlKgDia}),
 ...[[986,1100],[1477,1600],[1970,2200],[2463,2700]].map(([v,k])=>pn('smof-'+v,'SMOFKABIVEN '+v+' ML',v,k,51*v/1000,smof,'central',{maxMlKgH:2,maxMlKgDia:35})),
 ...[[1206,800],[1448,1000],[1904,1300]].map(([v,k])=>pn('smof-peri-'+v,'SMOFKABIVEN PERIPHERAL '+v+' ML',v,k,32*v/1000,smof,'periferico',{maxMlKgH:3,maxMlKgDia:40})),
 ...[[506,450],[1012,900],[1518,1350],[2025,1800],[2531,2250]].map(([v,k])=>pn('smof-extra-'+v,'SMOFKABIVEN EXTRA NITROGEN '+v+' ML',v,k,65.5*v/1000,smof,'central',{maxMlKgH:1.5,maxMlKgDia:31})),
 pn('olimel-n4','OLIMEL N4E 1000 ML',1000,700,25.3,baxter,'periferico'),
 pn('olimel-n7-1','OLIMEL N7E 1000 ML',1000,1140,44.3,baxter),
 pn('olimel-n7-2','OLIMEL N7E 2000 ML',2000,2270,88.6,baxter),
 pn('olimel-n9-1','OLIMEL N9E 1000 ML',1000,1070,56.9,baxter),
 pn('olimel-n9-2','OLIMEL N9E 2000 ML',2000,2140,113.8,baxter),
 ...[[650,620,49.4],[1000,950,75.9],[1500,1420,113.9],[2000,1900,151.9]].map(([v,k,p])=>pn('olimel-n12-'+v,'OLIMEL N12E '+v+' ML',v,k,p,baxter)),
 ...[986,1477,1970,2463].map(v=>pn('smof-ef-'+v,'SMOFKABIVEN ELECTROLYTE FREE '+v+' ML — FICHA INTERNACIONAL',v,v*1.1,v*51/1000,'https://www.fresenius-kabi.com/content/dam/fresenius-kabi/medical-nutrition/content/documents/parenteral-nutrition/SmofKabiven_Central.pdf.coredownload.inline.pdf','central',{semEletrolitosAdicionados:true,maxMlKgH:2,mercado:'Ficha internacional — conferir rótulo e disponibilidade local',edicao:'Fresenius Kabi, maio/2024; sem eletrólitos adicionados'})),
 ...[['4.25/5',340,42.5,'periferico'],['4.25/10',510,42.5,'central'],['5/15',710,50,'central'],['5/20',880,50,'central'],['6/5',410,60,'periferico'],['8/10',663,80,'central'],['8/14',797,80,'central']].map(([nome,k,p,acesso])=>pn('clinimix-'+nome,'CLINIMIX '+nome+' — RÓTULO EUA',1000,Number(k),Number(p),clinimix,acesso as 'central'|'periferico',{tipo:'2 em 1',volumes:[],mercado:'EUA — não implica disponibilidade no Brasil'})),
]
