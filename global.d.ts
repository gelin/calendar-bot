// Global ambient typings for PoC (editor-only convenience)
declare module 'node-ical' { const x: any; export = x; }
declare module 'commander' { export const Command: any; }
declare module 'rrule' { export function rrulestr(text: string, options?: any): any; export const RRule: any; export const RDate: any; }
declare module 'luxon' { export const DateTime: any; }

declare module 'fs' { const fs: any; export = fs; }
declare module 'path' { const path: any; export = path; }

declare var process: any;

declare var test: any;
declare var expect: any;
declare var describe: any;
