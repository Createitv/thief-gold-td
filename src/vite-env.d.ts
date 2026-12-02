/// <reference types="vite/client" />

declare module 'sql.js' {
  export interface SqlJsStatement {
    bind(params?: Array<string | number | Uint8Array | null>): boolean;
    step(): boolean;
    getAsObject(): Record<string, unknown>;
    free(): boolean;
  }

  export interface SqlJsQueryResult {
    columns: string[];
    values: Array<Array<string | number | Uint8Array | null>>;
  }

  export interface SqlJsDatabase {
    run(sql: string, params?: Array<string | number | Uint8Array | null>): SqlJsDatabase;
    exec(sql: string, params?: Array<string | number | Uint8Array | null>): SqlJsQueryResult[];
    prepare(sql: string): SqlJsStatement;
    export(): Uint8Array;
    close(): void;
  }

  export interface SqlJsStatic {
    Database: new (data?: ArrayLike<number> | Uint8Array | null) => SqlJsDatabase;
  }

  export interface SqlJsConfig {
    locateFile?: (filename: string, prefix?: string) => string;
  }

  export default function initSqlJs(config?: SqlJsConfig): Promise<SqlJsStatic>;
}
