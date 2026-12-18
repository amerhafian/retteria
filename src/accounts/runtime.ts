import { readAccountFile, withAccountLock, writeAccountFile } from './disk';
import { AccountService } from './service';

let tail: Promise<unknown> = Promise.resolve();

export function withAccounts<T>(fn: (service: AccountService) => Promise<T> | T): Promise<T> {
  const run = tail.then(() =>
    withAccountLock(async () => {
      const service = AccountService.fromJSON(await readAccountFile());
      const result = await fn(service);
      await writeAccountFile(service.toJSON());
      return result;
    }),
  );
  tail = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export async function peekAccountService(): Promise<AccountService> {
  return AccountService.fromJSON(await readAccountFile());
}
