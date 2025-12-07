#!/usr/bin/env node
import { Command } from 'commander';
import { parseIcsToEvents } from './ical';

const program = new Command();
program.name('calbot-ts').description('Calendar bot (TypeScript PoC)').version('0.1.0');

program
  .command('print')
  .argument('<file>', 'ICS file path')
  .description('Parse an ICS file and print events')
  .action(async (file: string) => {
    try {
      const events = await parseIcsToEvents(file);
      for (const ev of events) {
        console.log(`${ev.start} | ${ev.summary ?? '<no summary>'} | uid=${ev.uid}`);
      }
    } catch (err: any) {
      console.error('Error:', err?.message ?? err);
      process.exit(2);
    }
  });

if (process.argv.length <= 2) {
  program.outputHelp();
} else {
  program.parseAsync(process.argv);
}
