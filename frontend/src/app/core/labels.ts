import { EpisodeType } from './models';

/** English UI labels for enum values. They are translated at render time (`| t` / `t()`). */
export const EPISODE_LABELS: Record<EpisodeType, string> = {
  cyanosis: 'Cyanosis',
  'feeding-refusal': 'Feeding refusal',
  breathlessness: 'Breathlessness',
  lethargy: 'Lethargy',
  other: 'Other',
};
