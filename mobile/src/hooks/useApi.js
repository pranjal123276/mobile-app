import { useCallback, useState } from 'react';
import { getApiErrorMessage } from '../utils/formatters';

export const useRefresh = (asyncFn) => {
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await asyncFn();
    } finally {
      setRefreshing(false);
    }
  }, [asyncFn]);

  return { refreshing, onRefresh };
};

export const useAsyncAction = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const run = useCallback(async (fn, fallbackError) => {
    setLoading(true);
    setError('');
    try {
      const result = await fn();
      return { ok: true, data: result };
    } catch (err) {
      const message = getApiErrorMessage(err, fallbackError);
      setError(message);
      return { ok: false, message };
    } finally {
      setLoading(false);
    }
  }, []);

  return { loading, error, setError, run };
};
