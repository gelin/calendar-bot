import { parseIcsToEvents, expandCalendar } from '../src/ical';
import path from 'path';

test('parse test/test.ics produces at least one event', async () => {
  const p = path.resolve('test/test.ics');
  const events = await parseIcsToEvents(p);
  expect(events.length).toBeGreaterThan(0);
});

test('expand repeat.ics returns instances in window', async () => {
  const p = path.resolve('test/repeat.ics');
  // Pick a wide window to capture many recurrences
  const start = '2018-01-01T00:00:00Z';
  const end = '2021-12-31T23:59:59Z';
  const instances = await expandCalendar(p, start, end);
  // We expect multiple instances from recurring events
  expect(instances.length).toBeGreaterThan(5);
});
