import { useLocalSearchParams } from 'expo-router';

import { PlaceholderScreen } from '@/components/PlaceholderScreen';

export default function KaraokeScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();

  return (
    <PlaceholderScreen
      title="Karaoke practice"
      description={`Timed lyric practice for song ${id ?? ''} will appear here.`}
      links={[{ label: 'Back to Home', href: '/(tabs)' }]}
    />
  );
}
