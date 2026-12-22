// Dados da Revisão da Noite. Caso único "Cia. Exemplo" (valores em R$) usado nas 4 demonstrações.
// k: T = total/título, S = grupo, D = detalhe. v = valor (negativo = dedução/saída). x = nota.
var CASO = {
  nome: 'Cia. Exemplo S.A.',
  nota: 'Empresa comercial, companhia aberta, 100.000 ações. Os números fecham entre as quatro demonstrações.'
};

var DEMOS = {
DRE: {
  nome: 'DRE', sub: 'Demonstração do Resultado do Exercício (CPC 26, Lei 6.404 art. 187)',
  linhas: [
    {id:'rb', k:'T', n:'Receita Bruta de Vendas e Serviços', v:1000000, x:'Já com ICMS, PIS, COFINS e ISS embutidos. IPI não entra: não é receita da empresa'},
    {id:'ded', k:'S', n:'(−) Deduções da receita', v:-200000, x:'DDATA: Devoluções, Descontos incondicionais, Abatimentos, Tributos sobre vendas, Ajustes (AVP)'},
    {id:'ded1', k:'D', n:'Tributos sobre vendas (ICMS, PIS, COFINS)', v:-180000},
    {id:'ded2', k:'D', n:'Devoluções de vendas', v:-20000},
    {id:'rol', k:'T', n:'= Receita Líquida (ROL)', v:800000},
    {id:'cmv', k:'S', n:'(−) CMV / CPV / CSP', v:-400000, x:'CMV = EI + Compras líquidas − EF'},
    {id:'ei', k:'D', n:'Estoque inicial (EI)', v:100000},
    {id:'cl', k:'D', n:'(+) Compras líquidas', v:380000, x:'Compras 450.000 + fretes e seguros 10.000 − devoluções 20.000 − tributos recuperáveis 60.000'},
    {id:'ef', k:'D', n:'(−) Estoque final (EF)', v:-80000},
    {id:'lb', k:'T', n:'= Lucro Bruto (LOB)', v:400000},
    {id:'op', k:'S', n:'(±) Receitas e despesas operacionais', v:-130000, x:'Vendas, administrativas, financeiras, outras e equivalência patrimonial'},
    {id:'op1', k:'D', n:'Despesas com vendas', v:-80000, x:'Inclui depreciação de 10.000'},
    {id:'op2', k:'D', n:'Despesas gerais e administrativas', v:-60000, x:'Inclui depreciação de 10.000'},
    {id:'op3', k:'D', n:'Despesas financeiras', v:-30000},
    {id:'op4', k:'D', n:'Receitas financeiras', v:10000},
    {id:'op5', k:'D', n:'Outras receitas operacionais', v:10000},
    {id:'op6', k:'D', n:'Equivalência patrimonial (REP)', v:20000, x:'Receita sem caixa'},
    {id:'lair', k:'T', n:'= Resultado antes do IR e CSLL (LAIR)', v:270000},
    {id:'ir', k:'S', n:'(−) IR e CSLL', v:-81000, x:'30% do LAIR neste exemplo'},
    {id:'lap', k:'T', n:'= Lucro após IR e CSLL (LAP)', v:189000},
    {id:'part', k:'S', n:'(−) Participações', v:-19000, x:'DEAPF: Debêntures, Empregados, Administradores, Partes beneficiárias, Fundos de assistência'},
    {id:'p1', k:'D', n:'Debêntures', v:-4000},
    {id:'p2', k:'D', n:'Empregados', v:-8000},
    {id:'p3', k:'D', n:'Administradores', v:-4000},
    {id:'p4', k:'D', n:'Fundos de assistência e previdência de empregados', v:-3000},
    {id:'ll', k:'T', n:'= Lucro Líquido do Exercício', v:170000, x:'Lucro por ação = 170.000 ÷ 100.000 ações = R$ 1,70'}
  ],
  formulas: [
    'ROL = Receita bruta − deduções (devoluções, descontos incondicionais, abatimentos, tributos sobre vendas, AVP)',
    'Lucro bruto = ROL − CMV',
    'CMV = EI + Compras líquidas − EF',
    'Compras líquidas = compras + fretes e seguros − devoluções − abatimentos − tributos recuperáveis',
    'LAIR = Lucro bruto − despesas operacionais + outras receitas ± REP (resultado financeiro incluído)',
    'Lucro líquido = LAIR − IR e CSLL − participações',
    'Lucro por ação = lucro líquido ÷ número de ações'
  ]
},

DVA: {
  nome: 'DVA', sub: 'Demonstração do Valor Adicionado (CPC 09)',
  linhas: [
    {id:'rec', k:'T', n:'1. Receitas', v:990000, x:'Vendas com ICMS, IPI, PIS e COFINS incluídos; outras receitas; receitas de construção de ativos próprios; (−) PCLD (constituição) ou (+) reversão'},
    {id:'rec1', k:'D', n:'Vendas de mercadorias, produtos e serviços', v:980000, x:'Receita bruta 1.000.000 − devoluções 20.000, com os tributos dentro'},
    {id:'rec2', k:'D', n:'Outras receitas', v:10000},
    {id:'ins', k:'S', n:'2. (−) Insumos adquiridos de terceiros', v:-525000, x:'Valores BRUTOS: incluem ICMS, IPI, PIS e COFINS da compra, mesmo os recuperáveis (diferente da DRE)'},
    {id:'ins1', k:'D', n:'CMV + tributos recuperáveis da compra', v:-460000, x:'CMV da DRE 400.000 + tributos recuperáveis 60.000'},
    {id:'ins2', k:'D', n:'Materiais, energia, serviços de terceiros e outros', v:-65000},
    {id:'vab', k:'T', n:'= 3. Valor Adicionado Bruto', v:465000},
    {id:'ret', k:'S', n:'4. (−) Retenções', v:-20000, x:'DAE: depreciação, amortização, exaustão'},
    {id:'val', k:'T', n:'= 5. Valor Adicionado Líquido produzido', v:445000},
    {id:'tr', k:'S', n:'6. (+) Valor adicionado recebido em transferência', v:30000, x:'REP + receitas financeiras + outras'},
    {id:'tr1', k:'D', n:'Equivalência patrimonial', v:20000},
    {id:'tr2', k:'D', n:'Receitas financeiras', v:10000},
    {id:'vat', k:'T', n:'= 7. Valor Adicionado Total a Distribuir', v:475000},
    {id:'d1', k:'S', n:'8.1 Distribuição: Pessoal', v:70000, x:'Remuneração direta, benefícios, FGTS. O INSS patronal não fica aqui: vai em tributos'},
    {id:'d11', k:'D', n:'Remuneração direta', v:54000, x:'Salários, 13º, férias, participações de empregados e administradores'},
    {id:'d12', k:'D', n:'Benefícios', v:11000, x:'Inclui fundos de assistência dos empregados'},
    {id:'d13', k:'D', n:'FGTS', v:5000},
    {id:'d2', k:'S', n:'8.2 Distribuição: Tributos', v:201000, x:'Federais, estaduais, municipais. Valor LÍQUIDO: tributo devido menos o crédito recuperável'},
    {id:'d21', k:'D', n:'Federais (IR e CSLL 81.000 + PIS/COFINS líquidos 50.000)', v:131000},
    {id:'d22', k:'D', n:'Estaduais (ICMS líquido)', v:70000},
    {id:'d3', k:'S', n:'8.3 Distribuição: Capital de terceiros', v:34000, x:'Juros e variações cambiais passivas, aluguéis, outras'},
    {id:'d31', k:'D', n:'Juros (despesas financeiras 30.000 + debêntures 4.000)', v:34000},
    {id:'d4', k:'S', n:'8.4 Distribuição: Capital próprio', v:170000, x:'JCP, dividendos, lucros retidos ou prejuízo, participação dos não controladores'},
    {id:'d41', k:'D', n:'Dividendos', v:60000},
    {id:'d42', k:'D', n:'Lucros retidos (reserva legal 8.500 + retenção 101.500)', v:110000}
  ],
  formulas: [
    'Valor adicionado bruto = Receitas − Insumos adquiridos de terceiros',
    'Valor adicionado líquido = Bruto − Retenções (depreciação, amortização, exaustão)',
    'VA total a distribuir = Líquido + VA recebido em transferência (REP + receitas financeiras + outras)',
    'VA total a distribuir = Pessoal + Tributos + Capital de terceiros + Capital próprio',
    'Tributos na distribuição = tributos devidos − créditos recuperáveis (valor líquido)'
  ]
},

DFC: {
  nome: 'DFC', sub: 'Demonstração dos Fluxos de Caixa, método indireto (CPC 03)',
  linhas: [
    {id:'fco', k:'T', n:'Atividades Operacionais (FCO)', v:185000, x:'Direto: recebimentos de clientes − pagamentos a fornecedores, empregados e tributos. Indireto: parte do lucro (abaixo)'},
    {id:'o1', k:'D', n:'Lucro líquido do exercício', v:170000, x:'Ponto de partida do indireto'},
    {id:'o2', k:'D', n:'(+) Depreciação, amortização e exaustão', v:20000, x:'Despesas sem saída de caixa'},
    {id:'o3', k:'D', n:'(−) Equivalência patrimonial', v:-20000, x:'Ganhos e perdas sem caixa saem do lucro (REP, lucro ou prejuízo na venda de imobilizado)'},
    {id:'o4', k:'D', n:'(−) Aumento de contas a receber', v:-30000},
    {id:'o5', k:'D', n:'(+) Redução de estoques', v:20000, x:'Estoque caiu de 100.000 para 80.000'},
    {id:'o6', k:'D', n:'(+) Aumento de fornecedores', v:15000},
    {id:'o7', k:'D', n:'(+) Aumento de tributos a recolher', v:10000},
    {id:'fci', k:'T', n:'Atividades de Investimento (FCI)', v:-70000},
    {id:'i1', k:'D', n:'(−) Compra de imobilizado', v:-80000, x:'Compra e venda de imobilizado, intangível e investimentos'},
    {id:'i2', k:'D', n:'(+) Venda de imobilizado (valor recebido)', v:10000, x:'O valor recebido entra aqui; o ganho ou perda sai do operacional'},
    {id:'fcf', k:'T', n:'Atividades de Financiamento (FCF)', v:5000},
    {id:'f1', k:'D', n:'(+) Aumento de capital em dinheiro', v:50000, x:'Emissão e resgate de ações e debêntures'},
    {id:'f2', k:'D', n:'(+) Empréstimos obtidos', v:40000},
    {id:'f3', k:'D', n:'(−) Pagamento de empréstimos', v:-20000},
    {id:'f4', k:'D', n:'(−) Dividendos pagos', v:-60000, x:'Dividendos e JCP pagos: financiamento (ou operacional, de forma consistente)'},
    {id:'f5', k:'D', n:'(−) Compra de ações próprias (tesouraria)', v:-5000},
    {id:'var', k:'T', n:'= FCO + FCI + FCF = Variação de caixa e equivalentes', v:120000},
    {id:'si', k:'S', n:'(+) Saldo inicial de caixa e equivalentes', v:40000},
    {id:'sf', k:'T', n:'= Saldo final de caixa e equivalentes', v:160000, x:'Tem de bater com o caixa do balanço'}
  ],
  formulas: [
    'Variação de caixa = FCO + FCI + FCF',
    'Saldo final = saldo inicial + variação de caixa',
    'FCO indireto = lucro líquido + depreciação ± ganhos e perdas sem caixa ± variação do capital de giro operacional',
    'Ativo operacional sobe = caixa cai. Passivo operacional sobe = caixa sobe',
    'Caixa e equivalentes = dinheiro, depósitos à vista e aplicações de altíssima liquidez com prazo de até 3 meses da aquisição'
  ]
},

DMPL: {
  nome: 'DMPL', sub: 'Demonstração das Mutações do Patrimônio Líquido (CPC 26)', tabela: 1,
  cols: ['Capital social', 'Reservas de capital', 'Reservas de lucros', 'Aj. aval. patrimonial', 'Ações em tesouraria', 'Lucros acumulados', 'Total'],
  rows: [
    ['Saldo inicial', 500000, 30000, 120000, 10000, -15000, 0, 645000],
    ['Aumento de capital em dinheiro', 50000, null, null, null, null, null, 50000],
    ['Compra de ações próprias', null, null, null, null, -5000, null, -5000],
    ['Outros resultados abrangentes', null, null, null, 5000, null, null, 5000],
    ['Lucro líquido do exercício', null, null, null, null, null, 170000, 170000],
    ['Reserva legal (5%)', null, null, 8500, null, null, -8500, 0],
    ['Dividendos', null, null, null, null, null, -60000, -60000],
    ['Retenção de lucros', null, null, 101500, null, null, -101500, 0],
    ['Saldo final', 550000, 30000, 230000, 15000, -20000, 0, 805000]
  ],
  tnota: 'Dividendo mínimo = 25% × (170.000 − 8.500) = 40.375. Foram declarados 60.000, acima do mínimo.',
  formulas: [
    'Saldo final = saldo inicial ± ajustes de exercícios anteriores + aumentos − reduções + lucro líquido − dividendos',
    'Reserva legal = 5% do lucro líquido, até 20% do capital social',
    'Dividendo mínimo = 25% × (lucro líquido − reserva legal), se o estatuto for omisso',
    'Destinação do lucro: reserva legal, outras reservas, dividendos, retenção. O saldo de lucros acumulados termina em zero',
    'Cada linha soma na horizontal; transferência entre colunas tem total zero'
  ]
}
,
BP: {
  nome: 'BP', rot: 'Balanço', sub: 'Balanço Patrimonial (Lei 6.404, art. 178; CPC 26)', complemento: 1,
  linhas: [
    {id:'ac', k:'T', n:'Ativo Circulante', v:520000, x:'Disponibilidades e direitos realizáveis até o fim do exercício seguinte (ou no ciclo operacional, se maior)'},
    {id:'a1', k:'D', n:'Caixa e equivalentes de caixa', v:160000, x:'Era 40.000. Variação de 120.000 = DFC (saldo final)'},
    {id:'a2', k:'D', n:'Clientes', v:250000, x:'Era 220.000. Aumento de 30.000: subtrai do caixa na DFC'},
    {id:'a3', k:'D', n:'Estoques', v:80000, x:'Era 100.000. Redução de 20.000: soma na DFC e fecha o CMV da DRE'},
    {id:'a4', k:'D', n:'Tributos a recuperar', v:30000, x:'Sem variação no ano. Têm origem no ICMS, PIS e COFINS recuperáveis das compras'},
    {id:'anc', k:'T', n:'Ativo Não Circulante', v:685000, x:'Realizável a longo prazo, investimentos, imobilizado e intangível (neste exemplo, realizável a longo prazo = 0)'},
    {id:'b1', k:'D', n:'Investimentos (equivalência patrimonial)', v:125000, x:'Era 100.000. +20.000 de REP (DRE) e +5.000 do ajuste de avaliação patrimonial (DMPL)'},
    {id:'b2', k:'D', n:'Imobilizado (líquido da depreciação acumulada)', v:520000, x:'Era 470.000. +80.000 compra − 10.000 venda − 20.000 depreciação'},
    {id:'b3', k:'D', n:'Intangível', v:40000, x:'Sem variação no ano'},
    {id:'at', k:'T', n:'= Total do Ativo', v:1205000},
    {id:'pc', k:'T', n:'Passivo Circulante', v:260000, x:'Obrigações com vencimento até o fim do exercício seguinte (ou no ciclo operacional, se maior)'},
    {id:'c1', k:'D', n:'Fornecedores', v:135000, x:'Era 120.000. Aumento de 15.000: soma no caixa operacional (DFC)'},
    {id:'c2', k:'D', n:'Obrigações trabalhistas e sociais', v:30000, x:'Sem variação no ano'},
    {id:'c3', k:'D', n:'Tributos a recolher', v:55000, x:'Era 45.000. Aumento de 10.000: soma no caixa operacional (DFC)'},
    {id:'c4', k:'D', n:'Empréstimos (curto prazo)', v:40000},
    {id:'pnc', k:'T', n:'Passivo Não Circulante', v:140000, x:'Obrigações com vencimento depois do exercício seguinte'},
    {id:'d1', k:'D', n:'Empréstimos (longo prazo)', v:140000, x:'Empréstimos totais: era 160.000, agora 180.000 (+40.000 obtidos − 20.000 pagos, na DFC)'},
    {id:'pl', k:'T', n:'Patrimônio Líquido', v:805000, x:'Igual ao total do saldo final da DMPL'},
    {id:'e1', k:'D', n:'Capital social', v:550000},
    {id:'e2', k:'D', n:'Reservas de capital', v:30000},
    {id:'e3', k:'D', n:'Ajustes de avaliação patrimonial', v:15000},
    {id:'e4', k:'D', n:'Reservas de lucros', v:230000},
    {id:'e5', k:'D', n:'(−) Ações em tesouraria', v:-20000},
    {id:'pt', k:'T', n:'= Total do Passivo + Patrimônio Líquido', v:1205000, x:'Tem de ser igual ao total do ativo'}
  ],
  formulas: [
    'Ativo = Passivo exigível (circulante + não circulante) + Patrimônio líquido',
    'Patrimônio líquido = Ativo − Passivo exigível',
    'Capital circulante líquido = Ativo circulante − Passivo circulante (520.000 − 260.000 = 260.000)',
    'Liquidez corrente = Ativo circulante ÷ Passivo circulante (520.000 ÷ 260.000 = 2,0)',
    'Variação do caixa no BP = saldo final − saldo inicial = variação da DFC (160.000 − 40.000 = 120.000)'
  ]
},

CT: {
  nome: 'CT', rot: 'Contas', sub: 'Natureza das contas: grupo e saldo normal', complemento: 1, contas: 1,
  cols: ['Conta', 'Grupo', 'Natureza'],
  rows: [
    ['Caixa', 'Ativo circulante', 'Devedora'],
    ['Clientes', 'Ativo circulante', 'Devedora'],
    ['PCLD (provisão para devedores duvidosos)', 'Ativo circulante (retificadora)', 'Credora'],
    ['Estoques', 'Ativo circulante', 'Devedora'],
    ['Tributos a recuperar', 'Ativo circulante', 'Devedora'],
    ['Investimentos (coligadas e controladas)', 'Ativo não circulante', 'Devedora'],
    ['Imobilizado', 'Ativo não circulante', 'Devedora'],
    ['Depreciação acumulada', 'Ativo não circulante (retificadora)', 'Credora'],
    ['Intangível', 'Ativo não circulante', 'Devedora'],
    ['Fornecedores', 'Passivo circulante', 'Credora'],
    ['Salários a pagar', 'Passivo circulante', 'Credora'],
    ['Tributos a recolher', 'Passivo circulante', 'Credora'],
    ['Dividendos a pagar', 'Passivo circulante', 'Credora'],
    ['Empréstimos de longo prazo', 'Passivo não circulante', 'Credora'],
    ['Capital social', 'Patrimônio líquido', 'Credora'],
    ['Reservas de capital', 'Patrimônio líquido', 'Credora'],
    ['Reservas de lucros', 'Patrimônio líquido', 'Credora'],
    ['Ações em tesouraria', 'Patrimônio líquido (retificadora)', 'Devedora'],
    ['Prejuízos acumulados', 'Patrimônio líquido (retificadora)', 'Devedora'],
    ['Receita de vendas', 'Resultado (receita)', 'Credora'],
    ['Devoluções de vendas', 'Resultado (dedução da receita)', 'Devedora'],
    ['Tributos sobre vendas', 'Resultado (dedução da receita)', 'Devedora'],
    ['CMV', 'Resultado (custo)', 'Devedora'],
    ['Despesas administrativas e com vendas', 'Resultado (despesa)', 'Devedora'],
    ['Despesas financeiras', 'Resultado (despesa)', 'Devedora'],
    ['Receitas financeiras', 'Resultado (receita)', 'Credora'],
    ['Despesa de depreciação', 'Resultado (despesa)', 'Devedora'],
    ['Despesa com IR e CSLL', 'Resultado (despesa)', 'Devedora']
  ],
  formulas: [
    'Ativo e despesas (inclusive custos): natureza devedora',
    'Passivo, patrimônio líquido e receitas: natureza credora',
    'Conta retificadora tem natureza contrária à do grupo em que aparece',
    'Débito aumenta ativo e despesa; crédito aumenta passivo, PL e receita',
    'Devedora e credora falam do saldo normal da conta, não de ela ser boa ou ruim'
  ]
}
};

