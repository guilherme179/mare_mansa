# MARÉ MANSA — Game Design Document (GDD 0.1)

Referência principal para as decisões de produto.

- **Gênero:** Cozy Tycoon / Fishing Management / Life Simulation
- **Plataforma:** Navegador (desktop e mobile)
- **Câmera:** Isométrica
- **Direção visual:** 3D estilizado, colorido e aconchegante
- **Modo:** Single-player com possibilidade de recursos sociais futuros
- **Modelo de progressão:** Níveis, desbloqueios, economia e expansão territorial
- **Público-alvo:** Pessoas que gostam de jogos de gerenciamento, coleção, construção e progressão casual

---

## 1. Visão do produto

Maré Mansa é um jogo de gerenciamento e construção no qual o jogador assume a responsabilidade de desenvolver uma pequena vila de pescadores.

A experiência começa em um pequeno cais, com uma cabana, um barco de pesca e alguns moradores.

O jogador pesca, comercializa recursos, constrói estabelecimentos, desenvolve cadeias produtivas, atende encomendas e expande sua vila.

Com o tempo, o pequeno povoado se transforma em um movimentado centro pesqueiro, comercial e turístico.

### 1.1 Fantasia central

O jogador deve sentir que está construindo e administrando seu próprio pequeno paraíso costeiro.

A satisfação vem de:

- Ver a vila crescer visualmente.
- Desbloquear novas construções.
- Descobrir novas espécies de peixes.
- Melhorar barcos e equipamentos.
- Criar cadeias de produção.
- Organizar e decorar o próprio território.
- Ver o resultado do próprio planejamento.

### 1.2 Pilares do jogo

1. **Progressão constante:** sempre deve existir uma construção, melhoria, coleção ou expansão que o jogador possa buscar.
2. **Economia satisfatória:** recursos devem ter utilidade. Pescar não é apenas acumular peixes: é alimentar toda uma cadeia econômica.
3. **Mundo aconchegante:** o ambiente deve transmitir tranquilidade, com animações, sons ambientes, água, barcos e personagens.
4. **Liberdade de construção:** cada jogador deve conseguir desenvolver uma vila visualmente diferente.
5. **Sessões curtas e recorrentes:** o jogo deve ser agradável tanto em sessões de cinco minutos quanto em sessões mais longas.

---

## 2. Gameplay principal

Ciclo central:

1. Obter recursos através da pesca.
2. Processar recursos nas construções.
3. Produzir mercadorias.
4. Vender mercadorias ou cumprir encomendas.
5. Receber dinheiro e experiência.
6. Melhorar estruturas, barcos e equipamentos.
7. Desbloquear novas áreas e possibilidades.
8. Repetir o ciclo em uma escala maior.

### 2.1 Atividades principais

#### Pesca

**Pesca ativa**

- O jogador escolhe uma região de pesca.
- Participa de um minigame simples.
- Controla o momento de fisgar.
- Pode obter diferentes espécies e qualidades.
- Sua habilidade influencia o resultado.

**Expedições automáticas**

- O jogador seleciona um barco.
- Escolhe a região de destino.
- Define a duração da expedição.
- O barco retorna após determinado tempo.
- A expedição entrega peixes e recursos.

A pesca ativa deve recompensar habilidade e participação. As expedições permitem progressão mesmo quando o jogador não está conectado.

#### Processamento

Os peixes podem ser transformados em produtos de maior valor. Exemplos:

- Peixe fresco → filé.
- Peixe fresco → peixe defumado.
- Peixe → conserva.
- Peixe + farinha → prato de restaurante.

#### Comercialização

Três modalidades iniciais, cada uma com recompensas e incentivos diferentes:

- Venda direta no mercado.
- Atendimento de encomendas.
- Venda para estabelecimentos da vila.

---

## 3. Mundo e construção

O jogador terá uma propriedade individual, com liberdade para posicionar e melhorar construções em espaços desbloqueáveis.

### 3.1 Regiões do mapa

| Região | Conteúdo |
| --- | --- |
| Porto inicial | Cais, barcos, armazém, cabana inicial |
| Centro comercial | Mercado de peixes, peixaria, restaurante, lojas |
| Área industrial | Fábrica de conservas, defumador, fábrica de processamento, depósitos |
| Área residencial | Casas, praças, jardins, decorações |
| Área turística | Praia, pousadas, restaurantes, farol |
| Áreas futuras | Ilhas, novos portos, regiões de pesca avançada |

### 3.2 Construções

