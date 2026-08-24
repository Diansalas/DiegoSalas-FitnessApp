import { useQuery } from '@tanstack/react-query';

import { getSignedUrl } from '@/lib/storage';

type BucketName = 'recipe-photos' | 'recipe-videos' | 'fridge-scans' | 'progress-photos';

export function useSignedUrl(bucket: BucketName, path: string | null | undefined) {
  return useQuery({
    queryKey: ['signed-url', bucket, path],
    enabled: !!path,
    queryFn: () => getSignedUrl(bucket, path!),
    staleTime: 30 * 60 * 1000,
  });
}
