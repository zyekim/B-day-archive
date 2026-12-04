import { createServiceClient, SUPABASE_URL } from "./supabase";
import { photoStoragePath } from "./storage-path";

/** 초대 권한 확인 후에만 짧게 유효한 사진 주소를 발급한다. */
export async function signedPhotos<T extends { image_url: string }>(items: T[], client = createServiceClient()): Promise<T[]> {
  if (!items.length) return [];
  const paths = items.map((item) => photoStoragePath(item.image_url, SUPABASE_URL ?? ""));
  if (paths.some((path) => !path)) throw new Error("Invalid private photo path");
  const uniquePaths = [...new Set(paths as string[])];
  const { data, error } = await client.storage.from("photos").createSignedUrls(uniquePaths, 900);
  if (error || !data) throw new Error("Private photos could not be loaded");
  const urls = new Map(data.map((item) => [item.path, item.signedUrl]));
  return items.map((item, index) => {
    const signedUrl = urls.get(paths[index]!);
    if (!signedUrl) throw new Error("Private photo URL is missing");
    return { ...item, image_url: signedUrl };
  });
}
