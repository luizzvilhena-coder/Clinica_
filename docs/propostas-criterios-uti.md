# Proposta de ampliação dos critérios diagnósticos da UTI

Implementação autorizada pelo usuário: 48 novos instrumentos selecionáveis somados aos 24 existentes, totalizando 72 no catálogo diagnóstico adulto. Usam respostas estruturadas, interpretação/classificação e o histórico de avaliações do leito (entradas, resultado e data). Não é uma classificação por prevalência: reúne quadros frequentes e emergências relevantes da UTI. Definições clínicas sem escore validado são identificadas como avaliação de compatibilidade/suspeita, sem inventar pontuação numérica.

## Renal e distúrbios hidroeletrolíticos

1. Síndrome cardiorrenal — tipos 1 a 5.
2. Lesão renal aguda — definição e estágios KDIGO; comparação histórica RIFLE/AKIN.
3. Lesão tubular aguda / necrose tubular aguda — isquêmica e nefrotóxica.
4. Rabdomiólise.
5. Hiponatremia — classificação por tonicidade e volemia.
6. Síndrome da antidiurese inapropriada (SIADH).
7. Hipernatremia — classificação por volemia e mecanismo.
8. Hipercalemia — classificação de gravidade.

## Respiratório

9. Insuficiência respiratória aguda hipoxêmica.
10. Insuficiência respiratória aguda hipercápnica.
11. Pneumonia hospitalar / associada à ventilação mecânica.
12. Pneumonite química e pneumonia aspirativa — diferenciação.
13. Edema agudo de pulmão cardiogênico.
14. Tromboembolismo pulmonar — diagnóstico e estratificação hemodinâmica.
15. Exacerbação aguda de DPOC.
16. Exacerbação grave de asma / asma quase fatal.

## Circulação e infecção

17. Sepse — Sepsis-3.
18. Choque séptico — Sepsis-3.
19. Choque cardiogênico — classificação SCAI.
20. Choque hipovolêmico / hemorrágico.
21. Choque obstrutivo.
22. Anafilaxia / choque anafilático.
23. Síndrome coronariana aguda / infarto agudo do miocárdio.
24. Tamponamento cardíaco.

## Neurológico

25. Hipertensão intracraniana / herniação cerebral.
26. Estado de mal epiléptico — convulsivo e não convulsivo.
27. Acidente vascular cerebral isquêmico agudo.
28. Hemorragia intracerebral espontânea.
29. Hemorragia subaracnóidea.
30. Meningite bacteriana aguda.
31. Encefalite aguda.
32. Encefalopatia associada à sepse.

## Endócrino e metabólico

33. Cetoacidose diabética.
34. Estado hiperglicêmico hiperosmolar.
35. Hipoglicemia grave.
36. Crise adrenal.
37. Crise tireotóxica.
38. Coma mixedematoso.
39. Síndrome de realimentação.
40. Hipocalemia — classificação de gravidade.

## Hematológico e abdominal

41. Coagulação intravascular disseminada — ISTH.
42. Neutropenia febril.
43. Síndrome de lise tumoral.
44. Insuficiência hepática aguda.
45. Pancreatite aguda — diagnóstico e classificação de Atlanta.
46. Colecistite aguda — Tokyo Guidelines.
47. Hipertensão intra-abdominal / síndrome compartimental abdominal.
48. Infecção por Clostridioides difficile — classificação de gravidade.

## Observações de nomenclatura

- KDIGO/RIFLE/AKIN classificam lesão renal aguda; não comprovam necrose tubular. O item 3 deve ter avaliação etiológica própria.
- “Síndrome de Charcot” é ambíguo. Se a intenção era tríade de Charcot da colangite, colangite aguda já existe no catálogo (Tokyo TG18); não foi contada novamente.
- Alguns temas terão definições clínicas e classificação de gravidade, não um escore numérico validado. Todos os 48 foram autorizados e implementados. Cada um informa a fonte e mantém limites diagnósticos na descrição e no resultado.

## Referências para levantamento dos nomes

- AHA, Cardiorenal Syndrome: https://www.ahajournals.org/doi/10.1161/CIR.0000000000000664
- Merck, Acute Kidney Injury: https://www.merckmanuals.com/professional/nephrology/acute-kidney-injury/acute-kidney-injury-aki
- Merck, Acute Tubular Necrosis: https://www.merckmanuals.com/professional/nephrology/tubulointerstitial-diseases/acute-tubular-necrosis-atn
- MSD, Shock: https://www.msdmanuals.com/professional/critical-care-medicine/shock-and-fluid-resuscitation/shock
- MSD, Respiratory Failure: https://www.msdmanuals.com/professional/critical-care-medicine/respiratory-failure-and-mechanical-ventilation/overview-of-respiratory-failure
- Neurocritical Care Society, ENLS: https://www.neurocriticalcare.org/NCS-Learning-Center/ENLS/Protocols
- SCCM, Endocrine Emergencies: https://lms.sccm.org/AssetListing/2025-Multiprofessional-Critical-Care-Review-Adult-Online-148999/Endocrine-Emergencies-23187
- AAEM, Model of the Clinical Practice of Emergency Medicine: https://www.aaem.org/wp-content/uploads/2023/04/2019EMModel_Website.pdf

Validação: `node tests/criterios-uti.cjs` — inventário de 48 IDs/72 critérios, cenários positivos para cada instrumento e cenários de exclusão/combinação/hierarquia.
