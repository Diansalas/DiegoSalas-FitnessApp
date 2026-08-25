import { File } from 'expo-file-system';

import { supabase } from '@/lib/supabase';

type BucketName =
  'recipe-photos' | 'recipe-videos' | 'fridge-scans' | 'progress-photos' | 'app-images';

// Every private bucket uses the same path convention: <user_id>/<...>, which
// is exactly what each bucket's storage.objects RLS policy checks against.
export async function uploadToBucket(
  bucket: BucketName,
  path: string,
  localUri: string,
  contentType: string,
): Promise<string> {
  // React Native's fetch().blob() silently produces a zero-byte body when
  // reading a local file:// URI -- every upload "succeeds" but the stored
  // object is empty. Read the file's actual bytes via expo-file-system
  // instead, which is what Supabase's storage upload actually needs.
  const arrayBuffer = await new File(localUri).arrayBuffer();

  const { error } = await supabase.storage.from(bucket).upload(path, arrayBuffer, {
    contentType,
    upsert: true,
  });
  if (error) {
    throw error;
  }
  return path;
}

export async function getSignedUrl(
  bucket: BucketName,
  path: string,
  expiresInSeconds = 3600,
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, expiresInSeconds);
  if (error || !data) {
    throw error ?? new Error('Failed to create signed URL');
  }
  return data.signedUrl;
}

export function getPublicUrl(bucket: BucketName, path: string): string {
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

export async function deleteFromBucket(bucket: BucketName, paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await supabase.storage.from(bucket).remove(paths);
  if (error) {
    throw error;
  }
}
