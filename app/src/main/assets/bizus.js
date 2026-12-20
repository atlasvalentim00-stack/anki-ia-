// Bizus: b = bizu (do bizurário); p = por quê; e = exemplo na Cia. Exemplo; g = pegadinha da banca; f = base.
var BIZUS = {
 "DRE": [
  {
   "b": "<b>DDATA:</b> Devoluções, Descontos incondicionais, Abatimentos, Tributos sobre vendas, Ajustes (AVP).",
   "p": "São os valores que reduzem a receita bruta e levam à receita líquida.",
   "e": "Cia. Exemplo: 1.000.000 − 180.000 (tributos) − 20.000 (devoluções) = 800.000.",
   "g": "IR e CSLL não estão aqui, e o desconto condicional também não.",
   "f": "Lei 6.404, art. 187, I."
  },
  {
   "b": "<b>DEAPF:</b> Debêntures, Empregados, Administradores, Partes beneficiárias, Fundos de assistência.",
   "p": "As participações são calculadas sobre o lucro que sobra depois do IR.",
   "e": "189.000 (lucro após IR) − 19.000 de participações = 170.000.",
   "g": "Elas ficam abaixo do IR e da CSLL, nunca antes do LAIR.",
   "f": "Lei 6.404, arts. 187, VI, e 190."
  },
  {
   "b": "Desconto condicional é despesa financeira: não deduz a receita.",
   "p": "O desconto condicional depende de um evento futuro (pagar antes do prazo): é decisão financeira, não mudança de preço.",
   "e": "Desconto de 2.000 por pagamento antecipado: despesa financeira de 2.000; a receita continua cheia.",
   "g": "Leia se o desconto é incondicional (dedução da receita) ou condicional (despesa financeira)."
  },
  {
   "b": "Tributos sobre o lucro (IR e CSLL) ficam abaixo do LAIR, nunca nas deduções.",
   "p": "Esses tributos incidem sobre o lucro, que só existe depois das despesas.",
   "e": "30% × 270.000 = 81.000, calculado depois do LAIR.",
   "g": "Colocar IR nas deduções da receita é erro: lá ficam só os tributos sobre vendas."
  },
  {
   "b": "<b>Tributo recuperável não é custo:</b> o ICMS, IPI, PIS e COFINS pagos na compra e compensáveis vão para o ativo (tributos a recuperar) e saem do CMV. Na DVA é o contrário: o insumo entra pelo valor bruto, com os tributos.",
   "p": "Se o tributo será compensado depois, não é gasto da empresa: é um ativo (tributos a recuperar).",
   "e": "Compras de 450.000 com 60.000 recuperáveis: as compras líquidas saem a 380.000 (450.000 + 10.000 de frete − 20.000 de devoluções − 60.000).",
   "g": "Na DVA o insumo entra bruto, com o tributo; na DRE, não.",
   "f": "CPC 16 (Estoques)."
  },
  {
   "b": "Tributos sobre vendas (ICMS, PIS, COFINS, ISS) estão dentro da receita bruta e saem nas deduções. Já IR e CSLL incidem sobre o lucro.",
   "p": "O preço de venda já os inclui: a empresa só repassa ao governo.",
   "e": "A receita bruta de 1.000.000 contém 180.000 de ICMS, PIS e COFINS, que saem nas deduções.",
   "g": "O IPI não faz parte da receita bruta, porque não é receita da empresa."
  },
  {
   "b": "Equivalência patrimonial é resultado operacional (despesa ou receita), não vem depois do LAIR.",
   "p": "A participação em coligada ou controlada é atividade da empresa, e esse resultado fica entre as receitas e despesas operacionais.",
   "e": "REP de 20.000 entra antes do LAIR e não gera caixa.",
   "g": "Não é resultado não operacional depois do LAIR.",
   "f": "CPC 18."
  },
  {
   "b": "Ordem do que vem antes do lucro: despesas com vendas, gerais e administrativas, financeiras líquidas, outras operacionais e equivalência.",
   "p": "Primeiro vêm as despesas da operação, depois o resultado financeiro e as demais.",
   "e": "−80.000 vendas, −60.000 administrativas, −30.000 despesas financeiras, +10.000 receitas financeiras, +10.000 outras, +20.000 REP = −130.000."
  },
  {
   "b": "Lucro por ação = lucro líquido ÷ nº de ações. Operações descontinuadas aparecem em linha separada, após o lucro das continuadas.",
   "p": "O lucro por ação mostra o ganho de cada ação, e as operações descontinuadas ficam à parte para não distorcer o resultado das continuadas.",
   "e": "170.000 ÷ 100.000 ações = R$ 1,70.",
   "f": "CPC 41 e CPC 31."
  },
  {
   "b": "<b>Frete:</b> sobre compras integra o custo do estoque; sobre vendas é despesa com vendas.",
   "p": "O frete da compra é gasto para deixar a mercadoria pronta para venda, então integra o custo do estoque.",
   "e": "Os 10.000 de frete da compra aumentam as compras líquidas.",
   "g": "O frete da entrega ao cliente é despesa com vendas.",
   "f": "CPC 16."
  },
  {
   "b": "<b>Depreciação:</b> da fábrica compõe o CPV; da área administrativa é despesa administrativa.",
   "p": "Segue o uso do bem: a fábrica produz o produto (custo) e a administração é despesa.",
   "e": "Na Cia. Exemplo, 10.000 em vendas e 10.000 em administrativas (20.000 no total).",
   "g": "A depreciação da fábrica não vai direto para despesa."
  },
  {
   "b": "Perda estimada com crédito de liquidação duvidosa é despesa operacional, não dedução da receita.",
   "p": "É estimativa de perda por falta de pagamento: uma despesa, não um desconto no preço.",
   "g": "Devolução e abatimento reduzem a receita; a PCLD é despesa operacional."
  },
  {
   "b": "<b>JCP:</b> contabilmente é distribuição de lucro (reduz o PL e aparece na DMPL); a economia de IR e CSLL é que vai para a DRE.",
   "p": "Os sócios recebem o JCP como remuneração do capital, então contabilmente é distribuição de lucro (DMPL).",
   "e": "Com IR e CSLL a 34%, um JCP de 10.000 gera economia de 3.400, que reduz a despesa de tributos na DRE.",
   "g": "O que vai para a DRE é o efeito fiscal, e não o JCP.",
   "f": "Lei 9.249/95, art. 9º."
  }
 ],
 "DVA": [
  {
   "b": "<b>CMV na DVA = CMV + tributos da compra, recuperáveis ou não.</b> Na DRE é o oposto: CMV sem os recuperáveis.",
   "p": "A DVA mostra o que a empresa pagou a terceiros, e o tributo da compra também foi pago a terceiros, mesmo sendo recuperável.",
   "e": "Na DRE o CMV é 400.000; na DVA os insumos de mercadoria são 460.000 (inclui 60.000 recuperáveis).",
   "g": "Comparando DRE e DVA, o CMV da DVA é maior.",
   "f": "CPC 09."
  },
  {
   "b": "<b>Tributos recuperáveis:</b> entram nos insumos (valor bruto, com ICMS, IPI, PIS e COFINS), mas na distribuição só aparece o tributo líquido (devido − crédito). Assim as duas pontas fecham.",
   "p": "O crédito reduz o tributo que a empresa de fato deixa para o governo.",
   "e": "Tributos sobre vendas 180.000 − créditos 60.000 = 120.000 na distribuição.",
   "g": "Somar o tributo bruto na distribuição faz o item 8 passar do item 7."
  },
  {
   "b": "Na DRE o CMV exclui o tributo recuperável; na DVA o insumo o inclui. Por isso a receita e os insumos da DVA são maiores que na DRE.",
   "p": "A receita da DVA traz os tributos de venda e os insumos trazem os tributos de compra; a diferença volta como tributo líquido na distribuição.",
   "e": "DVA: vendas 980.000 e insumos de mercadoria 460.000. DRE: receita líquida 800.000 e CMV 400.000."
  },
  {
   "b": "<b>PTJL:</b> Pessoal, Tributos, Juros (terceiros), Lucro (próprios).",
   "p": "São os quatro destinos do valor adicionado, no item 8.",
   "e": "70.000 + 201.000 + 34.000 + 170.000 = 475.000."
  },
  {
   "b": "Tributo que a empresa só repassa (retido de terceiros, como IRRF e INSS do empregado) não é valor adicionado da empresa.",
   "p": "Esses valores já estão dentro da remuneração bruta do empregado; somá-los de novo em tributos contaria duas vezes."
  },
  {
   "b": "Depreciação é retenção (item 4), não insumo: fica fora do item 2.",
   "p": "É consumo do próprio ativo da empresa e não pagamento a terceiros.",
   "e": "Retenções de 20.000 levam o valor adicionado bruto de 465.000 ao líquido de 445.000.",
   "g": "Colocar depreciação em insumos reduz o valor adicionado bruto."
  },
  {
   "b": "Receita financeira e REP entram no item 6 (recebido em transferência), não nas receitas.",
   "p": "Esses valores foram gerados por outras entidades (a investida, o banco) e só recebidos pela empresa.",
   "e": "20.000 de REP + 10.000 de receitas financeiras = 30.000.",
   "g": "Não entram no item 1 (receitas)."
  },
  {
   "b": "<b>REP</b> = resultado de equivalência patrimonial.",
   "p": "A equivalência patrimonial reconhece a parte da empresa no lucro da investida.",
   "e": "REP de 20.000, a mesma da DRE."
  },
  {
   "b": "A receita é bruta: os tributos ficam nela e aparecem na distribuição.",
   "p": "A receita traz os tributos para que eles apareçam depois como parte do que a empresa distribui ao governo.",
   "e": "Vendas de 980.000 (1.000.000 − 20.000 de devoluções), com os tributos dentro."
  },
  {
   "b": "Item 7 = item 8 (o que entra é igual ao que se distribui).",
   "p": "O que a empresa gera tem de ser igual ao que ela distribui; se não fechar, há erro.",
   "e": "475.000 nos dois itens."
  },
  {
   "b": "Só cia aberta é obrigada a publicar a DVA.",
   "g": "Sociedade limitada e companhia fechada não são obrigadas.",
   "f": "Lei 6.404, art. 176, V."
  },
  {
   "b": "<b>Aluguel não é insumo:</b> é remuneração de capital de terceiros, junto com os juros.",
   "p": "O aluguel remunera quem cedeu o bem (capital de terceiros), como os juros remuneram o dinheiro.",
   "g": "Aparece no item 8.3, e não em insumos.",
   "f": "CPC 09."
  },
  {
   "b": "IR e CSLL aparecem na distribuição, em tributos federais, e não como despesa.",
   "p": "São tributos devidos ao governo, mesmo calculados sobre o lucro.",
   "e": "81.000 de IR e CSLL dentro dos 131.000 de tributos federais."
  },
  {
   "b": "PCLD: a constituição reduz a receita (item 1) e a reversão aumenta.",
   "p": "A perda estimada com clientes reduz a receita reconhecida.",
   "g": "É o item 1.4 das receitas, e não insumo.",
   "f": "CPC 09."
  },
  {
   "b": "FGTS fica em Pessoal (é depósito do empregado). Já o INSS patronal vai em tributos.",
   "p": "O FGTS é depósito na conta do empregado; o INSS patronal é contribuição ao governo.",
   "g": "Quem põe o INSS patronal em Pessoal erra."
  },
  {
   "b": "A DRE mostra o lucro dos sócios; a DVA mostra a riqueza criada e quem recebe cada parte dela.",
   "p": "A DRE mostra o resultado para os sócios; a DVA mostra a riqueza criada e quem a recebe.",
   "e": "DRE: lucro de 170.000. DVA: valor adicionado de 475.000 repartido entre quatro grupos."
  }
 ],
 "DFC": [
  {
   "b": "Caixa e equivalentes: dinheiro, depósitos à vista e aplicações de altíssima liquidez, com vencimento de até 3 meses da data da aquisição.",
   "p": "Só entra o que vira dinheiro rápido e sem risco relevante.",
   "e": "Aplicação com vencimento em 60 dias na data da compra é equivalente; uma de 6 meses não é.",
   "g": "O prazo conta da data da aquisição, e não do que falta para vencer.",
   "f": "CPC 03."
  },
  {
   "b": "Os dois métodos (direto e indireto) dão o mesmo FCO. Só muda a apresentação; investimento e financiamento são iguais.",
   "p": "O caixa gerado pelas operações é um só; muda apenas a forma de apresentar.",
   "e": "FCO de 185.000 nos dois métodos.",
   "g": "Não existe FCO diferente por método.",
   "f": "CPC 03."
  },
  {
   "b": "Ativo sobe, caixa cai. Passivo sobe, caixa sobe.",
   "p": "Comprar ativo ou financiar clientes consome caixa; dever mais a fornecedores poupa caixa.",
   "e": "Clientes +30.000 reduzem 30.000; fornecedores +15.000 somam 15.000."
  },
  {
   "b": "Aumento de contas a receber e de estoques subtrai do lucro; aumento de fornecedores e salários a pagar soma.",
   "p": "A mesma lógica vale para estoques, fornecedores e salários a pagar.",
   "e": "Na Cia. Exemplo os estoques caíram de 100.000 para 80.000, então somam 20.000 ao caixa operacional."
  },
  {
   "b": "Compra a prazo de imobilizado não é fluxo de caixa até o pagamento.",
   "p": "Comprar a prazo não tira dinheiro na hora; só cria uma dívida.",
   "g": "O pagamento posterior aparece como investimento."
  },
  {
   "b": "Transação sem caixa (ex.: compra de imobilizado com financiamento direto, conversão de dívida em capital) fica fora da DFC e vai em nota explicativa.",
   "p": "A DFC mostra só movimentos de caixa.",
   "g": "A informação vai para nota explicativa.",
   "f": "CPC 03."
  },
  {
   "b": "Depreciação soma de volta: reduziu o lucro sem tirar caixa.",
   "p": "É uma despesa que reduziu o lucro sem tirar dinheiro do caixa.",
   "e": "+20.000 na DFC da Cia. Exemplo.",
   "g": "Ela não é fonte de caixa; só é somada de volta no método indireto."
  },
  {
   "b": "Lucro na venda de imobilizado: subtrai do operacional; o valor total recebido vai para investimento.",
   "p": "O valor total recebido já está no investimento; manter o lucro no operacional contaria duas vezes.",
   "e": "Venda por 13.000 de um bem com valor contábil de 10.000: o lucro de 3.000 sai do operacional e os 13.000 entram em investimento."
  },
  {
   "b": "Juros e dividendos: a classificação (operacional, investimento ou financiamento) deve ser mantida de forma consistente.",
   "p": "A norma deixa escolher onde mostrar esses fluxos; escolhida a forma, ela se mantém de um período para o outro."
  },
  {
   "b": "Compra de ativo com financiamento direto não passa pelo caixa: informar em nota.",
   "p": "Quando o bem é financiado direto, não passa dinheiro pela empresa.",
   "g": "Informar em nota explicativa."
  },
  {
   "b": "<b>Juros pagos:</b> operacional ou financiamento. <b>Juros e dividendos recebidos:</b> operacional ou investimento. <b>Dividendos e JCP pagos:</b> operacional ou financiamento.",
   "p": "Para cada um desses itens a norma permite duas classificações; muda onde aparece, não o caixa total.",
   "g": "Afirmação com \"sempre\" ou \"somente\" costuma estar errada.",
   "f": "CPC 03."
  },
  {
   "b": "IR e CSLL pagos: operacional, salvo se ligados a investimento ou financiamento.",
   "p": "Esses tributos nascem do lucro, que vem das operações.",
   "f": "CPC 03."
  },
  {
   "b": "Financiamento: emissão de ações, compra de ações próprias, empréstimos obtidos e pagos, debêntures.",
   "p": "Essas operações mexem com o capital dos sócios e com as dívidas.",
   "e": "+50.000 de capital +40.000 −20.000 de empréstimos −60.000 de dividendos −5.000 de ações próprias = +5.000."
  },
  {
   "b": "Aplicação financeira que não é equivalente de caixa (prazo maior que 3 meses) é investimento.",
   "p": "Com prazo maior que 3 meses deixa de ser quase dinheiro.",
   "g": "Fica em investimento, e não em caixa e equivalentes."
  },
  {
   "b": "Aquisição de controlada: investimento, pelo valor pago líquido do caixa adquirido.",
   "p": "A compra de participação em outra empresa é investimento, e só conta o caixa que realmente saiu."
  },
  {
   "b": "Efeito da variação cambial sobre caixa em moeda estrangeira aparece em linha separada.",
   "p": "A variação do câmbio sobre o saldo em moeda estrangeira não é fluxo de nenhuma das três atividades.",
   "f": "CPC 03."
  }
 ],
 "DMPL": [
  {
   "b": "<b>Dividendo mínimo obrigatório:</b> 25% do lucro líquido ajustado (após reserva legal), se o estatuto for omisso.",
   "p": "Protege o acionista minoritário, garantindo que parte do lucro seja distribuída.",
   "e": "25% × (170.000 − 8.500) = 40.375. A Cia. Exemplo declarou 60.000.",
   "g": "A base é o lucro ajustado, depois da reserva legal.",
   "f": "Lei 6.404, art. 202."
  },
  {
   "b": "Ajustes de avaliação patrimonial (outros resultados abrangentes) vão direto no PL, sem passar pelo resultado.",
   "p": "São ganhos ou perdas ainda não realizados, que a norma manda registrar direto no PL.",
   "e": "+5.000 na coluna de ajustes.",
   "g": "Não passam pela DRE.",
   "f": "CPC 26."
  },
  {
   "b": "Ações em tesouraria reduzem o PL (valor negativo na coluna).",
   "p": "A empresa recomprou parte do próprio capital, então o PL diminui.",
   "e": "(20.000) no saldo final; no ano houve compra de 5.000."
  },
  {
   "b": "O lucro líquido entra na coluna de lucros acumulados e depois é destinado: reserva legal, dividendos, retenção.",
   "p": "O lucro precisa de destino: reserva, dividendos ou retenção.",
   "e": "170.000: 8.500 de reserva legal, 60.000 de dividendos e 101.500 de retenção."
  },
  {
   "b": "<b>Reserva legal:</b> 5% do lucro líquido, até o limite de 20% do capital social.",
   "p": "É um colchão para proteger o capital.",
   "e": "5% × 170.000 = 8.500.",
   "f": "Lei 6.404, art. 193."
  },
  {
   "b": "Companhia aberta zera lucros acumulados: tudo é destinado, então o saldo final dessa coluna é zero.",
   "p": "A lei manda destinar todo o lucro, em reservas ou dividendos.",
   "g": "O saldo final de lucros acumulados é zero.",
   "f": "Lei 6.404, art. 202, §6º."
  },
  {
   "b": "Ajustes de exercícios anteriores (mudança de política contábil, erro) mexem no saldo inicial, nunca no resultado do ano.",
   "p": "Corrigem o passado sem contaminar o resultado do ano.",
   "g": "Mexem no saldo inicial, nunca no lucro do exercício.",
   "f": "CPC 23."
  },
  {
   "b": "Cada linha soma na horizontal: o Total da linha é a soma das colunas. Transferência entre colunas tem total zero.",
   "p": "Toda mutação tem um efeito total, e transferência entre contas do PL não altera o total.",
   "e": "Reserva legal: +8.500 e −8.500 = 0."
  },
  {
   "b": "A DLPA (lucros ou prejuízos acumulados) pode ser substituída pela DMPL.",
   "p": "A DLPA mostra só os lucros acumulados; a DMPL mostra todas as contas do PL.",
   "f": "Lei 6.404, art. 186, §2º."
  },
  {
   "b": "A reserva legal pode deixar de ser constituída quando ela mais as reservas de capital passarem de 30% do capital social.",
   "p": "Quando o colchão já é grande, a lei dispensa de formar mais.",
   "f": "Lei 6.404, art. 193, §1º."
  },
  {
   "b": "<b>Reservas de capital</b> não passam pelo resultado: ágio na emissão de ações, alienação de partes beneficiárias e bônus de subscrição, prêmio na emissão de debêntures.",
   "p": "Vêm dos sócios ou de terceiros, e não do lucro da empresa.",
   "e": "Os 30.000 de reservas de capital da Cia. Exemplo não vieram do lucro.",
   "f": "Lei 6.404, art. 182, §1º."
  },
  {
   "b": "<b>Absorção de prejuízo:</b> lucros acumulados, reservas de lucros, reserva legal e, por último, reservas de capital.",
   "p": "A lei define uma fila: primeiro o que veio do lucro, por último o que veio dos sócios.",
   "f": "Lei 6.404, arts. 189 e 200."
  },
  {
   "b": "<b>JCP:</b> tratado como distribuição (reduz o PL); a economia de IR e CSLL vai para a DRE.",
   "p": "O JCP remunera o capital dos sócios, e por isso reduz o PL.",
   "e": "JCP de 10.000: reduz o PL em 10.000; a economia de IR e CSLL (34%, ou 3.400) vai para a DRE."
  },
  {
   "b": "Reservas de lucros, exceto as de contingências, incentivos fiscais e lucros a realizar, não podem passar do capital social: o excesso é capitalizado ou distribuído.",
   "p": "Evita acumular lucro sem fim; o excesso vira capital ou dividendo.",
   "f": "Lei 6.404, art. 199."
  },
  {
   "b": "Dividendo adicional proposto (acima do mínimo) fica no PL até a assembleia aprovar. O mínimo obrigatório vai para o passivo.",
   "p": "O que a lei obriga a pagar já é dívida; o que passa disso ainda depende da assembleia.",
   "g": "O dividendo adicional proposto fica no PL até a aprovação.",
   "f": "ICPC 08."
  }
 ],
 "BP": [
  {
   "b": "No ativo, as contas seguem a ordem decrescente de liquidez.",
   "p": "Quem lê o balanço vê primeiro o que vira dinheiro mais rápido.",
   "e": "Caixa vem antes de clientes, que vêm antes de estoques.",
   "f": "Lei 6.404, art. 178, §1º."
  },
  {
   "b": "<b>Circulante</b> é o que vence ou se realiza até o fim do exercício seguinte, ou no ciclo operacional, se este for maior.",
   "p": "O ciclo operacional pode passar de 12 meses (um estaleiro, por exemplo).",
   "g": "O prazo de 12 meses não é a única régua.",
   "f": "CPC 26."
  },
  {
   "b": "Ativo não circulante: realizável a longo prazo, investimentos, imobilizado e intangível.",
   "e": "Investimentos 125.000, imobilizado 520.000 e intangível 40.000 na Cia. Exemplo.",
   "f": "Lei 6.404, art. 178, §1º, II."
  },
  {
   "b": "<b>Retificadoras:</b> depreciação acumulada e PCLD reduzem o ativo; ações em tesouraria reduzem o PL.",
   "p": "Mostram o valor bruto e o ajuste, e o saldo líquido é o que vale.",
   "e": "Imobilizado de 520.000 já líquido da depreciação acumulada; tesouraria de (20.000) no PL.",
   "g": "Ações em tesouraria não são ativo."
  },
  {
   "b": "<b>Dividendos mínimos obrigatórios</b> declarados e ainda não pagos ficam no passivo circulante.",
   "p": "Já são dívida com os acionistas.",
   "f": "ICPC 08."
  },
  {
   "b": "<b>Patrimônio líquido</b> na ordem da lei: capital social, reservas de capital, ajustes de avaliação patrimonial, reservas de lucros, ações em tesouraria e prejuízos acumulados.",
   "g": "Nas S.A. os lucros acumulados não ficam como saldo: são destinados.",
   "f": "Lei 6.404, art. 178, §2º, III."
  },
  {
   "b": "O total do PL no balanço é o saldo final da última linha da DMPL.",
   "e": "805.000 nos dois."
  },
  {
   "b": "O saldo final de caixa da DFC é o caixa do balanço.",
   "e": "160.000 nos dois."
  },
  {
   "b": "O investimento em coligada ou controlada avaliado pela equivalência patrimonial fica no ativo não circulante, em investimentos.",
   "p": "É participação de caráter permanente.",
   "e": "Investimentos de 125.000, com +20.000 de REP no ano.",
   "f": "CPC 18."
  },
  {
   "b": "<b>A = P + PL:</b> o total do ativo é sempre igual ao total do passivo mais o patrimônio líquido.",
   "e": "1.205.000 = 260.000 + 140.000 + 805.000.",
   "g": "Se não fecha, falta ou sobra uma conta."
  }
 ],
 "CT": [
  {
   "b": "<b>Ativo e despesas (e custos):</b> natureza devedora. <b>Passivo, PL e receitas:</b> natureza credora.",
   "p": "É a equação contábil: o que aumenta ativo e despesa é débito; o que aumenta passivo, PL e receita é crédito."
  },
  {
   "b": "<b>Retificadora</b> tem natureza contrária à do grupo onde aparece.",
   "e": "Depreciação acumulada (credora) dentro do ativo; ações em tesouraria (devedora) dentro do PL.",
   "g": "Não decore só o grupo: veja se é retificadora."
  },
  {
   "b": "Devoluções e tributos sobre vendas são devedoras, embora pertençam ao grupo das receitas.",
   "p": "São deduções que reduzem a receita.",
   "e": "Receita de 1.000.000 (credora) e deduções de 200.000 (devedoras)."
  },
  {
   "b": "Receitas e despesas financeiras têm naturezas opostas: receita credora, despesa devedora."
  },
  {
   "b": "Natureza devedora ou credora é o saldo normal da conta, e não uma ideia de bom ou ruim."
  }
 ]
};
