import { useState } from 'react';
import patientService from '../services/patientService';
import useDebounce from '../hooks/useDebounce';
import useFetch from '../hooks/useFetch';
import PatientCard from './PatientCard';
import { EmptyState, ErrorBox, Loading, inputClass } from './ui';

// Search box + list of patients. `basePath` decides where a click goes,
// e.g. '/healthworker/patients' -> '/healthworker/patients/<id>'.
export default function PatientList({ basePath, emptyText = 'No patients found.' }) {
  const [query, setQuery] = useState('');
  const search = useDebounce(query);
  const { data, loading, error, reload } = useFetch(() => patientService.search(search), [search]);

  return (
    <div className="space-y-4">
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search by name, phone or patient code"
        aria-label="Search patients"
        className={inputClass}
      />
      <ErrorBox message={error} onRetry={reload} />
      {loading && <Loading />}
      {data && data.patients.length === 0 && <EmptyState title={emptyText} />}
      <div className="grid gap-3 md:grid-cols-2">
        {data?.patients.map((patient) => (
          <PatientCard key={patient._id} patient={patient} to={`${basePath}/${patient._id}`} />
        ))}
      </div>
    </div>
  );
}
