import type { DecorationId } from './decorations';

export type FestivalId = 'virada' | 'carnaval' | 'lanternas' | 'fartura' | 'junina' | 'ventos' | 'primavera' | 'regata' | 'natal';

export interface FestivalDefinition {
  id: FestivalId;
  article: 'a' | 'o';
  name: string;
  /** O que o Barco da Festa trouxe. */
  text: string;
  /** Mês (1 a 12) e dia, no relógio da vila; o último dia vale inteiro. */
  from: readonly [month: number, day: number];
  to: readonly [month: number, day: number];
  /** Enfeite de quem ajuda a festa até o fim. */
  prize: DecorationId;
  /** O que a festa pode pedir: espécies de peixe, plantas da horta, mel e pratos. */
  wants: readonly string[];
  /** Falas dos moradores nestes dias. */
  lines: readonly string[];
}

/** O ano da vila. O Barco da Festa sempre volta: o que ficou pela metade continua no ano seguinte. */
export const FESTIVALS: readonly FestivalDefinition[] = [
  {
    id: 'virada', article: 'a', name: 'Virada do Mar', text: 'Flores brancas na água e um pedido para cada onda.',
    from: [12, 28], to: [1, 12], prize: 'lightraft', wants: ['sardinha', 'tainha', 'robalo', 'tomate', 'coco', 'caldo', 'moqueca'],
    lines: ['Já pulou as suas sete ondas?', 'Ano novo, mar de sempre. Ainda bem.', 'Escolhi um pedido só. Bem pequenininho.'],
  },
  {
    id: 'carnaval', article: 'o', name: 'Carnaval da Maré', text: 'O bloco desce até o cais e ninguém fica parado.',
    from: [2, 5], to: [2, 22], prize: 'puppet', wants: ['manjuba', 'sardinha', 'corvina', 'limao', 'mandioca', 'isca-frita', 'escabeche'],
    lines: ['Tem confete até dentro da minha bota.', 'O boneco gigante piscou para mim, eu juro.', 'Hoje até as gaivotas estão no ritmo.'],
  },
  {
    id: 'lanternas', article: 'a', name: 'Noite das Lanternas', text: 'Uma luz para cada barco que ainda está no mar.',
    from: [3, 20], to: [4, 8], prize: 'lanterntree', wants: ['tainha', 'pescada', 'linguado', 'coentro', 'limao', 'caldo', 'ceviche'],
    lines: ['Acendi uma lanterna para quem está longe.', 'De noite a árvore parece cheia de vaga-lume.', 'Luz pequena também mostra o caminho.'],
  },
  {
    id: 'fartura', article: 'o', name: 'Festival da Fartura', text: 'Um caldeirão só, e a vila inteira na mesma mesa.',
    from: [5, 1], to: [5, 18], prize: 'cauldron', wants: ['corvina', 'robalo', 'pescada', 'mandioca', 'tomate', 'coentro', 'pirao', 'moqueca', 'caldeirada'],
    lines: ['Sente o cheiro? Está assim desde cedo.', 'No caldeirão cabe o pouco de cada um.', 'Guardei um lugar para você na mesa.'],
  },
  {
    id: 'junina', article: 'o', name: 'Arraial do Cais', text: 'Fogueira, bandeirinha e quadrilha na areia.',
    from: [6, 10], to: [6, 30], prize: 'bonfire', wants: ['sardinha', 'manjuba', 'mandioca', 'coco', 'limao', 'bolinho', 'espetinho', 'isca-frita'],
    lines: ['Olha a chuva! É mentira!', 'Meu par na quadrilha pisou no meu pé três vezes.', 'Perto da fogueira toda conversa fica boa.'],
  },
  {
    id: 'ventos', article: 'a', name: 'Festa dos Ventos', text: 'O vento virou, e o céu da vila encheu de pipa.',
    from: [7, 20], to: [8, 8], prize: 'kites', wants: ['tainha', 'robalo', 'garoupa', 'coentro', 'coco', 'ceviche', 'escabeche'],
    lines: ['Minha pipa subiu tanto que virou estrela.', 'Vento bom é o que não tem pressa.', 'Se a linha arrebentar, eu busco para você.'],
  },
  {
    id: 'primavera', article: 'a', name: 'Festa da Primavera', text: 'As flores chegaram de barco, uma muda de cada porto.',
    from: [9, 18], to: [10, 6], prize: 'flowerclock', wants: ['pescada', 'linguado', 'tomate', 'coentro', 'limao', 'mel', 'glaceado', 'caldo'],
    lines: ['Repare no cheiro da ilha hoje.', 'Cada muda veio com um bilhete de outro porto.', 'Primavera é a ilha se espreguiçando.'],
  },
  {
    id: 'regata', article: 'a', name: 'Regata da Maré', text: 'Chega o primeiro, chega o último, e todo mundo ganha bolo.',
    from: [11, 1], to: [11, 20], prize: 'trophy', wants: ['robalo', 'corvina', 'garoupa', 'coco', 'mandioca', 'isca-frita', 'pirao', 'espetinho'],
    lines: ['Fiquei em último e fui o mais aplaudido.', 'Meu barco é de papel, mas é veloz.', 'Regata boa é a que ninguém tem pressa de acabar.'],
  },
  {
    id: 'natal', article: 'o', name: 'Natal na Praia', text: 'Estrela do mar no alto e areia no lugar da neve.',
    from: [12, 5], to: [12, 26], prize: 'seatree', wants: ['garoupa', 'linguado', 'tainha', 'coco', 'mel', 'moqueca', 'caldeirada', 'banquete'],
    lines: ['A árvore deste ano tem concha até no topo.', 'Deixei um presente no seu banco. Não abra antes!', 'Natal com o pé na areia é o melhor que existe.'],
  },
];
