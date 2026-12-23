import type { QuestMarker } from '../../core/types';

/** One look per kind of place, on the radar, the map and the waypoints alike. */
export const MARKER_STYLE: Readonly<Record<QuestMarker['kind'], { color: string; icon: string; zh: string }>> = {
  main: { color: '#ff2a3d', icon: '龍', zh: '主線' },
  substory: { color: '#ffd23f', icon: '!', zh: '支線' },
  task: { color: '#ffb52e', icon: '◆', zh: '目標' },
  shop: { color: '#ff2e88', icon: '食', zh: '食肆' },
  save: { color: '#22e6ff', icon: '☎', zh: '電話亭' },
  taxi: { color: '#ff7a5a', icon: '的', zh: '的士' },
};
