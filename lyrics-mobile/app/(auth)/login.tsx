import { PlaceholderScreen } from '@/components/PlaceholderScreen';

export default function LoginScreen() {
  return (
    <PlaceholderScreen
      title="Welcome back"
      description="The login form will connect to your LyriSync account."
      links={[
        { label: 'Create an account', href: '/(auth)/register' },
        { label: 'Continue to LyriSync', href: '/(tabs)' },
      ]}
    />
  );
}
