export type FormState = { error?: string; success?: string } | undefined;

export function str(fd: FormData, key: string, max = 500): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export function optionalStr(fd: FormData, key: string, max = 500): string | null {
  const v = str(fd, key, max);
  return v === "" ? null : v;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
