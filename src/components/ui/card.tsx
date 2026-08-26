import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { GlassSurface } from '@/components/ui/glass-surface';

type CardProps = {
  children: ReactNode;
  onPress?: () => void;
  className?: string;
  variant?: 'glass' | 'solid';
};

export function Card({ children, onPress, className = '', variant = 'glass' }: CardProps) {
  const Wrapper = onPress ? Pressable : View;

  if (variant === 'solid') {
    return (
      <Wrapper
        onPress={onPress}
        className={
          'rounded-3xl border border-border bg-surface p-4 dark:border-border-dark dark:bg-surface-dark ' +
          className
        }
      >
        {children}
      </Wrapper>
    );
  }

  return (
    <Wrapper
      onPress={onPress}
      className={
        'overflow-hidden rounded-3xl border border-glass-border dark:border-glass-border-dark ' +
        className
      }
    >
      <GlassSurface intensity={40} backgroundColor="rgba(255,255,255,0.06)" className="p-4">
        {children}
      </GlassSurface>
    </Wrapper>
  );
}