Cada construção terá:

- Custo de aquisição.
- Requisitos de nível.
- Tempo de construção.
- Capacidade produtiva.
- Possibilidade de melhoria.
- Necessidade de espaço no mapa.

Construções devem ter utilidade funcional, e não servir apenas como decoração.

### 3.3 Personalização

O jogador poderá:

- Mover construções.
- Decorar caminhos.
- Colocar árvores e vegetação.
- Personalizar o cais.
- Posicionar bancos, postes e luminárias.
- Alterar elementos estéticos de algumas construções.

---

## 4. Sistema de pesca

A pesca é a principal identidade do jogo.

### 4.1 Espécies

Raridades: comum, incomum, raro, épico, lendário.

Cada espécie poderá possuir: região de ocorrência, tempo de captura, valor comercial, peso, raridade e aplicações produtivas.

### 4.2 Regiões de pesca

Cada região possui uma tabela própria de espécies. Exemplos: costa rasa, recife, águas profundas, mar aberto, ilha tropical.

As regiões serão desbloqueadas conforme a evolução do jogador.

### 4.3 Barcos

Atributos: capacidade de carga, velocidade, autonomia, eficiência, especialização.

Barcos melhores permitem expedições mais produtivas e acesso a regiões avançadas.

### 4.4 Melhorias

O jogador poderá melhorar: motor, rede, equipamentos, compartimento de armazenamento e casco.

As melhorias devem produzir benefícios claros.

---

## 5. Economia

### 5.1 Moedas

**Moedas:** recurso principal, adquirido através da produção e comercialização. Usadas em construções, melhorias, compra de recursos, expansão territorial e decorações comuns.

**Gemas:** moeda premium opcional. Usadas em aceleração de processos, decorações especiais, personalizações exclusivas e alguns itens de conveniência.

O jogo deverá ser completamente jogável sem a compra de gemas.

### 5.2 Recursos

Categorias: peixes, materiais de construção, produtos processados, ingredientes, itens de melhoria, itens colecionáveis.

### 5.3 Fontes de dinheiro

Venda de peixes, encomendas, restaurantes, comércio, turismo, missões.

### 5.4 Consumidores de dinheiro

Construções, melhorias, expansões, manutenção e aquisição de equipamentos, decorações, melhorias dos barcos.

A economia deverá ser equilibrada para que o jogador tenha objetivos de curto, médio e longo prazo.

Não implementar manutenção obrigatória que penalize jogadores por ficarem offline.

---

## 6. Progressão

O sistema principal será baseado em experiência e níveis. Cada atividade relevante concede XP: pescar, vender, produzir, cumprir encomendas, construir, descobrir novas espécies.

### 6.1 Marcos de progressão propostos

| Níveis | Fase | Conteúdo |
| --- | --- | --- |
| 1–5 | Fundação | Primeiro barco, pesca básica, mercado, armazém, primeiras encomendas |
| 6–10 | Desenvolvimento | Segundo barco, peixaria, novas espécies, primeiras melhorias de produção |
| 11–20 | Expansão | Restaurante, defumador, novas regiões de pesca, expansão do território |
| 21–30 | Prosperidade | Fábrica de conservas, estaleiro, turismo, barcos especializados |
| 31–40 | Exploração | Ilhas, mar aberto, peixes raros, novas cadeias produtivas |

Os níveis posteriores devem continuar oferecendo conteúdo e novos objetivos, sem depender apenas de aumentar números.

---

## 7. Sistemas complementares

### 7.1 Encomendas

Personagens e estabelecimentos solicitam produtos específicos. Cada encomenda possui: itens necessários, quantidades, recompensas, prazo opcional e XP concedido.

### 7.2 Coleção de peixes

Uma enciclopédia registra as espécies descobertas. Cada espécie pode apresentar: ilustração, nome, raridade, região, recorde de peso e histórico de descobertas.

### 7.3 Personagens

Moradores apresentam identidade própria e funções. Exemplos:

- **Pescador veterano:** ensina novas técnicas.
- **Comerciante:** apresenta encomendas.
- **Construtor:** desbloqueia edificações.
- **Chef:** solicita ingredientes.
- **Marinheiro:** libera expedições.

### 7.4 Eventos

Possibilidades futuras: festival do pescado, temporada de pesca, desafio de espécies raras, eventos temáticos, decorações sazonais.

---

## 8. Experiência e retenção

O jogo deve recompensar o jogador sem transformá-lo em uma obrigação diária.

