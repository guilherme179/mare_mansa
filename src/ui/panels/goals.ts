import { activeGoals, goalProgress } from '../../gameplay/goals';
import { goalIcon } from '../goalIcon';
import { totalHearts } from '../../gameplay/friendship';
import { friendCards } from './friends';
import { action, card, reward, type ToolbarPanel } from './common';

export const GOALS_PANEL: ToolbarPanel = {
  id: 'goals',
  label: 'Metas',
  icon: 'goals',
  badge: ({ save, now }) => activeGoals(save).filter((g) => goalProgress(save, g, now).done).length,
  tabs: [
    {
      id: 'goals',
      label: 'Agora',
      notice: ({ save }) => `${save.claimedGoals.length} metas concluídas.`,
      render: ({ save, now }) =>
        activeGoals(save)
          .map((g) => {
            const { have, need, done } = goalProgress(save, g, now);
            return card({
              art: goalIcon(g.objective),
              title: g.text,
              detail: `Feito ${have} de ${need}${reward('Prêmio', g.coins, g.xp)}`,
              progress: have / need,
              side: done ? action('claim', 'Receber', g.id) : '',
            });
          })
          .join('') || card({ title: 'Tudo concluído!', detail: 'Mais metas em breve.' }),
    },
    {
      id: 'friends',
      label: 'Moradores',
      notice: ({ save }) => `Corações na vila: ${totalHearts(save)}. Converse e leve presentes.`,
      render: friendCards,
    },
  ],
};
