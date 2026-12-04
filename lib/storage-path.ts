export function photoStoragePath(imageUrl: string, supabaseUrl: string): string | null {
  try {
    const url = new URL(imageUrl);
    if (url.origin !== new URL(supabaseUrl).origin) return null;
    const prefix = "/storage/v1/object/public/photos/";
    if (!url.pathname.startsWith(prefix)) return null;
    const path = decodeURIComponent(url.pathname.slice(prefix.length));
    if (!path || path.split("/").some((part) => part === ".." || part === ".")) return null;
    return path;
  } catch {
    return null;
  }
}
