export function absoluteUrl(url: string, path: string): string {
  return `${url}${path}`;
}

export function getUrl(
  env: Record<string, string | undefined> = process.env,
): string {
  const value: string | undefined = env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!value) {
    throw new Error(
      "Missing environment variable: NEXT_PUBLIC_SITE_URL (for example https://your-site.vercel.app)",
    );
  }
  try {
    new URL(value);
  } catch {
    throw new Error(`NEXT_PUBLIC_SITE_URL is not a valid address: "${value}"`);
  }
  return value.replace(/\/+$/, "");
}

export function localizedPath(locale: string, path: string): string {
  const clean: string = path === "/" ? "" : path;
  return `/${locale}${clean}`;
}
