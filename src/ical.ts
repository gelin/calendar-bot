// Minimal TypeScript ICS parser wrapper for PoC
import fs from 'fs';
import path from 'path';
import nodeIcal from 'node-ical';
import { DateTime } from 'luxon';
import { rrulestr } from 'rrule';

export interface Event {
  uid: string;
  summary?: string;
  description?: string;
  location?: string;
  start: string; // ISO (UTC)
  end?: string; // ISO (UTC)
  allDay: boolean;
  tz?: string;
  rrule?: string;
  exdate?: string[]; // ISO UTC strings
  recurrenceId?: string; // ISO UTC if this is an override instance
  raw?: any;
}

export interface Instance {
  uid: string; // uid of base event
  start: string; // ISO UTC
  end?: string; // ISO UTC
  summary?: string;
  isException: boolean; // true if this instance comes from an override (RECURRENCE-ID)
  recurrenceId?: string; // ISO UTC of the original recurrence
  base?: Event; // reference to base event
}

// Helper: convert Date or ISO-like string into a non-null ISO string (UTC)
function toIsoString(val: any): string | undefined {
  if (val == null) return undefined;
  try {
    if (val instanceof Date) {
      const dt = DateTime.fromJSDate(val, { zone: 'utc' });
      return dt.toISO() ?? dt.toUTC().toISO() ?? val.toISOString();
    }
    // Try parse as ISO
    const dt2 = DateTime.fromISO(String(val), { zone: 'utc' });
    const iso = dt2.toISO();
    if (iso) return iso;
    // Fallback: attempt JS Date
    const d = new Date(String(val));
    if (!isNaN(d.getTime())) return d.toISOString();
  } catch (e) {
    // fallback
  }
  try {
    return String(val);
  } catch (e) {
    return undefined;
  }
}

// Expand calendar events into instances between windowStart and windowEnd (ISO strings)
export async function expandCalendar(filePath: string, windowStartISO: string, windowEndISO: string): Promise<Instance[]> {
  const events = await parseIcsToEvents(filePath);

  // Build maps: base events (with rrule) by UID, overrides by UID -> recurrenceId
  const baseEvents: Map<string, Event[]> = new Map();
  const overrides: Map<string, Map<string, Event>> = new Map();

  for (const e of events) {
    if (e.recurrenceId) {
      // This is an override/exception instance
      const map = overrides.get(e.uid) || new Map<string, Event>();
      map.set(e.recurrenceId, e);
      overrides.set(e.uid, map);
    } else if (e.rrule) {
      const arr = baseEvents.get(e.uid) || [];
      arr.push(e);
      baseEvents.set(e.uid, arr);
    }
  }

  const instances: Instance[] = [];
  const windowStart = new Date(windowStartISO);
  const windowEnd = new Date(windowEndISO);

  // Helper to push a single instance
  const pushInstance = (uid: string, startDate: Date, endDate: Date | undefined, summary: string | undefined, isException = false, recurrenceId?: string, base?: Event) => {
    instances.push({
      uid,
      start: startDate.toISOString(),
      end: endDate ? endDate.toISOString() : undefined,
      summary,
      isException,
      recurrenceId,
      base,
    });
  };

  // First, create instances for single (non-recurring) events
  for (const e of events) {
    if (!e.rrule && !e.recurrenceId) {
      // single occurrence
      const startDate = new Date(e.start);
      const endDate = e.end ? new Date(e.end) : undefined;
      if (startDate <= windowEnd && startDate >= windowStart) {
        pushInstance(e.uid, startDate, endDate, e.summary, false, undefined, e);
      }
    }
  }

  // Now expand recurring base events
  for (const [uid, bases] of baseEvents.entries()) {
    // There can be multiple base events per UID (rare) — process each
    for (const base of bases) {
      try {
        // Build RRULE string; include DTSTART to provide dtstart for rrulestr
        // The rrulestr parser expects a string; if base.rrule already contains 'RRULE:' prefix it's fine.
        const ruleText = base.rrule!.toString().startsWith('RRULE') ? base.rrule! : `RRULE:${base.rrule}`;

        // Build rrulestr with DTSTART in UTC (as ISO without Z?) rrulestr supports DTSTART in string if provided.
        const dtstart = new Date(base.start);
        // rrulestr accepts options; use rrulestr from rrule library
        let rule; // any
        try {
          // Try parsing with DTSTART provided via header
          rule = rrulestr(ruleText, { dtstart });
        } catch (e) {
          // Fallback: parse without dtstart then set dtstart
          rule = rrulestr(ruleText);
          if (rule.options) rule.options.dtstart = dtstart;
        }

        // Collect EXDATEs as Date objects
        const exDates: Date[] = [];
        if (base.exdate && base.exdate.length) {
          for (const ex of base.exdate) {
            exDates.push(new Date(ex));
          }
        }

        // Get occurrences between windowStart/windowEnd
        const betweenDates: Date[] = rule.between(windowStart, windowEnd, true);

        for (const occ of betweenDates) {
          // If this occ is in EXDATE list, skip
          const isExcluded = exDates.some((exd) => exd.getTime() === occ.getTime());
          if (isExcluded) continue;

          // Check overrides map for this UID
          const overrideMap = overrides.get(uid);
          const occIso = occ.toISOString();
          if (overrideMap && overrideMap.has(occIso)) {
            const over = overrideMap.get(occIso)!;
            const overStart = new Date(over.start);
            const overEnd = over.end ? new Date(over.end) : undefined;
            pushInstance(uid, overStart, overEnd, over.summary, true, occIso, over);
          } else {
            // Use base start/end offset to compute instance end (keep same duration)
            const duration = base.end ? new Date(base.end).getTime() - new Date(base.start).getTime() : undefined;
            const instEnd = duration ? new Date(occ.getTime() + duration) : undefined;
            pushInstance(uid, occ, instEnd, base.summary, false, occIso, base);
          }
        }
      } catch (err) {
        // ignore faulty rule parsing for PoC
        // console.warn('Failed to expand rrule for', base.uid, err);
      }
    }
  }

  // Also include override events that fell outside rrule expansion window but are themselves single (rare)
  for (const [uid, map] of overrides.entries()) {
    for (const over of map.values()) {
      const s = new Date(over.start);
      if (s >= windowStart && s <= windowEnd) {
        // If we already included this recurrence above, skip (we included overrides when matching occIso)
        const exists = instances.some((i) => i.uid === uid && i.start === s.toISOString());
        if (!exists) pushInstance(uid, s, over.end ? new Date(over.end) : undefined, over.summary, true, over.recurrenceId, over);
      }
    }
  }

  // Sort instances by start
  instances.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
  return instances;
}

