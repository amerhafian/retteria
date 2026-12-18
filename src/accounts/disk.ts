import { emptyAccountFile, type AccountFile } from './service';

declare const process: { cwd: () => string; env: { RETTERIA_DATA?: string } };

type FsModule = {
  existsSync(path: string): boolean;
  mkdirSync(path: string, options: { recursive: boolean }): void;
  readFileSync(path: string, encoding: 'utf8'): string;
  renameSync(from: string, to: string): void;
  writeFileSync(path: string, data: string): void;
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

export async function readAccountFile(path = accountFilePath()): Promise<AccountFile> {
  const io = await fs();
  if (!io.existsSync(path)) return emptyAccountFile();
  return JSON.parse(io.readFileSync(path, 'utf8')) as AccountFile;
}

export async function writeAccountFile(file: AccountFile, path = accountFilePath()): Promise<void> {
  const io = await fs();
  const slash = path.lastIndexOf('/');
  if (slash > 0) io.mkdirSync(path.slice(0, slash), { recursive: true });
  const temporary = `${path}.tmp`;
  io.writeFileSync(temporary, JSON.stringify(file));
  io.renameSync(temporary, path);
}
