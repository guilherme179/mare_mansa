import type { CropId } from './crops';
import type { DishId } from './dishes';
import type { HoneyDefinition } from './honey';

export type ResidentId = 'cida' | 'bento' | 'nico' | 'lia' | 'tonho' | 'rosa' | 'zeca';
/** Espécie de peixe, em qualquer forma, ou algo da despensa. */
export type GiftId = 'sardinha' | 'manjuba' | 'tainha' | 'corvina' | 'robalo' | 'pescada' | 'garoupa' | 'linguado' | CropId | DishId | HoneyDefinition['id'];

export interface FriendDefinition {
  /** O que a pessoa adora, e a dica que ela solta na conversa enquanto o jogador não descobre. */
  loves: readonly { id: GiftId; hint: string }[];
  /** Ajuda permanente dos bons amigos: a fração com 3 e com 5 corações. */
  perk: { values: readonly [number, number]; text(percent: number): string };
  /** Um capítulo por coração. */
  story: readonly { title: string; text: string }[];
}

export const FRIENDS: Record<ResidentId, FriendDefinition> = {
  cida: {
    loves: [
      { id: 'corvina', hint: 'Meu pai trazia corvina todo domingo. Que saudade daquele cheiro.' },
      { id: 'coentro', hint: 'Comida sem um verdinho cheiroso, para mim, está pela metade.' },
      { id: 'moqueca', hint: 'Existe um prato com coco que me faz esquecer até das contas.' },
    ],
    perk: { values: [0.05, 0.1], text: (p) => `Encomendas pagam ${p}% a mais` },
    story: [
      { title: 'A banca da esquina', text: 'Sabe que eu nasci atrás de um balcão? Minha mãe parou de vender só para me ter, e no dia seguinte já estava gritando o preço da tainha comigo no colo. Aprendi a contar com escama de peixe.' },
      { title: 'O caderno azul', text: 'Guardo um caderno com o nome de todo mundo que já me comprou fiado. Tem gente ali que foi embora faz vinte anos. Eu não cobro. Leio os nomes de vez em quando, para ninguém sumir de vez.' },
      { title: 'Quando o farol apagou', text: 'Teve um inverno em que o farol apagou e os barcos começaram a ir para outro porto. A feira foi minguando. Teve manhã em que montei a banca só para conversar com as gaivotas. Mas montei todas.' },
      { title: 'A carta da cidade', text: 'Meu irmão escreveu oferecendo um ponto no mercado da cidade, com vitrine e tudo. Fiz a mala duas vezes. Na segunda, olhei pela janela e vi você chegando com um balde de sardinha. Desfiz a mala.' },
      { title: 'Uma página nova', text: 'Ontem comecei um caderno novo. Na primeira página não escrevi dívida nenhuma, escrevi o seu nome. É para lembrar de quem fez a feira voltar a fazer barulho.' },
    ],
  },
  bento: {
    loves: [
      { id: 'tainha', hint: 'Uma tainha inteira na brasa, sem frescura. O resto é enfeite.' },
      { id: 'limao', hint: 'Um bom azedinho acorda qualquer peixe. E qualquer cozinheiro.' },
      { id: 'ceviche', hint: 'Aprendi a cozinhar sem fogo com um marinheiro. Quem sabe, sabe.' },
    ],
    perk: { values: [0.1, 0.2], text: (p) => `Pratos ficam prontos ${p}% mais rápido` },
    story: [
      { title: 'O chapéu grande demais', text: 'Este chapéu é dois números maior que a minha cabeça. Era do meu mestre. Ele disse que um dia ia servir. Faz quinze anos que eu cozinho esperando a cabeça crescer.' },
      { title: 'Estrelas na parede', text: 'Trabalhei num restaurante famoso, com fila na porta e silêncio na cozinha. A gente fazia pratos lindos e ninguém ria. Saí numa terça-feira, com uma faca, uma panela e uma vontade danada de ouvir barulho de colher.' },
      { title: 'O primeiro cliente', text: 'Quando abri aqui, meu primeiro cliente foi o Seu Nico. Ele provou, ficou quieto um tempão e pediu mais farinha. Achei que era crítica. Hoje sei que, vindo dele, foi aplauso de pé.' },
      { title: 'A receita que faltava', text: 'Meu mestre me deixou um caderno com a última página em branco. Passei anos achando que ele tinha esquecido. Agora acho que ele sabia que a receita que faltava tinha que ter o gosto de um lugar meu.' },
      { title: 'Serviu', text: 'Hoje cedo coloquei o chapéu e ele não escorregou. Medi a cabeça, está igualzinha. Acho que quem cresceu foi o resto. Senta aí, que a página em branco agora tem o nome desta vila.' },
    ],
  },
  nico: {
    loves: [
      { id: 'sardinha', hint: 'Todo mundo corre atrás de peixe grande. Eu continuo fiel ao mais prateadinho.' },
      { id: 'robalo', hint: 'Peixe arisco é que tem graça. Aquele que engana a gente e volta para rir.' },
      { id: 'caldo', hint: 'Noite de vento pede uma caneca de alguma coisa quente e bem temperada.' },
    ],
    perk: { values: [0.1, 0.2], text: (p) => `Peixes raros aparecem ${p}% mais` },
    story: [
      { title: 'Mãos de rede', text: 'Olha esta mão: cada risco é uma linha que correu depressa demais. Este aqui foi uma garoupa. Este foi um robalo. Este comprido foi uma porta, mas eu conto que foi um tubarão.' },
      { title: 'A luz da ilha', text: 'Antes de vender vara, eu cuidava do farol. Subia noventa e dois degraus toda tarde. A gente acha que a luz é para os barcos, mas no fim ela servia para eu saber que tinha alguém lá fora.' },
      { title: 'A noite sem luz', text: 'Na noite em que a lâmpada queimou, fiquei no alto com um lampião na mão até o sol nascer. Os três barcos voltaram. Depois disso mandaram desligar tudo, por economia. Eu nunca mais subi.' },
      { title: 'Noventa e dois', text: 'Subi. Contei os degraus e ainda são noventa e dois, eu é que fiquei mais pesado. Lá de cima dá para ver a sua janela acesa. Fazia tempo que não tinha tanta luz desse lado do mar.' },
      { title: 'Acesa de novo', text: 'Troquei a lâmpada, limpei os vidros e girei a manivela. Se um dia você estiver longe, cansado do mundo, procure uma luz que pisca devagar. É aqui. A gente deixou acesa para você.' },
    ],
  },
  lia: {
    loves: [
      { id: 'manjuba', hint: 'Eu gosto do peixinho pequenininho, porque ele é do meu tamanho!' },
      { id: 'coco', hint: 'Sabia que dá para beber uma fruta de canudinho?' },
      { id: 'glaceado', hint: 'Se peixe fosse doce, eu comia todo dia. Será que existe?' },
    ],
    perk: { values: [0.1, 0.2], text: (p) => `O barco volta com ${p}% mais peixes` },
    story: [
      { title: 'Capitã de caixote', text: 'Esse caixote aqui é o meu barco. Ele já foi até o Japão! Voltou rápido porque era hora do almoço. Se você quiser, pode ser marinheiro, mas quem manda sou eu.' },
      { title: 'Mapa secreto', text: 'Desenhei um mapa de onde os peixes pulam. O X vermelho é tesouro, o X azul é onde a Rosa brigou comigo por pisar na flor. Não mostra para ela que eu voltei lá.' },
      { title: 'A garrafa', text: 'Achei uma garrafa com um papel dentro! A letra estava toda borrada, só dava para ler "volto logo". O Tonho disse que pode ser antiga. Eu respondi mesmo assim: "tá bom, a gente espera".' },
      { title: 'Medo do fundo', text: 'Posso contar um segredo? Eu tenho um pouquinho de medo da parte funda. O Seu Nico falou que capitão de verdade também tem, e que o medo é só o mar pedindo respeito. Aí eu fiquei com menos.' },
      { title: 'O nome do barco', text: 'O Tonho vai fazer um barquinho de verdade para mim quando eu crescer mais dois palmos. Já escolhi o nome e pintei na tábua. Quer ver? É o seu nome! Com uma estrela do lado.' },
    ],
  },
  tonho: {
    loves: [
      { id: 'escabeche', hint: 'Levo marmita para a obra. Peixe azedinho no pão, não tem coisa melhor.' },
      { id: 'mandioca', hint: 'Quem trabalha pesado precisa de raiz no prato.' },
      { id: 'garoupa', hint: 'Um dia ainda como um peixe do tamanho da minha caixa de ferramentas.' },
    ],
    perk: { values: [0.1, 0.2], text: (p) => `Obras e reformas ${p}% mais rápidas` },
    story: [
      { title: 'Medir duas vezes', text: 'Meu avô dizia: mede duas vezes, corta uma. Eu meço três, porque uma vez cortei a mesa da minha tia no meio. Ela usa as duas metades até hoje, uma em cada quarto.' },
      { title: 'Casas vazias', text: 'Durante uns anos, meu serviço foi pregar tábua em janela. A família ia embora e eu fechava a casa. É um trabalho triste, bater prego para ninguém entrar. Guardei todas as chaves.' },
      { title: 'O barulho certo', text: 'No dia em que você pediu a primeira obra, eu quase perguntei se era engano. Fazia tempo que martelo aqui não servia para abrir porta. A vila inteira veio ouvir. Você achou que era curiosidade, mas era saudade.' },
      { title: 'A caixa de chaves', text: 'Mandei uma carta para cada família das casas fechadas. Só escrevi: "a chave está comigo, e o telhado está bom". Já responderam três. Uma mandou a foto de um bebê que ainda não viu o mar.' },
      { title: 'Janelas abertas', text: 'Hoje arranquei a última tábua. Fiz um banco com ela, para ficar virado para a praia. Embaixo do assento gravei uns nomes. O seu é o primeiro, mas tem que agachar para ler.' },
    ],
  },
  rosa: {
    loves: [
      { id: 'tomate', hint: 'O primeiro tomate da estação eu como ali mesmo, quente de sol.' },
      { id: 'mel', hint: 'Já provou o que as abelhas fazem com as minhas flores? Eu ainda não.' },
      { id: 'pirao', hint: 'Comida boa é a que gruda na colher, igual à da minha avó.' },
    ],
    perk: { values: [0.1, 0.2], text: (p) => `A horta cresce ${p}% mais rápido` },
    story: [
      { title: 'Flor teimosa', text: 'Dizem que nada cresce em terra salgada. Plantei a primeira muda só de birra. Morreu. A segunda também. A nona está ali, perto da cerca. Não elogie muito, que ela fica convencida.' },
      { title: 'Conversa de planta', text: 'Eu converso com elas, sim. Não é para crescer mais rápido, é que planta não tem pressa e não interrompe. Tem dia em que a gente só precisa dizer uma coisa em voz alta para um pé de coentro.' },
      { title: 'O envelope', text: 'Ganhei as sementes da minha avó num envelope sem nome. Plantei uma de cada e fui descobrindo. Só sobrou uma, com a letra dela: "esta é para quando tiver com quem dividir a sombra".' },
      { title: 'A última semente', text: 'Plantei. Escolhi um canto de onde dá para ver o mar e todo mundo passando. Não faço ideia do que vai nascer. Pela primeira vez, não estou com vontade de adivinhar.' },
      { title: 'Sombra para todos', text: 'Nasceu! É uma árvore, dessas que demoram uma vida para ficar grandes. Vai dar sombra para gente que a gente nem conhece. Vem, segura o regador comigo. Agora ela é sua também.' },
    ],
  },
  zeca: {
    loves: [
      { id: 'linguado', hint: 'Peixe que se esconde na areia é o meu tipo de peixe: discreto.' },
      { id: 'isca-frita', hint: 'No meu antigo trabalho, a hora boa era a da porção crocante com os amigos.' },
      { id: 'espetinho', hint: 'Comida no palito tem gosto de festa, já reparou?' },
    ],
    perk: { values: [0.05, 0.1], text: (p) => `Viagens do barco ${p}% mais curtas` },
    story: [
      { title: 'Duas malas', text: 'Cheguei com duas malas: uma de roupa e outra de cabo de computador. A segunda eu ainda não abri. Estou usando de mesinha, e olha, nunca me serviu tão bem.' },
      { title: 'Notificação', text: 'Na primeira semana eu acordava no susto, achando que o telefone tinha vibrado. Era a gaivota no telhado. Agora acordo com a mesma gaivota e fico deitado, ouvindo. Ela não quer nada de mim.' },
      { title: 'Um peixe só', text: 'Passei a manhã inteira no cais e peguei um peixe. Um. Antes eu teria feito uma planilha para melhorar isso. Hoje eu dei um nome para ele e devolvi. Foi a manhã mais produtiva do mês.' },
      { title: 'A ligação', text: 'Minha irmã ligou perguntando quando eu volto para a vida real. Fui até a janela para o sinal melhorar, e ela ouviu o mar. Ficou quieta um tempo e perguntou se tinha quarto na Pousada.' },
      { title: 'Endereço', text: 'Fui preencher um papel e pediram meu endereço. Escrevi o da vila sem pensar, com número e tudo. Reli três vezes. Acho que é isso que chamam de chegar.' },
    ],
  },
};
