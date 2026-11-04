import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Action, AppState, initialState, reducer, restoreState } from '../data/model';
import { loadState, saveState } from '../services/storage';

type ContextValue = { state: AppState; dispatch: (action: Action) => void; loaded: boolean; saveStatus: 'saving' | 'saved' | 'error'; error: string | null; retry: () => Promise<void>; flush: () => Promise<void> };
const Context = createContext<ContextValue | null>(null);
export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(initialState);
  const [loaded, setLoaded] = useState(false);
  const [storageReady, setStorageReady] = useState(false);
  const [saveStatus, setSaveStatus] = useState<ContextValue['saveStatus']>('saving');
  const [error, setError] = useState<string | null>(null);
  const queue = useRef(Promise.resolve());
  const revision = useRef(0);
  const latest = useRef(state);
  const currentState = state.version === initialState.version ? state : restoreState(state);
  latest.current = currentState;
  useEffect(() => { if (currentState !== state) setState(currentState); }, [currentState, state]);
  const hydrated = useRef(false);
  const retry = useCallback(async () => {
    try {
      if (hydrated.current) {
        setSaveStatus('saving');
        queue.current = queue.current.catch(() => {}).then(() => saveState(latest.current));
        await queue.current;
      } else {
        const saved = await loadState();
        setState(saved); hydrated.current = true; setStorageReady(true);
      }
      setError(null); setSaveStatus('saved');
    }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Local storage is unavailable.'); if (!hydrated.current) setStorageReady(false); setSaveStatus('error'); }
    finally { setLoaded(true); }
  }, []);
  useEffect(() => { void retry(); }, [retry]);
  useEffect(() => {
    if (!loaded || !storageReady) return;
    const current = ++revision.current;
    setSaveStatus('saving');
    queue.current = queue.current.catch(() => {}).then(() => saveState(currentState));
    queue.current.then(() => { if (current === revision.current) { setSaveStatus('saved'); setError(null); } }, () => { if (current === revision.current) { setSaveStatus('error'); setError('Your latest change could not be saved. Keep this app open and try again.'); } });
  }, [currentState, loaded, storageReady]);
  const dispatch = useCallback((action: Action) => setState(previous => reducer(previous.version === initialState.version ? previous : restoreState(previous), action)), []);
  const flush = useCallback(async () => { await queue.current; }, []);
  return <Context.Provider value={{ state: currentState, dispatch, loaded, saveStatus, error, retry, flush }}>{children}</Context.Provider>;
}
export function useLearning() { const value = useContext(Context); if (!value) throw new Error('AppProvider is required.'); return value; }
