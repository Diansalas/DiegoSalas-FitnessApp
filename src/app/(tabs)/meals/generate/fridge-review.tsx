import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Switch, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { useFridgeScan, useUpdateFridgeScan } from '@/hooks/use-fridge-scan';
import { deleteFromBucket } from '@/lib/storage';

type Confidence = 'high' | 'medium' | 'low';

type ReviewRow = {
  key: string;
  name: string;
  quantity: string;
  confidence: Confidence | null;
  included: boolean;
};

const CONFIDENCE_VARIANT: Record<Confidence, 'success' | 'warning' | 'danger'> = {
  high: 'success',
  medium: 'warning',
  low: 'danger',
};

export default function FridgeReview() {
  const router = useRouter();
  const { scanId } = useLocalSearchParams<{ scanId: string }>();
  const scan = useFridgeScan(scanId);
  const updateFridgeScan = useUpdateFridgeScan();

  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [keepPhotos, setKeepPhotos] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const extracted = scan.data?.extracted_ingredients as
      | { items?: { name: string; confidence: Confidence; estimated_quantity: string | null }[] }
      | undefined;
    if (!extracted?.items) return;

    setRows(
      extracted.items.map((item, index) => ({
        key: `${item.name}-${index}`,
        name: item.name,
        quantity: item.estimated_quantity ?? '',
        confidence: item.confidence,
        included: item.confidence === 'high',
      })),
    );
  }, [scan.data]);

  function updateRow(key: string, updates: Partial<ReviewRow>) {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...updates } : row)));
  }

  function removeRow(key: string) {
    setRows((current) => current.filter((row) => row.key !== key));
  }

  function addRow() {
    setRows((current) => [
      ...current,
      { key: `manual-${Date.now()}`, name: '', quantity: '', confidence: null, included: true },
    ]);
  }

  async function handleConfirm() {
    if (!scan.data) return;
    setSaving(true);
    setError(null);

    try {
      const reviewedIngredients = rows
        .filter((row) => row.included && row.name.trim())
        .map((row) => ({ name: row.name.trim(), quantity: row.quantity.trim() }));

      await updateFridgeScan.mutateAsync({
        id: scan.data.id,
        updates: {
          reviewed_ingredients: reviewedIngredients,
          reviewed_at: new Date().toISOString(),
        },
      });

      if (keepPhotos) {
        await updateFridgeScan.mutateAsync({
          id: scan.data.id,
          updates: { photo_retained: true },
        });
      } else if (scan.data.photo_paths.length > 0) {
        await deleteFromBucket('fridge-scans', scan.data.photo_paths);
        await updateFridgeScan.mutateAsync({ id: scan.data.id, updates: { photo_paths: [] } });
      }

      router.back();
    } catch {
      setError("Couldn't save your review. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (scan.isLoading) {
    return (
      <Screen>
        <ActivityIndicator />
      </Screen>
    );
  }

  if (scan.error || !scan.data) {
    return (
      <Screen>
        <ErrorState message="Couldn't load this scan." onRetry={() => scan.refetch()} />
      </Screen>
    );
  }

  const notes = (scan.data.extracted_ingredients as { notes?: string } | null)?.notes;

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-5 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">Review ingredients</Text>
        <Text className="text-base text-text-muted dark:text-text-muted-dark">
          Check the items you have, edit anything wrong, and add anything we missed.
        </Text>

        {notes ? (
          <View className="rounded-xl bg-info/15 p-3 dark:bg-info-dark/20">
            <Text className="text-sm text-info dark:text-info-dark">{notes}</Text>
          </View>
        ) : null}

        <View className="gap-3">
          {rows.map((row) => (
            <View
              key={row.key}
              className="gap-2 rounded-2xl border border-border bg-surface p-3 dark:border-border-dark dark:bg-surface-dark"
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2">
                  <Switch
                    value={row.included}
                    onValueChange={(value) => updateRow(row.key, { included: value })}
                  />
                  {row.confidence ? (
                    <Chip label={row.confidence} variant={CONFIDENCE_VARIANT[row.confidence]} />
                  ) : null}
                </View>
                <Button label="Remove" variant="destructive" onPress={() => removeRow(row.key)} />
              </View>
              <TextField
                label="Name"
                value={row.name}
                onChangeText={(value) => updateRow(row.key, { name: value })}
              />
              <TextField
                label="Quantity (optional)"
                value={row.quantity}
                onChangeText={(value) => updateRow(row.key, { quantity: value })}
              />
            </View>
          ))}
        </View>

        <Button label="Add an ingredient" onPress={addRow} variant="secondary" />

        <View className="flex-row items-center gap-2">
          <Switch value={keepPhotos} onValueChange={setKeepPhotos} />
          <Text className="text-sm text-text dark:text-text-dark">Keep these photos</Text>
        </View>

        {error ? <ErrorState message={error} onRetry={handleConfirm} /> : null}

        <Button label="Confirm ingredients" onPress={handleConfirm} loading={saving} />
      </ScrollView>
    </Screen>
  );
}
