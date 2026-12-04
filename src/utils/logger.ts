import fs from 'node:fs';
import path from 'node:path';
import { Writable } from 'node:stream';
import winston from 'winston';
import { env } from '../config/env';

const LOG_DIR = path.resolve(__dirname, '..', '..', 'logs');
fs.mkdirSync(LOG_DIR, { recursive: true });

const SECRETS =
  /("?(?:password|current_password|new_password|access_token|token|authorization|cvv|credit_card_number)"?\s*[:=]\s*)("[^"]*"|Bearer\s+\S+|[^\s,}]+)/gi;

/** Masks passwords, tokens and card data before anything is written. */
export function mask(text: string): string {
  return text.replace(SECRETS, '$1"***"');
}

const line = winston.format.printf(({ timestamp, level, message, test, worker }) => {
  const ctx = [worker !== undefined ? `w${worker}` : undefined, test].filter(Boolean).join(' | ');
  return `${timestamp} ${level.toUpperCase().padEnd(5)}${ctx ? ` [${ctx}]` : ''} ${mask(String(message))}`;
});

/**
 * Lines logged during the current test. Each Playwright worker is its own process and
 * runs one test at a time, so a single buffer per process is safe.
 */
let currentTestLines: string[] = [];

export const logger = winston.createLogger({
  level: env.logLevel,
  format: winston.format.combine(winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }), line),
  transports: [
    // Console shows warnings only by default to keep reporter output readable; LOG_TO_CONSOLE=true streams every step.
    new winston.transports.Console({ level: process.env.LOG_TO_CONSOLE === 'true' ? env.logLevel : 'warn' }),
    new winston.transports.File({ filename: path.join(LOG_DIR, 'execution.log') }),
    new winston.transports.Stream({
      stream: new Writable({
        write(chunk, _enc, cb) {
          currentTestLines.push(String(chunk).trimEnd());
          cb();
        },
      }),
    }),
  ],
});

/** Called by the logger fixture at the start of each test. */
export function startTestLog(test: string, worker: number): void {
  currentTestLines = [];
  logger.defaultMeta = { test, worker };
}

/** Called by the logger fixture at the end of each test; returns that test's log. */
export function endTestLog(): string {
  logger.defaultMeta = undefined;
  return currentTestLines.join('\n');
}
