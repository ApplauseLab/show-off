import { useEffect, useRef, useState } from 'react';
import { Button, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useShowOff, useShowOffTarget } from '@applauselab/show-off';

const places = [
  { name: 'Birch Café', open: true },
  { name: 'Harbour Café', open: false },
];

export default function Search() {
  const { start, tour, step, next } = useShowOff();
  const search = useShowOffTarget('search');
  const filters = useShowOffTarget('filters');
  const [result, setResult] = useState<'idle' | 'failed' | 'success'>('idle');
  const [openOnly, setOpenOnly] = useState(false);
  const [requested, setRequested] = useState(false);
  const starting = useRef(false);
  const [pending, setPending] = useState(false);

  // Consume each request after Filters mounts. Never queue behind another tour.
  useEffect(() => {
    if (!requested) return;
    setRequested(false);
    if (result !== 'success' || tour !== null || starting.current) return;
    starting.current = true;
    setPending(true);
    start('filters-hint', { once: true }).finally(() => {
      starting.current = false;
      setPending(false);
    });
  }, [requested, result, tour, start]);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.page}
    >
      <View ref={search} collapsable={false}>
        <Button
          title="Search cafés"
          disabled={pending}
          onPress={() => {
            setResult('success');
            setOpenOnly(false);
            setRequested(tour === null);
            if (tour === 'search-tour' && step?.id === 'search') next();
          }}
        />
      </View>
      <Button
        title="Simulate failed search"
        disabled={pending}
        onPress={() => setResult('failed')}
      />
      <Button
        title="Run search tour"
        disabled={pending}
        onPress={() => start('search-tour', { restart: true })}
      />
      {result === 'failed' && <Text>Search failed. Try again.</Text>}
      {result === 'success' && (
        <>
          <View ref={filters} collapsable={false}>
            <Button
              title={openOnly ? 'Filters: Open now' : 'Filters'}
              onPress={() => {
                setOpenOnly((value) => !value);
                // Native scroll containers can consume the touch-end event.
                if (tour === 'filters-hint') next();
              }}
            />
          </View>
          {places
            .filter((place) => !openOnly || place.open)
            .map((place) => (
              <Text key={place.name}>
                {place.name} · {place.open ? 'Open' : 'Closed'}
              </Text>
            ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({ page: { padding: 20, gap: 16 } });
