import { useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, Text } from 'react-native';

import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { useProfile } from '@/hooks/use-profile';

const GROUPS = [
  {
    title: 'Meal Generation',
    description: 'What counts as "healthy" and how ingredients are matched.',
    href: '/(tabs)/settings/admin/meal-defaults' as const,
  },
  {
    title: 'Nutrition Formula',
    description: 'The BMR/TDEE formula and per-goal calorie/macro factors.',
    href: '/(tabs)/settings/admin/nutrition-formula' as const,
  },
  {
    title: 'AI Coach',
    description: 'Volume landmarks, deload cadence, and exercise-pool guards.',
    href: '/(tabs)/settings/admin/ai-coach-defaults' as const,
  },
  {
    title: 'User Management',
    description: 'See every user and set who is a coach or admin.',
    href: '/(tabs)/settings/admin/users' as const,
  },
];

export default function AdminIndex() {
  const router = useRouter();
  const profile = useProfile();

  if (profile.isLoading) {
    return (
      <Screen>
        <ActivityIndicator />
      </Screen>
    );
  }

  // Fail closed: a query error must gate the same as "not an admin", never
  // fall through to showing admin content. Server-side enforcement is the
  // existing is_admin() RLS check on app_settings writes -- this is the
  // client-side belt-and-suspenders companion (the nav entry to get here is
  // already hidden for non-admins).
  if (profile.error || profile.data?.role !== 'admin') {
    return (
      <Screen>
        <ErrorState
          message={profile.error ? "Couldn't load your profile." : 'Admins only.'}
          onRetry={profile.error ? () => profile.refetch() : undefined}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-4 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">Back Office</Text>
        {GROUPS.map((group) => (
          <Card key={group.href} onPress={() => router.push(group.href)}>
            <Text className="text-base font-semibold text-text dark:text-text-dark">
              {group.title}
            </Text>
            <Text className="text-sm text-text-muted dark:text-text-muted-dark">
              {group.description}
            </Text>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}
