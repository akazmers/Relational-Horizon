import oracledb from 'oracledb';

export interface OracleConnectionConfig {
  user: string;
  password: string;
  connectString: string;
}

export class OracleConnection {
  private pool: oracledb.Pool | null = null;

  constructor(private config: OracleConnectionConfig) {}

  async connect(): Promise<oracledb.Connection> {
    if (!this.pool) {
      this.pool = await oracledb.createPool({
        user: this.config.user,
        password: this.config.password,
        connectString: this.config.connectString,
        poolMin: 1,
        poolMax: 4,
      });
    }
    return this.pool.getConnection();
  }

  async close(): Promise<void> {
    if (this.pool) {
      await this.pool.close(0);
      this.pool = null;
    }
  }
}
