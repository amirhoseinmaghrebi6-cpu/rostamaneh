import { DailyMissionState } from '../types/game';

export interface DailyMissionDef {
  id: 'win_3' | 'combo_2' | 'kill_10';
  title: string;
  description: string;
  icon: string;
  target: number;
  rewardCoins: number;
  rewardNoshdaru?: number;
}

export const DAILY_MISSIONS: DailyMissionDef[] = [
  {
    id: 'win_3',
    title: 'فاتحِ میدان',
    description: 'امروز ۳ مرحله را با پیروزی به پایان برسان.',
    icon: '🏆',
    target: 3,
    rewardCoins: 5,
  },
  {
    id: 'combo_2',
    title: 'ضربهٔ برق‌آسا',
    description: '۲ کمبو (۲ دشمن یا بیشتر در یک برش) بزن.',
    icon: '⚡',
    target: 2,
    rewardCoins: 7,
  },
  {
    id: 'kill_10',
    title: 'شکارچی بیشه',
    description: 'مجموعاً ۱۰ دشمن را در نبردهای امروز شکست بده.',
    icon: '⚔️',
    target: 10,
    rewardCoins: 9,
    rewardNoshdaru: 1,
  },
];

export function getFreshDailyMissions(today: string): DailyMissionState {
  return {
    date: today,
    wins: 0,
    combos: 0,
    kills: 0,
    claimed: [],
  };
}

export function getMissionProgress(state: DailyMissionState, id: DailyMissionDef['id']): number {
  if (id === 'win_3') return state.wins;
  if (id === 'combo_2') return state.combos;
  return state.kills;
}

export function countClaimableMissions(state: DailyMissionState): number {
  return DAILY_MISSIONS.filter(
    (m) => getMissionProgress(state, m.id) >= m.target && !state.claimed.includes(m.id)
  ).length;
}
