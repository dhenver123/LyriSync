import { PlaceholderScreen } from '@/components/PlaceholderScreen';

export default function RegisterScreen() {
  return (
    <PlaceholderScreen
      title="Create your account"
      description="The registration form will be connected to the LyriSync API."
      links={[
        { label: 'I already have an account', href: '/(auth)/login' },
        { label: 'Continue to LyriSync', href: '/(tabs)' },
      ]}
    />
  );
}
