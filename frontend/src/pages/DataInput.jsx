import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input, Textarea } from '../components/ui/Input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { addDrugManual, uploadDrugCsv } from '../services/api';
import { Loader2, UploadCloud, FileText } from 'lucide-react';
import Papa from 'papaparse';

export const DataInput = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('manual'); // 'manual' or 'csv'
  
  // Manual Form State
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    composition: '',
    clinicalScore: '',
    sideEffectScore: '',
    effectivenessScore: ''
  });

  // CSV State
  const [file, setFile] = useState(null);
  const [csvPreview, setCsvPreview] = useState([]);
  const [csvLoading, setCsvLoading] = useState(false);

  const handleFormChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        name: formData.name,
        composition: formData.composition,
        clinicalScore: Number(formData.clinicalScore),
        sideEffectScore: Number(formData.sideEffectScore),
        effectivenessScore: Number(formData.effectivenessScore),
      };
      await addDrugManual(payload);
      navigate(`/drug-list`);
    } catch (error) {
      console.error(error);
      alert('Error submitting data');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (!selectedFile.name.endsWith('.csv')) {
        alert('Please upload a valid CSV file.');
        return;
      }
      setFile(selectedFile);
      
      // Generate preview
      Papa.parse(selectedFile, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          setCsvPreview(results.data.slice(0, 5)); // show max 5
        }
      });
    }
  };

  const handleCsvSubmit = async () => {
    if (!file) return;
    setCsvLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      await uploadDrugCsv(formData);
      alert('Upload successful');
      navigate('/drug-list');
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || 'Error uploading CSV');
    } finally {
      setCsvLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Data Input Module</h1>
        <p className="text-slate-500 mt-1">Add new pharmaceutical data to the system manually or via bulk CSV upload.</p>
      </div>

      <div className="flex space-x-1 bg-slate-200/50 p-1 rounded-lg w-fit">
        <button
          className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${activeTab === 'manual' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'}`}
          onClick={() => setActiveTab('manual')}
        >
          Manual Entry
        </button>
        <button
          className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${activeTab === 'csv' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'}`}
          onClick={() => setActiveTab('csv')}
        >
          CSV Bulk Upload
        </button>
      </div>

      <Card>
        <CardContent className="pt-6">
          {activeTab === 'manual' ? (
            <form onSubmit={handleManualSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Input
                  label="Drug Name"
                  name="name"
                  required
                  placeholder="e.g. Paracetamol"
                  value={formData.name}
                  onChange={handleFormChange}
                />
                <Input
                  label="Chemical Composition"
                  name="composition"
                  required
                  placeholder="e.g. C8H9NO2"
                  value={formData.composition}
                  onChange={handleFormChange}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Input
                  label="Clinical Trial Score (0-100)"
                  name="clinicalScore"
                  type="number"
                  min="0"
                  max="100"
                  required
                  value={formData.clinicalScore}
                  onChange={handleFormChange}
                />
                <Input
                  label="Side Effects Score (0-100)"
                  name="sideEffectScore"
                  type="number"
                  min="0"
                  max="100"
                  required
                  value={formData.sideEffectScore}
                  onChange={handleFormChange}
                />
                <Input
                  label="Effectiveness Score (0-100)"
                  name="effectivenessScore"
                  type="number"
                  min="0"
                  max="100"
                  required
                  value={formData.effectivenessScore}
                  onChange={handleFormChange}
                />
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-100">
                <Button type="submit" disabled={loading} className="w-full sm:w-auto min-w-[150px]">
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Submit Data'
                  )}
                </Button>
              </div>
            </form>
          ) : (
            <div className="space-y-6">
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-12 text-center hover:bg-slate-50 transition-colors">
                <input
                  type="file"
                  id="csv-upload"
                  className="hidden"
                  accept=".csv"
                  onChange={handleFileChange}
                />
                <label htmlFor="csv-upload" className="cursor-pointer flex flex-col items-center">
                  <div className="bg-primary-100 p-4 rounded-full mb-4">
                    <UploadCloud className="w-8 h-8 text-primary-600" />
                  </div>
                  <h3 className="text-lg font-medium text-slate-900 mb-1">Upload CSV File</h3>
                  <p className="text-sm text-slate-500 mb-4">Click to browse or drag and drop</p>
                  {file && (
                    <div className="flex items-center text-sm font-medium text-primary-600 bg-primary-50 px-3 py-1.5 rounded-full">
                      <FileText className="w-4 h-4 mr-2" />
                      {file.name}
                    </div>
                  )}
                </label>
              </div>

              {csvPreview.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900">Data Preview (First 5 rows)</h3>
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          {Object.keys(csvPreview[0]).map(header => (
                            <TableHead key={header}>{header}</TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {csvPreview.map((row, i) => (
                          <TableRow key={i}>
                            {Object.values(row).map((val, j) => (
                              <TableCell key={j} className="truncate max-w-[150px]">{val}</TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-4 border-t border-slate-100">
                <Button 
                  onClick={handleCsvSubmit} 
                  disabled={!file || csvLoading} 
                  className="w-full sm:w-auto min-w-[150px]"
                >
                  {csvLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    'Upload & Process'
                  )}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
