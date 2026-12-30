# Roadmap

Segue as fases do [GDD](GDD.md), seção 12. Cada fase termina jogável e testada.

## Fase 1 — Protótipo visual (entregue)
Câmera isométrica, terreno, água, cais, barco, cabana, barraca, HUD demonstrativo.
Ainda não há moradores nem armazém no porto inicial, citados no GDD.

## Fase 2 — Gameplay (implementada, falta validar)
Pesca ativa com fisgada e qualidade, expedição automática, inventário, venda no mercado, moedas e XP, migração do save.
- [ ] Jogar com pessoas reais: a pesca é divertida? O ritmo das moedas e da XP faz sentido?
- [ ] Ainda não há onde gastar moedas (chega nas Fases 3 e 4).

## Fase 3 — Produção (implementada, falta validar)
Quatro terrenos predefinidos; Mercado, Armazém, Peixaria e Defumador com custo, nível e tempo de obra; filé e defumado; encomendas; limite de estoque.
- [ ] Balancear custos, tempos, preços e o ritmo até os níveis 6 e 8.
- [ ] Prato de restaurante: opcional no MVP (GDD, seção 11), não implementado.

## Fase 4 — Progressão (em andamento)
Feito: melhorias de vara, molinete, motor e porão; enfeites; álbum com oito espécies; metas; aviso do que cada nível libera.
- [x] Ilha maior, com nove terrenos.
- [x] Moradores andando pela vila, Loja de Pesca (varas, molinetes, iscas), restaurante com peixe do dia e casas.
- [x] Som: mar, gaivotas e efeitos gravados (CC0), música gerada por código, com botões para desligar.
- [x] Renda passiva: Casa de Pescador, Viveiro de Ostras e Pousada, com cofre limitado.
- [x] Peixe em destaque na captura (espécie nova, recorde de peso, estrelas) e moedas voando até o contador.
- [x] Tutorial com o Seu Nico: pescar, vender e erguer o Mercado.
- [x] Miniaturas de todos os itens, retratos dos moradores e tela de novo nível com as novidades.
- [x] Horta (12 canteiros, 5 plantas) e Cozinha (8 pratos, até 5 fogões), pedidos com pratos e colheitas, níveis até 15.
- [x] Simulador de ritmo (`npm run simulate`): mede em quantos dias o conteúdo acaba.
- [x] Reformas: cada construção vai do nível 1 ao 4, com efeito próprio e aparência nova, sem parar de funcionar durante a obra.
- [x] Enfeites livres: 24 tipos, repetidos, no lugar e no ângulo que o jogador quiser; mudar é grátis e devolver paga o preço inteiro.
- [x] Terrenos novos: três áreas da ilha, fechadas pela mata, que se abrem com moedas e tempo. Cada uma traz dois terrenos e lugar para mais 20 enfeites.
- [x] Níveis até 20, com Quiosque, Estaleiro, Apiário (mel), Observatório, três pratos e três enfeites.
- [x] Amizade com os sete moradores: conversa e presente diários, gostos a descobrir, cinco capítulos de história e uma ajuda permanente de cada um.
- [x] Calendário com nove festas por ano: o Barco da Festa atraca, pede seis entregas e deixa um enfeite que não se compra.
- [x] Lembranças dos sete moradores, uma para cada amizade completa.
- [x] Quatro mares novos com 22 espécies, carta náutica e peixe da temporada.
- [x] Pesca em primeira pessoa: lugar escolhido na carta, viagem de barco, lance com força e peixes que nadam até a isca.
- [x] Ilha redesenhada: uma terra larga, construções espaçadas, ruas em curva e estradas com quatro pisos.
- [ ] Balancear a renda passiva jogando: ela ainda rende mais do que a vila tem para vender.

## Fase 5 — Persistência
API Node.js, PostgreSQL, cadastro e login, salvamento e sincronização, servidor autoritativo.
- [x] Conta opcional, com código de recuperação em vez de e-mail.
- [x] Sincronização por ações, que o servidor confere com as mesmas regras; funciona sem internet e em mais de um aparelho.
- [x] Amigos por código, visita à vila e um agrado por dia.
- [ ] Hospedar: escolher o serviço, o PostgreSQL e o endereço, e programar cópias do banco.

## Fase 6 — Polimento
Animações (moradores, peixes pulando, redes), áudio, interface, balanceamento, testes em vários aparelhos (incluindo reduzir movimento).
- [x] Cena mais leve e qualidade automática para aparelhos fracos.
- [x] Interface redesenhada: botões redondos ilustrados, painéis sem caixa dentro de caixa, vitrines e fontes próprias.
- [ ] Conferir a qualidade automática em celulares reais.
