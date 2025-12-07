import { Event as IcalEvent } from './ical';

export interface UserConfig {
  language?: string;
  format?: string;
}

// Minimal formatter that mirrors Python's format_event behavior for PoC
export function formatEvent(userConfig: any, event: IcalEvent): string {
  const title = event.summary ?? '<no title>';
  const location = event.location ?? '';
  const start = event.start ?? '';
  const desc = event.description ?? '';
  const fmt = (userConfig && userConfig.format) || '{title} | {start}';
  // Simple replacement
  return fmt.replace('{title}', title).replace('{start}', start).replace('{location}', location).replace('{description}', desc);
}
