import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { Badge } from '../components/ui/Badge';
import { getDrugs } from '../services/api';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Activity, AlertTriangle, Pill } from 'lucide-react';

const COLORS = ['#22c55e', '#eab308', '#ef4444']; // Green, Yellow, Red

export const Dashboard = () => {
  const [drugs, setDrugs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDrugs().then(res => {
      setDrugs(res.data);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return <div className="flex h-64 items-center justify-center">Loading dashboard...</div>;
  }

  const avgScore = Math.round(drugs.reduce((acc, d) => acc + d.score, 0) / (drugs.length || 1));
  const highRiskCount = drugs.filter(d => d.risk === 'High').length;

  const getBadgeVariant = (risk) => {
    if (risk === 'Low') return 'success';
    if (risk === 'Medium') return 'warning';
    return 'danger';
  };

  // Pie chart data
  const riskCounts = { Low: 0, Medium: 0, High: 0 };
  drugs.forEach(d => { riskCounts[d.risk]++; });
  const pieData = Object.keys(riskCounts).map(key => ({ name: key, value: riskCounts[key] }));

  // Line chart data (sorted by date)
  const lineData = [...drugs].sort((a, b) => new Date(a.dateAdded) - new Date(b.dateAdded));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Dashboard Overview</h1>
      
      {/* Stats row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="flex items-center p-6">
            <div className="bg-primary-100 p-3 rounded-full mr-4">
              <Pill className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Total Appraisals</p>
              <h3 className="text-2xl font-bold text-slate-900">{drugs.length}</h3>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="flex items-center p-6">
            <div className="bg-green-100 p-3 rounded-full mr-4">
              <Activity className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Avg ML Score</p>
              <h3 className="text-2xl font-bold text-slate-900">{avgScore}</h3>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center p-6">
            <div className="bg-red-100 p-3 rounded-full mr-4">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">High Risk Drugs</p>
              <h3 className="text-2xl font-bold text-slate-900">{highRiskCount}</h3>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Score Trends</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{fontSize: 12}} />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="score" stroke="#3b82f6" strokeWidth={2} activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Risk Distribution</CardTitle>
          </CardHeader>
          <CardContent className="h-80 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Appraisals</CardTitle>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Drug Name</TableHead>
              <TableHead>ML Score</TableHead>
              <TableHead>Risk Level</TableHead>
              <TableHead>Date Added</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {drugs.slice(0, 5).map((drug) => (
              <TableRow key={drug.id}>
                <TableCell className="font-medium text-slate-900">{drug.name}</TableCell>
                <TableCell>{drug.score}</TableCell>
                <TableCell>
                  <Badge variant={getBadgeVariant(drug.risk)}>{drug.risk}</Badge>
                </TableCell>
                <TableCell className="text-slate-500">{drug.dateAdded}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
};
