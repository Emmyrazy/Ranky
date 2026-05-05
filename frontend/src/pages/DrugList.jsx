import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '../components/ui/Card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { getDrugs } from '../services/api';
import { Search } from 'lucide-react';

export const DrugList = () => {
  const navigate = useNavigate();
  const [drugs, setDrugs] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDrugs().then(res => {
      setDrugs(res.data);
      setLoading(false);
    });
  }, []);

  const filteredDrugs = drugs.filter(drug => 
    drug.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getBadgeVariant = (risk) => {
    if (risk === 'Low') return 'success';
    if (risk === 'Medium') return 'warning';
    return 'danger';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Drug Database</h1>
          <p className="text-slate-500 mt-1">View and search all appraised pharmaceutical products.</p>
        </div>
        
        <div className="relative w-full sm:w-72">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-slate-400" />
          </div>
          <Input 
            className="pl-10" 
            placeholder="Search by drug name..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex h-48 items-center justify-center text-slate-500">Loading database...</div>
          ) : filteredDrugs.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-slate-500">No drugs found matching your search.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Drug Name</TableHead>
                  <TableHead>Overall Score</TableHead>
                  <TableHead>Effectiveness</TableHead>
                  <TableHead>Safety</TableHead>
                  <TableHead>Risk Level</TableHead>
                  <TableHead>Date Added</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDrugs.map((drug) => (
                  <TableRow 
                    key={drug.id} 
                    className="cursor-pointer hover:bg-slate-50"
                    onClick={() => navigate(`/appraisal/${drug.id}`)}
                  >
                    <TableCell className="font-medium text-slate-900">{drug.name}</TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <span className="font-semibold mr-2">{drug.score}</span>
                        <div className="w-16 bg-slate-100 rounded-full h-1.5 hidden sm:block">
                          <div className="bg-primary-500 h-1.5 rounded-full" style={{ width: `${drug.score}%` }}></div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{drug.effectiveness}%</TableCell>
                    <TableCell>{drug.safety}%</TableCell>
                    <TableCell>
                      <Badge variant={getBadgeVariant(drug.risk)}>{drug.risk}</Badge>
                    </TableCell>
                    <TableCell className="text-slate-500">{drug.dateAdded}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
