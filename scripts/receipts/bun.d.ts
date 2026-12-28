// The one Bun API the receipts command's git helper uses. Declared here so
// `tsc` can check scripts/receipts/git.ts without adding the full Bun type
// package; the command itself runs on Bun (`bun run receipts`).
declare namespace Bun {
  interface SpawnSyncResult {
    readonly exitCode: number | null;
    readonly stdout: { toString(): string };
    readonly stderr: { toString(): string };
  }

  function spawnSync(
    command: string[],
    options?: { stdout?: 'pipe'; stderr?: 'pipe'; stdin?: 'ignore' },
  ): SpawnSyncResult;
}
