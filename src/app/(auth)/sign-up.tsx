import { Link } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { HeroBackground } from '@/components/ui/hero-image';
import { TextField } from '@/components/ui/text-field';
import { useHeroImageSource } from '@/hooks/use-app-images';
import { supabase } from '@/lib/supabase';

export default function SignUp() {
  const heroSource = useHeroImageSource('auth');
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
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    setSubmitting(false);

    if (error) {
      setFormError(error.message);
    }
  }

  return (
    <HeroBackground source={heroSource}>
      <View className="flex-1 justify-end gap-6 pb-6">
        <View className="gap-1">
          <Text className="text-3xl font-extrabold text-white">Create your account</Text>
          <Text className="text-base text-white/70">Get started with your fitness plan.</Text>
        </View>

        <Card variant="glass" className="gap-4">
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
          <Button label="Sign up" onPress={handleSubmit} loading={submitting} />
        </Card>

        <Link href="/(auth)/sign-in" className="text-center text-sm text-white/80">
          Already have an account? Log in
        </Link>
      </View>
    </HeroBackground>
  );
}
