/* One look for "where is this now": on the website, hidden, or not finished. */
import { CircleAlert, Eye, EyeOff } from 'lucide-react';

export type Where = 'live' | 'ready' | 'hiding' | 'hidden' | 'unfinished';
const LOOK = {
  live: { Icon: Eye, words: 'On the website' },
  ready: { Icon: Eye, words: 'Ready to publish' },
  hiding: { Icon: EyeOff, words: 'Hidden once you publish' },
  hidden: { Icon: EyeOff, words: 'Hidden' },
  unfinished: { Icon: CircleAlert, words: 'Unfinished' },
} as const;

export const whereIs = (visible: boolean, onSite: boolean, unfinished: boolean): Where => {
  if (!visible) return onSite ? 'hiding' : 'hidden';
  if (unfinished) return 'unfinished';
  return onSite ? 'live' : 'ready';
};

export function Status({ where }: { where: Where }) {
  const { Icon, words } = LOOK[where];
  return <span className={`status status--${where}`}><Icon size={14} aria-hidden="true" />{words}</span>;
}
