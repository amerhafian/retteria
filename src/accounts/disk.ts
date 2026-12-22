import { emptyAccountFile, type AccountFile } from './service';

declare const process: { cwd: () => string; env: { RETTERIA_DATA?: string } };

type FsModule = {
  existsSync(path: string): boolean;
  mkdirSync(path: string, options: { recursive: boolean }): void;
  readFileSync(path: string, encoding: 'utf8'): string;
  renameSync(from: string, to: string): void;
  statSync(path: string): { mtimeMs: number };
  unlinkSync(path: string): void;
  writeFileSync(path: string, data: string, options?: { flag?: string }): void;
};

let files: FsModule | null = null;

async function fs(): Promise<FsModule> {
  if (files) return files;
  const specifier = 'node:' + 'fs';
  files = (await import(specifier)) as FsModule;
  return files;
}

export function accountFilePath(): string {
  return process.env.RETTERIA_DATA || `${process.cwd()}/data/retteria.json`;
}

function ensureAccountDirectory(io: FsModule, path: string): void {
  const slash = path.lastIndexOf('/');
  if (slash > 0) io.mkdirSync(path.slice(0, slash), { recursive: true });
}

export async function readAccountFile(path = accountFilePath()): Promise<AccountFile> {
  const io = await fs();
  if (!io.existsSync(path)) return emptyAccountFile();
  return JSON.parse(io.readFileSync(path, 'utf8')) as AccountFile;
}

export async function withAccountLock<T>(fn: () => Promise<T>): Promise<T> {
  const io = await fs();
  const path = accountFilePath();
  ensureAccountDirectory(io, path);
  const lock = `${path}.lock`;
  const started = Date.now();
  for (;;) {
    try {
      io.writeFileSync(lock, '1', { flag: 'wx' });
      break;
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? String((error as { code: unknown }).code) : '';
      if (code !== 'EEXIST') throw error;
      try {
        if (Date.now() - io.statSync(lock).mtimeMs > 5000) {
          io.unlinkSync(lock);
          continue;
        }
      } catch {
        continue;
      }
      if (Date.now() - started > 10000) throw new Error('account_lock_timeout');
      await new Promise((resolve) => setTimeout(resolve, 15));
    }
  }
  try {
    return await fn();
  } finally {
    try {
      io.unlinkSync(lock);
    } catch {
      // The next writer takes a missing lock.
    }
  }
}

export async function writeAccountFile(file: AccountFile, path = accountFilePath()): Promise<void> {
  const io = await fs();
  ensureAccountDirectory(io, path);
  const temporary = `${path}.tmp`;
  io.writeFileSync(temporary, JSON.stringify(file));
  io.renameSync(temporary, path);
}