export async function parseIcsToEvents(filePath: string): Promise<Event[]> {
  const abs = path.resolve(filePath);
  if (!fs.existsSync(abs)) throw new Error(`File not found: ${abs}`);

  const data = await nodeIcal.async.parseFile(abs).catch((err: any) => {
    throw new Error(`Failed to parse ICS: ${err?.message ?? err}`);
  });

  const events: Event[] = [];

  for (const key of Object.keys(data)) {
    const comp = (data as any)[key];
    if (comp && comp.type === 'VEVENT') {
      // Normalize DTSTART/DTEND using luxon; output UTC ISO strings
      let startIso: string | undefined;
      let endIso: string | undefined;
      let allDay = false;

      if (comp.start) {
        startIso = toIsoString(comp.start);
      }

      if (comp.end) {
        endIso = toIsoString(comp.end);
      }

      // Heuristic for all-day: if original DTSTART had no time component, node-ical still creates a Date at midnight.
      try {
        if (comp.start instanceof Date) {
          const d = DateTime.fromJSDate(comp.start);
          if (d.hour === 0 && d.minute === 0 && (!comp.end || DateTime.fromJSDate(comp.end).hour === 0)) {
            allDay = true;
          }
        }
      } catch (e) {
        // ignore
      }

      // Extract RRULE as string if available
      let rruleStr: string | undefined;
      try {
        if (comp.rrule) {
          // node-ical may provide rrule as object with toString
          if (typeof comp.rrule === 'string') rruleStr = comp.rrule;
          else if (typeof comp.rrule.toString === 'function') rruleStr = comp.rrule.toString();
        }
      } catch (e) {
        // ignore
      }

      // Extract EXDATEs (node-ical may expose exdate as object map)
      const exdates: string[] = [];
      if (comp.exdate) {
        if (Array.isArray(comp.exdate)) {
          for (const d of comp.exdate) {
            const iso = toIsoString(d);
            if (iso) exdates.push(iso);
          }
        } else if (typeof comp.exdate === 'object') {
          for (const k of Object.keys(comp.exdate)) {
            const d = comp.exdate[k];
            const iso = toIsoString(d);
            if (iso) exdates.push(iso);
          }
        }
      }

      const evt: Event = {
        uid: comp.uid || key,
        summary: comp.summary,
        description: comp.description,
        location: comp.location,
        start: startIso || new Date().toISOString(),
        end: endIso,
        allDay,
        tz: comp.tzid || undefined,
        rrule: rruleStr,
        exdate: exdates,
        recurrenceId: comp.recurrenceid ? toIsoString(comp.recurrenceid) : undefined,
        raw: comp,
      };

      events.push(evt);
    }
  }

  return events.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
}
