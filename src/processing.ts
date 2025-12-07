import { formatEvent } from './formatting';
import { parseIcsToEvents, Event as IcalEvent } from './ical';

export async function updateCalendars(bot: any, config: any) {
  const calendars = config.all_calendars ? config.all_calendars() : [];
  for (const calendar of calendars) {
    await updateCalendar(bot, calendar);
  }
  // placeholder for stats update
  if (typeof config.update_stats === 'function') config.update_stats();
}

export async function updateCalendar(bot: any, config: any) {
  if (!config.enabled) {
    // skip disabled
    return;
  }

  try {
    // For PoC we assume config has .path pointing to an ics file
    const icsPath = config.path;
    const events = await parseIcsToEvents(icsPath);

    if (!config.verified) {
      bot.sendMessage({ chat_id: config.channel_id, text: `Events from ${config.id} will be notified here` });
      if (typeof config.save_calendar === 'function') config.save_calendar({});
      bot.sendMessage({ chat_id: config.user_id, text: `Verified calendar ${config.id}\nName: ${config.name}\nURL: ${config.url}\nChannel: ${config.channel_id}` });
    }

    for (const event of events) {
      sendEvent(bot, config, event);
      if (typeof config.event_notified === 'function') config.event_notified(event);
      if (typeof config.save_events === 'function') config.save_events();
    }

    if (typeof config.save_error === 'function') config.save_error(null);
  } catch (e: any) {
    if (typeof config.save_error === 'function') config.save_error(e);
    try {
      if (config.user_id && typeof bot.sendMessage === 'function') {
        bot.sendMessage({ chat_id: config.user_id, text: `Failed to process calendar /cal${config.id}:\n${String(e)}` });
      }
    } catch (err) {
      // swallow
    }
  }
}

export function sendEvent(bot: any, config: any, event: IcalEvent) {
  bot.sendMessage({ chat_id: config.channel_id, text: formatEvent(config, event) });
}
