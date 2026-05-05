import axios from 'axios';

// Helper to map backend data to frontend schema
const mapDrug = (d) => {
  const effectiveness = Number(d.effectivenessScore);
  const sideEffects = Number(d.sideEffectScore); // This is a "score" of side effects (higher is worse)
  const safety = 100 - sideEffects;             // Safety is the inverse of side effects
  const clinical = Number(d.clinicalScore);
  
  // Calculate ML Appraisal Score (mocked logic) - Adjusted for higher approval rate
  const score = Math.round((effectiveness * 0.4) + (safety * 0.4) + (clinical * 0.2));
  let risk = 'Low';
  if (score < 40 || safety < 30) risk = 'High';
  else if (score < 60) risk = 'Medium';

  return {
    id: d.id,
    name: d.name,
    composition: d.composition,
    score,
    risk,
    effectiveness,
    safety,
    cost: clinical, // Mapping clinical to cost for simplicity in the current UI
    dateAdded: d.createdAt.split('T')[0],
  };
};

// Mock instance (deprecated but kept for fallback if needed)
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Mock Data
let mockDrugs = [
  {
    id: '1',
    name: 'Paracetamol',
    score: 87,
    risk: 'Low',
    effectiveness: 90,
    safety: 85,
    cost: 80,
    dateAdded: '2023-10-01',
  },
  {
    id: '2',
    name: 'Ibuprofen',
    score: 72,
    risk: 'Medium',
    effectiveness: 80,
    safety: 70,
    cost: 85,
    dateAdded: '2023-10-15',
  },
  {
    id: '3',
    name: 'Experimental Comp-X',
    score: 45,
    risk: 'High',
    effectiveness: 65,
    safety: 40,
    cost: 30,
    dateAdded: '2023-11-02',
  },
];

// Mock API Methods
export const getDrugs = async () => {
  const res = await axios.get(`${API_BASE_URL}/data`);
  return { data: res.data.data.map(mapDrug) };
};

export const getDrugById = async (id) => {
  const res = await axios.get(`${API_BASE_URL}/data/${id}`);
  return { data: mapDrug(res.data.data) };
};

// New Real Endpoints for Data Module
export const addDrugManual = async (drugData) => {
  return axios.post(`${API_BASE_URL}/data/manual`, drugData);
};

export const uploadDrugCsv = async (formData) => {
  return axios.post(`${API_BASE_URL}/data/upload`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
};

export default api;
