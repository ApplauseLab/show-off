import { useContext } from 'react';
import { Button, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useShowOff, useShowOffStatus } from '@applauselab/show-off';
import { RoleContext } from '../tour';

const labels = {
  'loading': 'Loading…',
  'not-started': 'Not started',
  'in-progress': 'In progress',
  'completed': 'Completed',
  'skipped': 'Skipped',
};

function Task({ id, title }: { id: string; title: string }) {
  const status = useShowOffStatus(id);
  const { start, tour } = useShowOff();
  const role = useContext(RoleContext);
  const replay = status === 'completed' || status === 'skipped';
  const action = replay
    ? 'Replay'
    : status === 'in-progress'
      ? 'Resume'
      : 'Start';
  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        <Text>{labels[status]}</Text>
      </View>
      {status !== 'loading' && (
        <Button
          title={action}
          accessibilityLabel={`${action} ${title}`}
          disabled={tour !== null}
          onPress={() => {
            if (id === 'roles' && role) role.current = 'admin';
            start(id, { restart: replay });
          }}
        />
      )}
    </View>
  );
}

export default function Checklist() {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.list}
    >
      <Task id="welcome" title="Explore the app" />
      <Task id="roles" title="Invite a teammate" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  list: { padding: 20, gap: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
  },
  copy: { flex: 1, gap: 4 },
  title: { fontSize: 17, fontWeight: '600' },
});
