import { useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, DEFAULT_TIMER } from '../lib/contract';
import { subscribeIsland, type IslandSnapshot } from '../lib/store';

const INITIAL: IslandSnapshot = { ready: false, settings: DEFAULT_SETTINGS, timer: DEFAULT_TIMER, agenda: {}, media: null };

export function useIsland(): IslandSnapshot {
  const [snapshot, setSnapshot] = useState<IslandSnapshot>(INITIAL);
  useEffect(() => subscribeIsland(setSnapshot), []);
  return snapshot;
}
