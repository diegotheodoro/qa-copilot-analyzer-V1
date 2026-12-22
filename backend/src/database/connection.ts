import path from 'path';
import fs from 'fs';

// Usa o módulo nativo node:sqlite (Node.js 22.5+ / 24+) evitando compilação nativa C++
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { DatabaseSync } = require('node:sqlite') as {
  DatabaseSync: new (path: string) => {
    exec: (sql: string) => void;
    prepare: (sql: string) => {
      run: (...params: unknown[]) => { changes: number | bigint; lastInsertRowid: number | bigint };
      get: (...params: unknown[]) => Record<string, unknown> | undefined;
      all: (...params: unknown[]) => Array<Record<string, unknown>>;
    };
    close: () => void;
  };
};

type SQLBindValue = string | number | bigint | Uint8Array | null;

function sanitizeValue(value: unknown): SQLBindValue {
  if (value === undefined || value === null) return null;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'bigint' ||
    value instanceof Uint8Array
  ) {
    return value;
  }
  return JSON.stringify(value);
}

function sanitizeParams(params: unknown[]): unknown[] {
  return params.map((param) => {
    if (
      param !== null &&
      typeof param === 'object' &&
      !Array.isArray(param) &&
      !(param instanceof Uint8Array)
    ) {
      const sanitizedObj: Record<string, SQLBindValue> = {};
      for (const [key, val] of Object.entries(param as Record<string, unknown>)) {
        sanitizedObj[key] = sanitizeValue(val);
      }
      return sanitizedObj;
    }
    return sanitizeValue(param);
  });
}

// Caminho do diretório de dados e do arquivo de banco de dados
const dataDir = path.resolve(__dirname, '../../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'qa-copilot.db');
const rawDb = new DatabaseSync(dbPath);

// Interface compatível com better-sqlite3 sobre node:sqlite
export interface PreparedStatement {
  run: (...params: unknown[]) => { changes: number; lastInsertRowid: number };
  get: <T = any>(...params: unknown[]) => T | undefined;
  all: <T = any>(...params: unknown[]) => T[];
}

export interface DatabaseWrapper {
  exec: (sql: string) => void;
  pragma: (statement: string) => void;
  prepare: (sql: string) => PreparedStatement;
  close: () => void;
}

const db: DatabaseWrapper = {
  exec: (sql: string) => {
    rawDb.exec(sql);
  },
  pragma: (statement: string) => {
    rawDb.exec(`PRAGMA ${statement};`);
  },
  prepare: (sql: string): PreparedStatement => {
    const stmt = rawDb.prepare(sql);
    return {
      run: (...params: unknown[]) => {
        const res = stmt.run(...sanitizeParams(params));
        return {
          changes: Number(res.changes),
          lastInsertRowid: Number(res.lastInsertRowid),
        };
      },
      get: <T = any>(...params: unknown[]): T | undefined => {
        const row = stmt.get(...sanitizeParams(params));
        return row ? ({ ...row } as T) : undefined;
      },
      all: <T = any>(...params: unknown[]): T[] => {
        const rows = stmt.all(...sanitizeParams(params));
        return rows.map((row) => ({ ...row } as T));
      },
    };
  },
  close: () => {
    rawDb.close();
  },
};

// Ativa chaves estrangeiras e modo WAL para alta performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Carrega e executa o esquema inicial (tabelas e seed data) de forma resiliente
try {
  const candidatePaths = [
    path.join(__dirname, 'schema.sql'),
    path.join(__dirname, '../../src/database/schema.sql'),
    path.resolve(process.cwd(), 'src/database/schema.sql'),
    path.resolve(process.cwd(), 'backend/src/database/schema.sql'),
  ];

  const foundPath = candidatePaths.find((p) => fs.existsSync(p));
  if (foundPath) {
    const schemaSql = fs.readFileSync(foundPath, 'utf-8');
    db.exec(schemaSql);
  } else {
    console.warn('Arquivo schema.sql não encontrado nos caminhos candidatos. Verifique o build.');
  }
} catch (error) {
  console.error('Erro ao executar o esquema SQL inicial:', error);
}

export default db;
export { db };
