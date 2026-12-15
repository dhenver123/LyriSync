import { PlaceholderScreen } from '@/components/PlaceholderScreen';

export default function HomeScreen() {
  return (
    <PlaceholderScreen
      title="LyriSync"
      description="Find lyrics, build playlists, and practice your favorite songs."
      links={[
        { label: 'Search for a song', href: '/(tabs)/search' },
        { label: 'Open your library', href: '/(tabs)/library' },
        { label: 'View listening history', href: '/history' },
      ]}
    />
  );
}
