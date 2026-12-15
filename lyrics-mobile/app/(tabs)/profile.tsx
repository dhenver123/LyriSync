import { PlaceholderScreen } from '@/components/PlaceholderScreen';

export default function ProfileScreen() {
  return (
    <PlaceholderScreen
      title="Profile"
      description="Sign in to sync your favorites, playlists, and practice history."
      links={[
        { label: 'Log in', href: '/(auth)/login' },
        { label: 'Create an account', href: '/(auth)/register' },
        { label: 'View history', href: '/history' },
      ]}
    />
  );
}
