import { useRef, useState, type ComponentRef } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useShowOffTarget } from '@applauselab/show-off';

const tips = [
  'Check the forecast before you leave.',
  'Pack water and a snack.',
  'Download a map for offline use.',
  'Tell someone when you expect to return.',
  'Carry a light for the walk back.',
  'Stay on marked paths.',
  'Leave wildflowers where they grow.',
  'Take your litter home.',
];

export default function Details() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const save = useShowOffTarget('save-guide', { scroll });
  const [saved, setSaved] = useState(false);
  return (
    <ScrollView
      ref={scroll}
      testID="guide-scroll"
      contentContainerStyle={styles.page}
    >
      <Text accessibilityRole="header" style={styles.title}>
        Field guide {id}: Day hikes
      </Text>
      {tips.map((tip, index) => (
        <Text key={tip} style={styles.tip}>
          {index + 1}. {tip}
        </Text>
      ))}
      <Pressable
        ref={save}
        accessibilityRole="button"
        style={styles.button}
        onPress={() => setSaved(true)}
      >
        <Text style={styles.label}>
          {saved ? 'Saved to reading list' : 'Save for later'}
        </Text>
      </Pressable>
      <Text>Keep this checklist handy for your next walk.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    padding: 32,
    gap: 24,
    paddingBottom: 240,
  },
  title: { fontSize: 24, fontWeight: '600' },
  tip: {
    padding: 32,
    backgroundColor: 'white',
    borderRadius: 12,
    fontSize: 18,
  },
  button: {
    backgroundColor: '#1749b6',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  label: { color: 'white', fontWeight: '600' },
});
