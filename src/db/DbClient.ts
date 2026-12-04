import mysql, { Pool, RowDataPacket } from 'mysql2/promise';
import { Env } from '../config/env';
import { logger } from '../utils/logger';
import { step } from '../utils/step';

/** Small MySQL/MariaDB client: parameterised queries only, each logged and run as a step. */
export class DbClient {
  private pool: Pool;

  constructor(config: NonNullable<Env['db']>) {
    this.pool = mysql.createPool({ ...config, connectionLimit: 2, timezone: 'Z', decimalNumbers: true });
  }

  async query<T extends RowDataPacket = RowDataPacket>(sql: string, params: unknown[] = []): Promise<T[]> {
    const oneLine = sql.replace(/\s+/g, ' ').trim();
    return step(`DB ${oneLine.slice(0, 80)}`, async () => {
      const started = Date.now();
      const [rows] = await this.pool.query<T[]>(sql, params);
      logger.info(`DB ${oneLine} params=${JSON.stringify(params)} -> ${rows.length} row(s) (${Date.now() - started} ms)`);
      return rows;
    });
  }

  async one<T extends RowDataPacket = RowDataPacket>(sql: string, params: unknown[] = []): Promise<T | undefined> {
    return (await this.query<T>(sql, params))[0];
  }

  async ping(): Promise<boolean> {
    try {
      await this.pool.query('SELECT 1');
      return true;
    } catch (error) {
      logger.warn(`DB not reachable: ${(error as Error).message}`);
      return false;
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
