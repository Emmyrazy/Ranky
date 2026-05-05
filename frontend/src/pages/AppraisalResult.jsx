import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { getDrugById } from '../services/api';
import { ArrowLeft, CheckCircle, AlertTriangle, XCircle, BrainCircuit } from 'lucide-react';

export const AppraisalResult = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [drug, setDrug] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getDrugById(id)
      .then(res => {
        setDrug(res.data);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return <div className="flex h-64 items-center justify-center">Loading ML results...</div>;
  }

  if (error || !drug) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-slate-900 mb-2">Result not found</h2>
        <Button onClick={() => navigate('/drug-list')} variant="secondary">Back to List</Button>
      </div>
    );
  }

  const getRiskIcon = () => {
    if (drug.risk === 'Low') return <CheckCircle className="w-12 h-12 text-green-500" />;
    if (drug.risk === 'Medium') return <AlertTriangle className="w-12 h-12 text-yellow-500" />;
    return <XCircle className="w-12 h-12 text-red-500" />;
  };

  const getBadgeVariant = (risk) => {
    if (risk === 'Low') return 'success';
    if (risk === 'Medium') return 'warning';
    return 'danger';
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center">
        <button onClick={() => navigate(-1)} className="mr-4 p-2 text-slate-400 hover:text-slate-600 transition-colors rounded-full hover:bg-slate-100">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Appraisal Result</h1>
          <p className="text-slate-500 mt-1">Detailed ML evaluation for {drug.name}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-1 flex flex-col items-center justify-center py-12 text-center">
          {getRiskIcon()}
          <h3 className="text-lg font-medium text-slate-900 mt-4 mb-2">Overall Risk Level</h3>
          <Badge variant={getBadgeVariant(drug.risk)} className="text-base px-4 py-1">
            {drug.risk} Risk
          </Badge>
          <div className="mt-8">
            <p className="text-sm text-slate-500 mb-1">ML Confidence Score</p>
            <p className="text-4xl font-bold text-slate-900">{drug.score}<span className="text-xl text-slate-400 font-medium">/100</span></p>
          </div>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Detailed Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm font-medium text-slate-700">Effectiveness</span>
                <span className="text-sm font-medium text-slate-900">{drug.effectiveness}%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5">
                <div className="bg-primary-500 h-2.5 rounded-full" style={{ width: `${drug.effectiveness}%` }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm font-medium text-slate-700">Safety</span>
                <span className="text-sm font-medium text-slate-900">{drug.safety}%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5">
                <div className="bg-green-500 h-2.5 rounded-full" style={{ width: `${drug.safety}%` }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm font-medium text-slate-700">Cost Efficiency</span>
                <span className="text-sm font-medium text-slate-900">{drug.cost}%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5">
                <div className="bg-indigo-500 h-2.5 rounded-full" style={{ width: `${drug.cost}%` }}></div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <h4 className="flex items-center text-sm font-semibold text-slate-900 mb-2">
                <BrainCircuit className="w-4 h-4 mr-2 text-primary-600" />
                AI Reasoning Summary
              </h4>
              <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-lg border border-slate-100">
                Based on historical datasets of similar pharmaceutical compounds, this product's safety profile 
                and effectiveness indicators suggest a {drug.risk.toLowerCase()} probability of severe adverse events. 
                The combined weighted score of {drug.score} indicates it is within acceptable parameters for Phase III consideration.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
