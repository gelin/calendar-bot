// Lightweight ambient module declarations to satisfy TypeScript during PoC development

declare module 'node-ical' {
  const content: any;
  export = content;
}

declare module 'commander' {
  export class Command {
    name(name: string): this;
    description(desc: string): this;
    version(v: string): this;
    command(name: string): this;
    argument(name: string, desc: string): this;
    description(desc: string): this;
    action(fn: (...args: any[]) => any): this;
    parseAsync(argv?: string[]): Promise<void>;
    outputHelp(): void;
  }
}

declare module 'rrule' {
  export function rrulestr(text: string, options?: any): any;
  export class RRule {}
  export class RDate {}
}

declare module 'luxon' {
  export class DateTime {
    static fromJSDate(d: Date, opts?: any): DateTime;
    static fromISO(s: string, opts?: any): DateTime;
    toISO(): string | null;
    toUTC(): DateTime;
    get hour(): number;
    get minute(): number;
    static now(): DateTime;
  }
}

// Minimal declarations for Node built-ins used in the PoC
declare module 'fs' {
  const fs: any;
  export = fs;
}

declare module 'path' {
  const path: any;
  export = path;
}

declare var process: any;

// Minimal Jest globals for editor
declare var test: any;
declare var expect: any;

declare var describe: any;
