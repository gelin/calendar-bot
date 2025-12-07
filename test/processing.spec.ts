import { updateCalendar, sendEvent } from '../src/processing';

// Minimal mocks
class MockBot {
  messages: any[] = [];
  sendMessage(payload: any) {
    this.messages.push(payload);
  }
}

test('updateCalendar with nonexistent path should call save_error', async () => {
  const bot = new MockBot();
  const config: any = {
    enabled: true,
    path: 'nonexistent.ics',
    user_id: 'user1',
    channel_id: 'chan1',
    id: 'cal1',
    name: 'test',
    url: 'http://example.com',
    save_error(err: any) {
      this._err = err;
    },
  };

  await updateCalendar(bot, config);
  expect(config._err).toBeTruthy();
});

test('sendEvent calls bot.sendMessage with formatted text', () => {
  const bot = new MockBot();
  const config: any = { channel_id: 'c1', format: '{title} - {start}' };
  const event: any = { summary: 'Hello', start: '2020-01-01T10:00:00Z' };
  sendEvent(bot as any, config, event);
  expect(bot.messages.length).toBe(1);
  expect(bot.messages[0].chat_id).toBe('c1');
});
