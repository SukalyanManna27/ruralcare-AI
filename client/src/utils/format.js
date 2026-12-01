// Dates from the API are either 'YYYY-MM-DD' strings or full ISO timestamps.
export function formatDate(value) {
  if (!value) return '-';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// 'LOCAL_TREATMENT' -> 'Local treatment'
export function humanize(value) {
  if (!value) return '';
  const text = String(value).toLowerCase().replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Today as YYYY-MM-DD in the browser's local time (used for date input limits).
export function todayInputValue() {
  return new Date().toLocaleDateString('en-CA');
}

// Pulls a friendly message out of an Axios error.
export function getErrorMessage(error) {
  if (error.response?.data?.message) {
    const details = error.response.data.details;
    if (Array.isArray(details) && details.length) {
      return `${error.response.data.message}: ${details.map((d) => d.message).join(', ')}`;
    }
    return error.response.data.message;
  }
  if (error.code === 'ERR_NETWORK' || !error.response) {
    return 'Cannot reach the server. Check that the backend is running.';
  }
  return 'Something went wrong. Please try again.';
}

// "a, b , c" -> ['a','b','c']
export function splitList(text) {
  return String(text || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function patientSummaryLine(patient) {
  if (!patient) return '';
  const parts = [patient.age != null ? `${patient.age} yrs` : null, humanize(patient.gender)];
  return parts.filter(Boolean).join(' · ');
}
