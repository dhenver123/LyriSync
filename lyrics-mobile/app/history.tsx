import { PlaceholderScreen } from '@/components/PlaceholderScreen';

export default function HistoryScreen() {
  return (
    <PlaceholderScreen
      title="Practice history"
      description="Your recently viewed and practiced songs will appear here."
      links={[{ label: 'Back to Home', href: '/(tabs)' }]}
    />
  );
}
