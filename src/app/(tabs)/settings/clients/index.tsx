import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Share, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { useInviteClient, useMyClients, usePendingInvitesSent } from '@/hooks/use-coach-clients';

export default function MyClients() {
  const router = useRouter();
  const clients = useMyClients();
  const invitesSent = usePendingInvitesSent();
  const inviteClient = useInviteClient();

  const [email, setEmail] = useState('');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [noAccountEmail, setNoAccountEmail] = useState<string | null>(null);
  const [inviteSent, setInviteSent] = useState(false);

  const loading = clients.isLoading || invitesSent.isLoading;
  const error = clients.error ?? invitesSent.error;

  async function handleInvite() {
    setInviteError(null);
    setNoAccountEmail(null);
    setInviteSent(false);
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setInviteError('Enter a client email.');
      return;
    }
    try {
      await inviteClient.mutateAsync(trimmedEmail);
      setEmail('');
      setInviteSent(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Couldn't send that invite.";
      setInviteError(message);
      if (message.startsWith('No account found for')) {
        setNoAccountEmail(trimmedEmail);
      }
    }
  }

  async function handleShareSignUpInvite() {
    if (!noAccountEmail) return;
    await Share.share({
      message: `I'd like to add you as a client in my fitness app. Download it and sign up with this email address (${noAccountEmail}) -- once you're signed up, I'll be able to send you meal and workout plans.`,
    });
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-5 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">My Clients</Text>

        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">Invite a client</Text>
          <View className="flex-row gap-2">
            <View className="flex-1">
              <TextField
                label=""
                value={email}
                onChangeText={setEmail}
                placeholder="client@email.com"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
            <Button label="Invite" onPress={handleInvite} loading={inviteClient.isPending} />
          </View>
          {inviteError ? (
            <Text className="text-sm text-danger dark:text-danger-dark">{inviteError}</Text>
          ) : null}
          {noAccountEmail ? (
            <Button
              label="Share a sign-up invite"
              variant="secondary"
              onPress={handleShareSignUpInvite}
            />
          ) : null}
          {inviteSent ? (
            <Text className="text-sm text-success dark:text-success-dark">
              Invite sent -- they need to accept it from their own Settings.
            </Text>
          ) : null}
        </View>

        {loading ? (
          <ActivityIndicator />
        ) : error ? (
          <ErrorState
            message="Couldn't load your clients."
            onRetry={() => {
              clients.refetch();
              invitesSent.refetch();
            }}
          />
        ) : (
          <>
            {invitesSent.data && invitesSent.data.length > 0 ? (
              <View className="gap-2">
                <Text className="text-lg font-semibold text-text dark:text-text-dark">
                  Pending invites
                </Text>
                {invitesSent.data.map((invite) => (
                  <Card key={invite.id} variant="solid">
                    <Text className="text-base text-text dark:text-text-dark">
                      {invite.client_email}
                    </Text>
                    <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                      Waiting for them to accept.
                    </Text>
                  </Card>
                ))}
              </View>
            ) : null}

            <View className="gap-2">
              <Text className="text-lg font-semibold text-text dark:text-text-dark">Clients</Text>
              {clients.data && clients.data.length > 0 ? (
                clients.data.map((client) => (
                  <Card
                    key={client.id}
                    variant="solid"
                    onPress={() =>
                      router.push({
                        pathname: '/(tabs)/settings/clients/[clientId]',
                        params: { clientId: client.client_id, clientEmail: client.client_email },
                      })
                    }
                  >
                    <Text className="text-base font-semibold text-text dark:text-text-dark">
                      {client.client_email}
                    </Text>
                  </Card>
                ))
              ) : (
                <EmptyState
                  title="No clients yet"
                  message="Invite a client by email to get started."
                />
              )}
            </View>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
