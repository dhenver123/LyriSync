import { PlaceholderScreen } from '@/components/PlaceholderScreen';

export default function NotFoundScreen() {
  return (
    <PlaceholderScreen
      title="Page not found"
      description="This LyriSync screen does not exist."
      links={[{ label: 'Go to Home', href: '/(tabs)' }]}
    />
  );
}
