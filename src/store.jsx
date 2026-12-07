import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { firebaseConfig, SPACE_CODE } from './config';
import { defaultState } from './data/seed';

const LS_KEY = 'cuisine-douce-v1';

// Le cloud est actif dès que les clés Firebase sont renseignées dans src/config.js
export const cloudEnabled = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && SPACE_CODE);

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

function loadLocal() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return { ...defaultState(), ...JSON.parse(raw) };
  } catch {
    /* données corrompues : on repart de zéro */
  }
  return defaultState();
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(loadLocal);
  // 'local' | 'connexion' | 'sync' | 'erreur'
  const [status, setStatus] = useState(cloudEnabled ? 'connexion' : 'local');

  const stateRef = useRef(state);
  stateRef.current = state;
  const cloud = useRef(null);
  const fromRemote = useRef(false);
  const timer = useRef(null);

  // Modifier l'état : update((draft) => { draft.xxx = ... })
  const update = useCallback((fn) => {
    setState((prev) => {
      const draft = structuredClone(prev);
      fn(draft);
      return draft;
    });
  }, []);

  // Sauvegarde locale (toujours) + cloud (si activé)
  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(state));
    } catch {
      /* stockage plein ou bloqué */
    }
    if (fromRemote.current) {
      fromRemote.current = false; // changement venu du cloud : inutile de le renvoyer
      return;
    }
    if (!cloudEnabled || !cloud.current) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      cloud.current
        .save(state)
        .then(() => setStatus('sync'))
        .catch(() => setStatus('erreur'));
    }, 600);
  }, [state]);

  // Connexion Firestore + écoute temps réel
  useEffect(() => {
    if (!cloudEnabled) return undefined;
    let unsub = null;
    let cancelled = false;

    (async () => {
      try {
        const { initializeApp } = await import('firebase/app');
        const { getFirestore, doc, onSnapshot, setDoc } = await import('firebase/firestore');
        if (cancelled) return;
        const app = initializeApp(firebaseConfig);
        const db = getFirestore(app);
        const ref = doc(db, 'spaces', SPACE_CODE);
        const write = (s) => setDoc(ref, { data: JSON.stringify(s), updatedAt: Date.now() });
        let first = true;

        unsub = onSnapshot(
          ref,
          (snap) => {
            if (snap.metadata.hasPendingWrites) return; // écho de notre propre écriture
            if (snap.exists()) {
              try {
                const remote = JSON.parse(snap.data().data);
                fromRemote.current = true;
                setState({ ...defaultState(), ...remote });
              } catch {
                /* document illisible : on garde l'état local */
              }
            } else if (first) {
              write(stateRef.current).catch(() => setStatus('erreur')); // 1er lancement : on crée le document
            }
            first = false;
            setStatus('sync');
          },
          () => setStatus('erreur')
        );
        cloud.current = { save: write };
      } catch {
        setStatus('erreur');
      }
    })();

    return () => {
      cancelled = true;
      if (unsub) unsub();
    };
  }, []);

  return <Ctx.Provider value={{ state, update, status }}>{children}</Ctx.Provider>;
}
