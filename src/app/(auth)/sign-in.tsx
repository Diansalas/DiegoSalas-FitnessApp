import { Link } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { supabase } from '@/lib/supabase';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit() {
    setFormError(null);

    if (!email.trim()) {
      setFormError('Enter your email address.');
      return;
    }
    if (password.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setSubmitting(false);

    if (error) {
      setFormError(error.message);
    }
  }

  return (
    <Screen>
      <View className="flex-1 justify-center gap-6">
        <View className="gap-1">
          <Text className="text-2xl font-bold text-text dark:text-text-dark">Welcome back</Text>
          <Text className="text-base text-text-muted dark:text-text-muted-dark">
            Log in to continue.
          </Text>
        </View>

        <View className="gap-4">
          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
          />
          <TextField label="Password" value={password} onChangeText={setPassword} secureTextEntry />
          {formError ? (
            <Text className="text-sm text-danger dark:text-danger-dark">{formError}</Text>
          ) : null}
          <Button label="Log in" onPress={handleSubmit} loading={submitting} />
        </View>

        <Link
          href="/(auth)/sign-up"
          className="text-center text-sm text-primary dark:text-primary-dark"
        >
          Don&apos;t have an account? Sign up
        </Link>
      </View>
    </Screen>
  );
}