Objetivos:

- Ter atividades rápidas.
- Criar metas de longo prazo.
- Mostrar visualmente os resultados.
- Permitir evolução offline.
- Evitar penalidades por ausência.

Exemplo de sessão curta, realizável em poucos minutos:

1. Coletar os peixes dos barcos.
2. Retirar produtos finalizados.
3. Atender uma encomenda.
4. Iniciar nova expedição.
5. Fazer uma melhoria.

---

## 9. Direção visual e sonora

### 9.1 Visual

3D estilizado, com proporções levemente cartunizadas, construções coloridas, água com movimento, iluminação suave, vegetação abundante, personagens pequenos e expressivos e objetos com leitura visual clara.

A câmera será isométrica, com possibilidade de zoom.

A identidade visual deve ser original, sem reproduzir personagens ou assets de outros jogos.

### 9.2 Animações

Prioridades: água e ondas, barcos navegando, redes de pesca, peixes pulando, fumaça das fábricas, personagens caminhando, construções em funcionamento.

### 9.3 Áudio

Ondas, gaivotas, madeira do cais, barcos, sons de coleta, sons de construção, música instrumental relaxante.

---

## 10. Arquitetura técnica

### Frontend

Aplicação web com renderização 3D: TypeScript, Babylon.js ou Three.js, interface HTML/CSS integrada ao jogo e renderização otimizada para navegadores.

### Backend

Node.js, API para contas e progresso, PostgreSQL, sistema de persistência, validação de transações e inventário.

### Regras importantes

O servidor será a autoridade para: saldo de moedas, inventário, produção, tempo de expedições, experiência, construções e desbloqueios.

O navegador não poderá decidir livremente quanto dinheiro ou itens o jogador recebe.

A evolução offline será calculada usando timestamps do servidor.

---

## 11. Escopo do MVP

O primeiro objetivo não é construir um jogo enorme. É provar que o ciclo principal é divertido.

### Conteúdo inicial

- **Mapa:** uma vila, um cais, uma pequena área comercial, espaço para expansão.
- **Pesca:** cinco a oito espécies, uma região de pesca, minigame básico, expedição automática.
- **Construções:** mercado, peixaria, defumador, armazém.
- **Produção:** peixe fresco, filé, peixe defumado e uma receita simples de restaurante, caso entre no escopo final.
- **Progressão:** níveis iniciais, experiência, moedas, melhorias, desbloqueios.
- **Construção:** posicionamento de edificações em terrenos predefinidos, sistema básico de expansão.
- **Persistência:** cadastro e login, salvamento automático, retorno ao progresso anterior.

### Níveis do MVP

O MVP é comprimido nos níveis 1–10. O Defumador, que no jogo completo pertence à faixa 11–20 (seção 6.1), é liberado no MVP perto do fim (nível 8), para que o jogador de teste veja a cadeia de produção completa.

### Fora do MVP

Não implementar inicialmente: multiplayer, comércio entre jogadores, cooperativas, mundo compartilhado, várias ilhas, clima complexo, estações do ano, centenas de peixes, sistema completo de turismo, economia dinâmica entre jogadores.

---

## 12. Roadmap

| Fase | Foco | Entregas |
| --- | --- | --- |
| 1 | Protótipo visual | Câmera isométrica, terreno, água, cais, barco, primeiras construções |
| 2 | Gameplay | Pesca ativa, expedição automática, inventário, mercado, dinheiro e XP |
| 3 | Produção | Construções funcionais, receitas, temporizadores, encomendas |
| 4 | Progressão | Níveis, desbloqueios, expansão, melhorias |
| 5 | Persistência | Contas, banco de dados, salvamento, sincronização |
| 6 | Polimento | Animações, sons, interface, balanceamento, testes em diferentes dispositivos |

---

## 13. Critérios de sucesso do MVP

O MVP será considerado validado quando:

1. O jogador conseguir entrar e entender o objetivo sem explicações extensas.
2. Conseguir pescar, vender e reinvestir.
3. Conseguir utilizar diferentes modalidades de pesca.
4. Conseguir perceber a evolução visual da vila.
5. Tiver pelo menos três objetivos de progressão simultâneos.
6. Conseguir sair e retornar sem perder seu progresso.
7. O ciclo básico for agradável sem depender de recompensas artificiais.

**Princípio de desenvolvimento:** primeiro construir um jogo pequeno, completo e divertido. Depois aumentar o mundo, a quantidade de conteúdo e os sistemas sociais.
