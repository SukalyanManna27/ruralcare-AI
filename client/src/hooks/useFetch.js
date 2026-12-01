import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../utils/format';

// Runs an API call when the component appears (and whenever `deps` change).
//   const { data, loading, error, reload } = useFetch(() => patientService.get(id), [id]);
export default function useFetch(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(async () => {
    setState((previous) => ({ ...previous, loading: true, error: '' }));
    try {
      const data = await fetcher();
      setState({ data, loading: false, error: '' });
    } catch (error) {
      setState({ data: null, loading: false, error: getErrorMessage(error) });
    }
  }, deps);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}
