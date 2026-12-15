import { useLocalSearchParams } from 'expo-router';

import { PlaceholderScreen } from '@/components/PlaceholderScreen';

export default function PlaylistScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();

  return (
    <PlaceholderScreen
      title="Playlist"
      description={`Songs in playlist ${id ?? ''} will appear here.`}
      links={[{ label: 'Back to your library', href: '/(tabs)/library' }]}
    />
  );
}
