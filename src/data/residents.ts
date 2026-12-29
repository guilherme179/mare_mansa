export interface Resident {
  id: string;
  name: string;
  role: string;
  lines: readonly string[];
  /** Cores da roupa, do chapéu e do cabelo. */
  shirt: number;
  hat: number | null;
  hair: number;
  scale: number;
  /** Só aparece depois que esta construção fica pronta. */
  requires?: string;
}

export const RESIDENTS: readonly Resident[] = [
  { id: 'cida', name: 'Dona Cida', role: 'Comerciante', shirt: 0xd9534a, hat: null, hair: 0x6b4a3a, scale: 1, lines: ['Peixe bom não fica parado na banca.', 'Se o meu pedido chegar fresquinho, pago bem.'] },
  { id: 'bento', name: 'Chef Bento', role: 'Cozinheiro', shirt: 0xfaf8f2, hat: 0xfaf8f2, hair: 0x3b2a20, scale: 1.05, lines: ['Hoje o cardápio depende de você!', 'Passe no restaurante e veja o peixe do dia.'] },
  { id: 'nico', name: 'Seu Nico', role: 'Pescador veterano', shirt: 0x2f9c95, hat: 0xf5bd45, hair: 0xd8d5cc, scale: 1, lines: ['Vara boa perdoa mão pesada.', 'Peixe raro gosta de isca caprichada.'] },
  { id: 'lia', name: 'Lia', role: 'Moradora', shirt: 0xf08aa0, hat: null, hair: 0x2d2019, scale: 0.75, lines: ['Eu vi um peixe pular perto do farol!', 'Quando eu crescer vou ter um barco.'] },
  { id: 'tonho', name: 'Tonho', role: 'Carpinteiro', shirt: 0x4b86c5, hat: 0xb9794a, hair: 0x4a3326, scale: 1.08, lines: ['Terreno vazio me dá coceira no martelo.', 'Essa ilha ainda vai crescer muito.'] },
  { id: 'rosa', name: 'Rosa', role: 'Jardineira', shirt: 0x8cc956, hat: 0xf2d59a, hair: 0x8a4b2f, scale: 0.98, lines: ['Uns enfeites deixam a vila tão alegre.', 'Bom dia! O mar está lindo hoje.'] },
  { id: 'zeca', name: 'Zeca', role: 'Seu novo inquilino', shirt: 0xf2994a, hat: 0x2f9c95, hair: 0x2d2019, scale: 1.02, requires: 'cottage', lines: ['A casa ficou um capricho. Obrigado!', 'Amanhã cedo vou para o mar também.'] },
];
