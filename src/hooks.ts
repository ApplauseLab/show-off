import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from 'react';
import { CoreContext, ProgressContext } from './context';
import { load, subscribeProgress } from './storage/progress';
import type { Measurable, Scrollable } from './targets/targets';
import type { Phase } from './engine/engine';
import type { Step } from './types';

/**
 * A callback ref for a tour target. It takes `unknown` so it fits the ref
 * prop of any component under any React Native types, including
 * `Animated.View`; the view is checked when it mounts instead.
 */
export type ShowOffTargetRef = (node: unknown) => void;

/**
 * Marks a view as a tour target. Attach the returned ref to a host view
 * (View, Pressable, Text, Animated.View) or a component that forwards its
 * ref to one. Pass `scroll` when the view sits in a ScrollView or FlatList,
 * so the tour can scroll it into view.
 */
export function useShowOffTarget(
  id: string,
  options?: { scroll?: RefObject<Scrollable | null> }
): ShowOffTargetRef {
  const core = useContext(CoreContext);
  const node = useRef<Measurable | null>(null);
  const scroll = options?.scroll;
  // Outside a provider (e.g. in a screen's own test) the ref still works; it is just never shown.
  useEffect(
    () => core?.targets.add(id, { ref: node, scroll }),
    [core, id, scroll]
  );
  return useCallback(
    (value: unknown) => {
      if (value === null || measurable(value)) {
        node.current = value;
        return;
      }
      node.current = null;
      if (__DEV__) {
        console.warn(
          `[show-off] The target "${id}" is not a host view. Attach it to a View, or forward the ref to one.`
        );
      }
    },
    [id]
  );
}

function measurable(value: unknown): value is Measurable {
  return (
    typeof value === 'object' &&
    value !== null &&
    'measureInWindow' in value &&
    typeof value.measureInWindow === 'function'
  );
}

export type ShowOffControls = {
  /**
   * Starts a tour, resuming saved progress. With `once`, a tour already
   * completed or skipped at its current version does not start. With
   * `restart`, it starts from the first step, as a "Replay" button should.
   * Resolves whether it started.
   */
  start(
    id: string,
    options?: { once?: boolean; restart?: boolean }
  ): Promise<boolean>;
  next(): void;
  back(): void;
  skip(): void;
  /** Ends without marking the tour done, so the next start resumes. */
  stop(): void;
  /** Id of the running tour, or null. */
  tour: string | null;
  step: Step | null;
  index: number;
};

/** Starts and controls tours, and reports the current step. */
export function useShowOff(): ShowOffControls {
  const engine = useContext(CoreContext)?.engine;
  const phase = useSyncExternalStore(
    engine?.subscribe ?? subscribeNothing,
    engine?.getSnapshot ?? idle
  );
  return useMemo(() => {
    if (!engine) return INACTIVE;
    const active = phase.status === 'idle' ? null : phase;
    return {
      start: engine.start,
      next: engine.next,
      back: engine.back,
      skip: engine.skip,
      stop: engine.stop,
      tour: active?.tour.id ?? null,
      step: active?.tour.steps[active.index] ?? null,
      index: active?.index ?? -1,
    };
  }, [engine, phase]);
}

export type ShowOffStatus =
  'loading' | 'not-started' | 'in-progress' | 'completed' | 'skipped';

/** Saved status for one tour, including writes still in the queue. */
export function useShowOffStatus(id: string): ShowOffStatus {
  const config = useContext(ProgressContext);
  const storage = config?.storage;
  const tour = config?.tours.find((item) => item.id === id);
  const [result, setResult] = useState<{
    storage: typeof storage;
    id: string;
    version: number;
    count: number;
    status: ShowOffStatus;
  }>();
  useEffect(() => {
    if (!storage || !tour || !tour.steps.length) return;
    let request = 0;
    const read = async () => {
      const current = ++request;
      const saved = await load(storage, tour);
      if (current !== request) return;
      const status = saved ? statuses[saved.status] : 'not-started';
      setResult({
        storage,
        id,
        version: tour.version,
        count: tour.steps.length,
        status,
      });
    };
    const unsubscribe = subscribeProgress(storage, (changed) => {
      if (changed === id) read();
    });
    read();
    return () => {
      request++;
      unsubscribe();
    };
  }, [storage, tour, id]);
  if (!storage || !tour?.steps.length) return 'not-started';
  return result?.storage === storage &&
    result.id === id &&
    result.version === tour.version &&
    result.count === tour.steps.length
    ? result.status
    : 'loading';
}

const statuses = {
  active: 'in-progress',
  complete: 'completed',
  skip: 'skipped',
} as const;

const IDLE: Phase = { status: 'idle' };
const idle = () => IDLE;
const subscribeNothing = () => () => {};
const ignore = () => {};

/**
 * Outside a provider (a screen rendered on its own in a test, say) controls
 * do nothing, so a screen with a "Replay tour" button still renders.
 */
const INACTIVE: ShowOffControls = {
  start: async (id) => {
    if (__DEV__) {
      console.warn(
        `[show-off] start("${id}") was called outside ShowOffProvider and did nothing.`
      );
    }
    return false;
  },
  next: ignore,
  back: ignore,
  skip: ignore,
  stop: ignore,
  tour: null,
  step: null,
  index: -1,
};