var ORDEM = ['DRE', 'DVA', 'DFC'];
var COMPL = ['DMPL', 'BP', 'CT'];

var LIGACOES = [
  ['Lucro líquido 170.000', 'DRE (última linha) → DFC (ponto de partida do indireto) → DMPL (coluna de lucros acumulados) → DVA (capital próprio: dividendos 60.000 + retido 110.000).'],
  ['Depreciação 20.000', 'DRE (dentro das despesas) → DFC (soma de volta, +20.000) → DVA (retenções, item 4).'],
  ['Equivalência patrimonial 20.000', 'DRE (operacional, receita sem caixa) → DFC (subtrai do lucro, −20.000) → DVA (item 6, recebido em transferência).'],
  ['Dividendos 60.000', 'DMPL (reduz lucros acumulados) → DFC (financiamento, −60.000) → DVA (capital próprio).'],
  ['Aumento de capital 50.000', 'DMPL (coluna capital social) → DFC (financiamento, +50.000). Não passa pela DRE nem pela DVA.'],
  ['Ações próprias 5.000', 'DMPL (tesouraria, negativa) → DFC (financiamento, −5.000).'],
  ['Tributos', 'DRE: tributos sobre vendas 180.000 + IR e CSLL 81.000. DVA: 201.000, líquido do crédito recuperável de 60.000.'],
  ['Juros e debêntures', 'DRE: despesas financeiras 30.000 e debêntures 4.000. DVA: 34.000 em capital de terceiros.'],
  ['Caixa', 'DFC: variação de 120.000, de 40.000 para 160.000. O saldo final de 160.000 é o caixa do balanço (BP).'],
  ['Patrimônio líquido final 805.000', 'DMPL (total da última linha) → BP (patrimônio líquido, em cada conta: capital 550.000, reservas de capital 30.000, ajustes 15.000, reservas de lucros 230.000, tesouraria −20.000).'],
  ['Clientes, estoques e fornecedores', 'BP: clientes 220.000 → 250.000 (−30.000 na DFC); estoques 100.000 → 80.000 (+20.000 na DFC); fornecedores 120.000 → 135.000 (+15.000 na DFC).'],
  ['Imobilizado', 'BP: 470.000 → 520.000. DFC: +80.000 de compra e −10.000 de venda (investimento). DRE e DFC: −20.000 de depreciação.'],
  ['Investimentos', 'BP: 100.000 → 125.000. +20.000 de REP (DRE, subtraída na DFC) e +5.000 de ajuste de avaliação patrimonial (DMPL).'],
  ['Empréstimos', 'BP: 160.000 → 180.000. DFC (financiamento): +40.000 obtidos e −20.000 pagos.'],
  ['Valor adicionado 475.000', 'DVA: item 7 = item 8. Na DRE só o lucro 170.000 aparece; a DVA mostra também pessoal, tributos e juros.']
];

