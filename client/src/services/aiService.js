import api from './api';

// The browser only ever talks to OUR backend. The AI provider key never reaches the browser.
const aiService = {
  assessment: (consultationId) => api.post('/ai/assessment', { consultationId }).then((res) => res.data), // { assessment, disclaimer }
  patientSummary: (consultationId) => api.post('/ai/patient-summary', { consultationId }).then((res) => res.data), // { summary: { text, generatedAt }, disclaimer }
  // Turns spoken/typed text into suggested symptoms + duration. NOT saved until the health worker confirms.
  extract: (text, language) => api.post('/ai/extract', { text, language }).then((res) => res.data), // { extracted: { symptoms, duration, notes } }
};

export default aiService;
