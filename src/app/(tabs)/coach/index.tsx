import { useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { HeroBanner } from '@/components/ui/hero-image';
import { Screen } from '@/components/ui/screen';
import { useHeroImageSource } from '@/hooks/use-app-images';
import { useAICoachCheckins, useAICoachProfile } from '@/hooks/use-ai-coach';
import { useActiveWorkoutPlan } from '@/hooks/use-workout-plan';
import { EXPERIENCE_LEVELS, PRIMARY_GOALS } from '@/lib/ai-coach';
import { daysBetween, getTodayISO } from '@/lib/date';

const CHECKIN_DUE_DAYS = 28;

export default function CoachIndex() {
  const router = useRouter();
  const heroSource = useHeroImageSource('coach');
  const profile = useAICoachProfile();
  const checkins = useAICoachCheckins();
  const activePlan = useActiveWorkoutPlan();

  const loading = profile.isLoading || checkins.isLoading || activePlan.isLoading;
  const error = profile.error ?? checkins.error ?? activePlan.error;

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator />
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen>
        <ErrorState
          message="Couldn't load your coach."
          onRetry={() => {
            profile.refetch();
            checkins.refetch();
            activePlan.refetch();
          }}
        />
      </Screen>
    );
  }

  if (!profile.data) {
    return (
      <Screen>
        <View className="gap-4">
          <HeroBanner
            source={heroSource}
            title="Your coach"
            subtitle="Programming built around you"
          />
          <EmptyState
            title="Set up your AI coach"
            message="Answer a few questions and get a routine tailored to your days, experience, and goals."
          />
          <Button label="Get started" onPress={() => router.push('/(tabs)/coach/onboarding')} />
        </View>
      </Screen>
    );
  }

  const coachProfile = profile.data;
  const lastCheckin = checkins.data?.[0];
  const referenceDateISO = lastCheckin?.checkin_date ?? activePlan.data?.created_at.slice(0, 10);
  const daysSinceReference = referenceDateISO ? daysBetween(referenceDateISO, getTodayISO()) : 0;
  const checkinDue = !!activePlan.data && daysSinceReference >= CHECKIN_DUE_DAYS;

  const experienceLabel = EXPERIENCE_LEVELS.find(
    (level) => level.value === coachProfile.experience_level,
  )?.label;
  const goalLabel = PRIMARY_GOALS.find((goal) => goal.value === coachProfile.primary_goal)?.label;

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-4 pb-8" showsVerticalScrollIndicator={false}>
        <HeroBanner
          source={heroSource}
          title="Your coach"
          subtitle="Programming built around you"
        />

        <Card>
          <View className="gap-1">
            <Text className="text-base font-semibold text-text dark:text-text-dark">
              {profile.data.training_days_per_week} days/week ·{' '}
              {profile.data.session_length_minutes} min sessions
            </Text>
            <Text className="text-sm text-text-muted dark:text-text-muted-dark">
              {experienceLabel} · {goalLabel}
            </Text>
          </View>
        </Card>

        {!activePlan.data ? (
          <EmptyState
            title="No active routine yet"
            message="Generate a routine from your coach profile."
          />
        ) : null}

        {activePlan.data ? (
          <Card onPress={() => router.push('/(tabs)/workouts/plan')}>
            <Text className="text-base font-semibold text-text dark:text-text-dark">
              View current plan
            </Text>
          </Card>
        ) : null}

        <Button
          label={activePlan.data ? 'Generate a new routine' : 'Generate my routine'}
          variant="secondary"
          onPress={() => router.push('/(tabs)/coach/generate')}
        />

        {activePlan.data ? (
          <View className="gap-2">
            {checkinDue ? (
              <Text className="text-sm text-warning dark:text-warning-dark">
                Check-in recommended — it&apos;s been {daysSinceReference} days since your plan was
                last reviewed.
              </Text>
            ) : null}
            <Button label="Start check-in" onPress={() => router.push('/(tabs)/coach/checkin')} />
          </View>
        ) : null}

        <Button
          label="Edit coach profile"
          variant="secondary"
          onPress={() => router.push('/(tabs)/coach/onboarding')}
        />

        {checkins.data && checkins.data.length > 0 ? (
          <View className="gap-2">
            <Text className="text-lg font-semibold text-text dark:text-text-dark">
              Past check-ins
            </Text>
            {checkins.data.map((checkin) => (
              <Card key={checkin.id}>
                <Text className="text-sm font-medium text-text dark:text-text-dark">
                  {checkin.checkin_date} · {checkin.adjustment_type}
                </Text>
                <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                  {checkin.adjustment_reasoning}
                </Text>
              </Card>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
