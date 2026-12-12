import { Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import {
  ShowOffProvider,
  useShowOff,
  useShowOffStatus,
  type ShowOffStorage,
} from './index';

const welcome = {
  id: 'welcome',
  version: 1,
  steps: [{ id: 'intro', title: 'Welcome' }],
};
const other = { ...welcome, id: 'other' };

function Row() {
  const { start, stop, skip, next, step } = useShowOff();
  return (
    <>
      <Text>{useShowOffStatus('welcome')}</Text>
      <Text>{step?.title ?? 'Idle'}</Text>
      <Text>Other: {useShowOffStatus('other')}</Text>
      <Text onPress={() => start('welcome')}>Start</Text>
      <Text onPress={() => start('welcome', { restart: true })}>Replay</Text>
      <Text onPress={stop}>Stop</Text>
      <Text onPress={skip}>Skip</Text>
      <Text onPress={next}>Finish</Text>
    </>
  );
}

function app(storage: ShowOffStorage, version = 1) {
  return (
    <ShowOffProvider storage={storage} tours={[{ ...welcome, version }, other]}>
      <Row />
    </ShowOffProvider>
  );
}

const press = (label: string) =>
  fireEvent.press(screen.getByText(label, { includeHiddenElements: true }));
const status = (label: string) =>
  screen.findByText(label, { includeHiddenElements: true });

describe('useShowOffStatus', () => {
  it('tracks saved visits, stop, replay, skip, completion, relaunch and versions', async () => {
    const records = new Map<string, string>();
    const storage: ShowOffStorage = {
      get: (key) => records.get(key),
      set: (key, value) => {
        records.set(key, value);
      },
    };
    render(app(storage));
    await status('not-started');
    press('Start');
    await status('in-progress');
    press('Stop');
    await status('Idle');
    await status('in-progress');
    press('Start');
    await status('in-progress');
    await status('Welcome');
    press('Skip');
    await status('skipped');
    press('Replay');
    await status('in-progress');
    press('Finish');
    await status('completed');
    await status('Other: not-started');
    screen.unmount();
    render(app(storage));
    await status('completed');
    screen.rerender(app(storage, 2));
    await status('not-started');
  });

  it('ignores a late initial read after a new visit and a queued completion', async () => {
    let resolve!: (value: string | null) => void;
    const first = new Promise<string | null>((done) => {
      resolve = done;
    });
    const get = jest.fn().mockReturnValueOnce(first).mockReturnValue(null);
    render(app({ get, set: () => new Promise<void>(() => {}) }));
    await status('Other: not-started');
    await status('loading');
    press('Start');
    await status('in-progress');
    press('Finish');
    await status('completed');
    await act(async () => resolve(null));
    await status('completed');
  });

  it('treats missing storage, failed reads and invalid records as unstarted', async () => {
    render(
      <ShowOffProvider tours={[welcome]}>
        <Row />
      </ShowOffProvider>
    );
    await status('not-started');
    screen.rerender(
      app({ get: () => Promise.reject(new Error('offline')), set: () => {} })
    );
    await status('not-started');
    screen.rerender(app({ get: () => 'bad json', set: () => {} }));
    await status('not-started');
  });
});
