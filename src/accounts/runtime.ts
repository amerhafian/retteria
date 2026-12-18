import { readAccountFile, writeAccountFile } from './disk';
import { AccountService } from './service';

export async function withAccounts<T>(fn: (service: AccountService) => Promise<T> | T): Promise<T> {
  const service = AccountService.fromJSON(await readAccountFile());
  const result = await fn(service);
  await writeAccountFile(service.toJSON());
  return result;
}

export async function peekAccountService(): Promise<AccountService> {
  return AccountService.fromJSON(await readAccountFile());
}
