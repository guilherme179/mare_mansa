import { activeGoals, goalProgress } from '../../gameplay/goals';
import { action, card, type ToolbarPanel } from './common';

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
              title: g.text,
              detail: `Feito ${have} de ${need}<br>Prêmio: ${g.coins} moedas e ${g.xp} XP`,
              progress: have / need,
              side: done ? action('claim', 'Receber', g.id) : '',
            });
          })
          .join('') || card({ title: 'Tudo concluído!', detail: 'Mais metas em breve.' }),
    },
  ],
};
