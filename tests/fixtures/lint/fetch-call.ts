// Lint fixture: a network call the receipts command must never make.
export async function download(): Promise<string> {
  const response = await fetch('https://example.com/records');
  return response.text();
}
