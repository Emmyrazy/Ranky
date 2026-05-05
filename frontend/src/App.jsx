import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { DataInput } from './pages/DataInput';
import { AppraisalResult } from './pages/AppraisalResult';
import { DrugList } from './pages/DrugList';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/data-input" element={<DataInput />} />
          <Route path="/drug-list" element={<DrugList />} />
          <Route path="/appraisal/:id" element={<AppraisalResult />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
