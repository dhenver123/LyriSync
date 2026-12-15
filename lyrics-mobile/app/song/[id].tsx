import { useLocalSearchParams } from 'expo-router';

import { PlaceholderScreen } from '@/components/PlaceholderScreen';

export default function SongScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();

  return (
    <PlaceholderScreen
      title="Song"
      description={`Lyrics and song details for LRCLIB song ${id ?? ''} will appear here.`}
      links={[{ label: 'Back to Home', href: '/(tabs)' }]}
    />
  );
}
