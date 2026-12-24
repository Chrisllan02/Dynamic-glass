import { useEffect, useState } from 'react';
import { storage, STORAGE_KEYS } from '../../services/storageService';

export const useGeminiKey = () => {
  const [hasKey, setHasKey] = useState(false);

  useEffect(() => {
    let alive = true;
    const check = async () => {
      const key = await storage.get<string>(STORAGE_KEYS.USER_API_KEY);
      if (alive) setHasKey(!!key);
    };
    check();
    window.addEventListener('lumina-apikey-changed', check);
    return () => {
      alive = false;
      window.removeEventListener('lumina-apikey-changed', check);
    };
  }, []);

  return hasKey;
};
