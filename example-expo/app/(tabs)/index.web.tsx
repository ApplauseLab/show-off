import { Button, StyleSheet, Text, View } from 'react-native';
import { useShowOff, useShowOffTarget } from '@applauselab/show-off';

export default function Home() {
  const { start } = useShowOff();
  const list = useShowOffTarget('reading-list');
  return (
    <View style={styles.page}>
      <View ref={list} style={styles.card}>
        <Text accessibilityRole="header" style={styles.title}>
          Reading list
        </Text>
        <Text>Save field guides here to read later.</Text>
      </View>
      <Button
        title="Start web tour"
        onPress={() => start('reading-list', { restart: true })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    padding: 32,
    gap: 24,
  },
  card: { padding: 24, gap: 8, backgroundColor: 'white', borderRadius: 12 },
  title: { fontWeight: '600', fontSize: 24 },
});
