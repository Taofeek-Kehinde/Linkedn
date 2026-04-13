import React, { useState, useEffect } from 'react';

interface TableData {
  name: string;
  data: any[];
}

export const AdminPanel: React.FC = () => {
  const [tables, setTables] = useState<TableData[]>([]);
  const [selectedTable, setSelectedTable] = useState<string>('users');

  useEffect(() => {
    fetchTables();
  }, []);

  const fetchTables = async () => {
    try {
      // Fetch data from your backend (you'll need to add these endpoints)
      const response = await fetch('http://localhost:5000/api/admin/data');
      const data = await response.json();
      setTables(data);
    } catch (error) {
      console.error('Failed to fetch tables:', error);
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Database Admin Panel</h1>
      
      <div className="flex gap-4 mb-6">
        {['users', 'shows', 'attendees', 'messages'].map(table => (
          <button
            key={table}
            onClick={() => setSelectedTable(table)}
            className={`px-4 py-2 rounded ${
              selectedTable === table 
                ? 'bg-purple-600 text-white' 
                : 'bg-gray-200'
            }`}
          >
            {table}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full bg-white border">
          <thead>
            <tr className="bg-gray-100">
              {tables.find(t => t.name === selectedTable)?.data[0] && 
                Object.keys(tables.find(t => t.name === selectedTable)!.data[0]).map(key => (
                  <th key={key} className="px-4 py-2 border text-left">{key}</th>
                ))
              }
            </tr>
          </thead>
          <tbody>
            {tables.find(t => t.name === selectedTable)?.data.map((row, idx) => (
              <tr key={idx} className="border-b">
                {Object.values(row).map((value: any, i) => (
                  <td key={i} className="px-4 py-2">
                    {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};