// Quiz Certo/Errado: r = true (Certo) ou false (Errado). 4 certos e 4 errados por demonstração.
var QUIZ = [
 {id:'dre1', d:'DRE', r:true,  t:'Os descontos incondicionais concedidos reduzem a receita bruta na DRE, enquanto os descontos condicionais (financeiros) são despesas financeiras.', e:'Desconto incondicional é dedução da receita (DDATA). O condicional depende de evento futuro e é despesa financeira.'},
 {id:'dre2', d:'DRE', r:false, t:'O IR e a CSLL são deduzidos da receita bruta para se chegar à receita líquida.', e:'IR e CSLL incidem sobre o lucro e ficam abaixo do LAIR. Só os tributos sobre vendas deduzem a receita.'},
 {id:'dre3', d:'DRE', r:true,  t:'O tributo recuperável incidente na compra de mercadorias não compõe o CMV.', e:'Ele vai para o ativo (tributos a recuperar). O CMV usa compras líquidas dos tributos recuperáveis.'},
 {id:'dre4', d:'DRE', r:false, t:'O resultado de equivalência patrimonial é apresentado na DRE depois do LAIR, como resultado não operacional.', e:'A equivalência patrimonial é operacional e entra antes do LAIR.'},
 {id:'dre5', d:'DRE', r:true,  t:'O ajuste a valor presente (AVP) relativo às vendas a prazo é apresentado como dedução da receita bruta.', e:'O AVP integra o DDATA, o grupo das deduções da receita.'},
 {id:'dre6', d:'DRE', r:false, t:'As participações de empregados e administradores no lucro são deduzidas antes do IR e da CSLL, dentro do resultado operacional.', e:'As participações (DEAPF) vêm depois do lucro após IR e CSLL.'},
 {id:'dre7', d:'DRE', r:true,  t:'O lucro por ação é obtido dividindo o lucro líquido do exercício pelo número de ações do capital social.', e:'É a última informação da DRE nas companhias abertas.'},
 {id:'dre8', d:'DRE', r:false, t:'O frete pago na venda das mercadorias integra o CMV, assim como o frete pago na compra.', e:'Frete sobre compras compõe o custo do estoque. Frete sobre vendas é despesa com vendas.'},

 {id:'dva1', d:'DVA', r:true,  t:'Na DVA, os insumos adquiridos de terceiros são apresentados com os tributos da compra, inclusive os recuperáveis.', e:'Valores brutos na DVA. Na distribuição aparece só o tributo líquido do crédito.'},
 {id:'dva2', d:'DVA', r:false, t:'A depreciação é apresentada na DVA como insumo adquirido de terceiros.', e:'Depreciação é retenção (item 4), não insumo.'},
 {id:'dva3', d:'DVA', r:true,  t:'A receita financeira compõe o valor adicionado recebido em transferência.', e:'Item 6: REP, receitas financeiras e outras.'},
 {id:'dva4', d:'DVA', r:false, t:'O INSS patronal é classificado, na distribuição do valor adicionado, como Pessoal.', e:'O INSS patronal é tributo federal. Em Pessoal ficam remuneração direta, benefícios e FGTS.'},
 {id:'dva5', d:'DVA', r:true,  t:'O valor adicionado total a distribuir é igual à soma de pessoal, tributos, remuneração de capitais de terceiros e remuneração de capitais próprios.', e:'Item 7 = item 8 (PTJL).'},
 {id:'dva6', d:'DVA', r:false, t:'Os aluguéis pagos pela empresa são classificados como insumos adquiridos de terceiros.', e:'Aluguel é remuneração de capital de terceiros, junto com os juros.'},
 {id:'dva7', d:'DVA', r:true,  t:'Na DVA, a receita de vendas é apresentada com os tributos incidentes sobre ela, os quais reaparecem na distribuição.', e:'Receita bruta com ICMS, PIS e COFINS; os tributos voltam em Tributos, no item 8.'},
 {id:'dva8', d:'DVA', r:false, t:'A DVA é de elaboração obrigatória para todas as sociedades limitadas.', e:'A obrigatoriedade é das companhias abertas.'},

 {id:'dfc1', d:'DFC', r:true,  t:'No método indireto, o aumento de contas a receber de clientes reduz o fluxo de caixa operacional.', e:'Ativo sobe, caixa cai: subtrai do lucro.'},
 {id:'dfc2', d:'DFC', r:false, t:'O pagamento de dividendos é sempre classificado como atividade de financiamento.', e:'Pode ser financiamento ou operacional, desde que a classificação seja consistente. Por isso "sempre" está errado.'},
 {id:'dfc3', d:'DFC', r:true,  t:'A aquisição de ações da própria empresa (tesouraria) é atividade de financiamento.', e:'Mexe com o capital dos sócios: financiamento.'},
 {id:'dfc4', d:'DFC', r:false, t:'No método indireto, a depreciação é somada ao lucro porque representa uma entrada de caixa no período.', e:'Ela é somada de volta por ser despesa sem saída de caixa. Não é entrada.'},
 {id:'dfc5', d:'DFC', r:true,  t:'Aplicação financeira de alta liquidez e risco insignificante de mudança de valor, com vencimento em 60 dias da data da aquisição, é equivalente de caixa.', e:'Equivalente de caixa: prazo de até 3 meses da data da aquisição.'},
 {id:'dfc6', d:'DFC', r:false, t:'Os métodos direto e indireto produzem fluxos de caixa operacionais de valores diferentes.', e:'O FCO é o mesmo. Muda só a forma de apresentar.'},
 {id:'dfc7', d:'DFC', r:true,  t:'A compra de imobilizado financiada diretamente pelo fornecedor, sem uso de caixa, não integra a DFC e deve ser divulgada em nota explicativa.', e:'Transações sem caixa ficam fora da DFC.'},
 {id:'dfc8', d:'DFC', r:false, t:'O valor recebido na venda de imobilizado é atividade operacional, e o lucro apurado na venda é somado ao lucro líquido.', e:'O valor recebido é investimento. O ganho é subtraído do lucro no operacional (não tem caixa próprio).'},

 {id:'dmp1', d:'DMPL', r:true,  t:'Os ajustes de avaliação patrimonial são registrados diretamente no patrimônio líquido, sem passar pela DRE.', e:'Outros resultados abrangentes não passam pelo resultado.'},
 {id:'dmp2', d:'DMPL', r:false, t:'As ações em tesouraria aumentam o patrimônio líquido.', e:'Elas reduzem o PL e aparecem com sinal negativo.'},
 {id:'dmp3', d:'DMPL', r:true,  t:'Nas sociedades por ações, o saldo de lucros acumulados deve ser integralmente destinado, terminando o exercício zerado.', e:'Reservas ou dividendos: não sobra saldo de lucros acumulados.'},
 {id:'dmp4', d:'DMPL', r:false, t:'A reserva legal corresponde a 10% do lucro líquido do exercício e não tem limite.', e:'São 5% do lucro líquido, até 20% do capital social.'},
 {id:'dmp5', d:'DMPL', r:true,  t:'O ajuste de exercício anterior decorrente de mudança de política contábil afeta o saldo inicial do patrimônio líquido, e não o resultado do exercício.', e:'Ajustes de exercícios anteriores passam pelo saldo inicial.'},
 {id:'dmp6', d:'DMPL', r:false, t:'A transferência de lucros acumulados para reserva legal altera o total do patrimônio líquido.', e:'É transferência entre contas do PL, com total zero.'},
 {id:'dmp7', d:'DMPL', r:true,  t:'O prejuízo do exercício é absorvido primeiro pelos lucros acumulados, depois pelas reservas de lucros e pela reserva legal, e só então pelas reservas de capital.', e:'Ordem: lucros acumulados, reservas de lucros, reserva legal e reservas de capital.'},
 {id:'dmp8', d:'DMPL', r:false, t:'O ágio na emissão de ações é reserva de lucros, formada com a destinação do lucro líquido.', e:'É reserva de capital e não passa pelo resultado.'},

 {id:'bp1', d:'BP', r:true,  t:'No balanço patrimonial, as contas do ativo são dispostas em ordem decrescente de grau de liquidez.', e:'O que vira dinheiro mais rápido vem primeiro.'},
 {id:'bp2', d:'BP', r:false, t:'O passivo circulante reúne apenas as obrigações com vencimento em até 90 dias.', e:'Circulante é o que vence até o fim do exercício seguinte (ou no ciclo operacional, se maior).'},
 {id:'bp3', d:'BP', r:true,  t:'A depreciação acumulada é conta retificadora do ativo imobilizado e tem natureza credora.', e:'Retificadora tem natureza contrária à do grupo: o ativo é devedor, ela é credora.'},
 {id:'bp4', d:'BP', r:false, t:'As ações em tesouraria são apresentadas no ativo, como investimento da própria companhia.', e:'Ações em tesouraria reduzem o patrimônio líquido.'},
 {id:'bp5', d:'BP', r:true,  t:'O investimento em coligada avaliado pela equivalência patrimonial é classificado no ativo não circulante, no subgrupo investimentos.', e:'É participação de caráter permanente.'},
 {id:'bp6', d:'BP', r:false, t:'O dividendo mínimo obrigatório declarado e ainda não pago permanece no patrimônio líquido até o pagamento.', e:'Ele já é obrigação com os acionistas e fica no passivo circulante.'},
 {id:'bp7', d:'BP', r:true,  t:'O total do ativo é igual ao total do passivo exigível somado ao patrimônio líquido.', e:'A = P + PL.'},
 {id:'bp8', d:'BP', r:false, t:'Os direitos realizáveis em prazo superior a 12 meses são sempre classificados no ativo não circulante, ainda que o ciclo operacional da empresa seja mais longo.', e:'Se o ciclo operacional for maior que 12 meses, vale o ciclo para definir o circulante.'},

 {id:'ct1', d:'CT', r:true,  t:'A conta Caixa tem natureza devedora.', e:'Ativo tem saldo normal devedor.'},
 {id:'ct2', d:'CT', r:false, t:'A PCLD (provisão para créditos de liquidação duvidosa) tem natureza devedora, por integrar o ativo.', e:'É retificadora do ativo, então tem natureza credora.'},
 {id:'ct3', d:'CT', r:true,  t:'A conta CMV tem natureza devedora.', e:'Custos e despesas são devedores.'},
 {id:'ct4', d:'CT', r:false, t:'As receitas financeiras têm natureza devedora, por aumentarem o ativo.', e:'Receita tem natureza credora.'},
 {id:'ct5', d:'CT', r:true,  t:'As ações em tesouraria são retificadoras do patrimônio líquido e têm natureza devedora.', e:'O PL é credor; a retificadora é devedora.'},
 {id:'ct6', d:'CT', r:false, t:'A conta Fornecedores tem natureza devedora.', e:'É passivo, de natureza credora.'},
 {id:'ct7', d:'CT', r:true,  t:'Os prejuízos acumulados aparecem no patrimônio líquido com natureza devedora.', e:'Reduzem o PL, que é credor.'},
 {id:'ct8', d:'CT', r:false, t:'As devoluções de vendas têm natureza credora, pois pertencem ao grupo das receitas.', e:'São deduções da receita, de natureza devedora.'}
];
