export function getRequiredEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) {
    throw new Error(`${name} is missing`);
  }
  return value;
}

export function getOptionalEnv(name: string): string | null {
  return Deno.env.get(name) ?? null;
}
