
import React, { useState } from 'react';
import { ProcessedProduct, FilterState } from '../types';
import { StatusBadge } from './StatusBadge';
import { formatDate } from '../utils/dateUtils';
import { Search, ChevronDown, ChevronUp, Filter } from 'lucide-react';

interface Props {
  data: ProcessedProduct[];
  onSelectProduct: (p: ProcessedProduct) => void;
}

type SortField = 'ean' | 'owner' | 'description' | 'status' | 'current_stock' | 'previous_stock' | 'last_delta' | 'days_since_last_outbound' | 'last_outbound_date';

export const InventoryTable: React.FC<Props> = ({ data, onSelectProduct }) => {
  const [filter, setFilter] = useState<FilterState>({ search: '', status: 'All' });
  const [sortField, setSortField] = useState<SortField>('days_since_last_outbound');
  const [sortAsc, setSortAsc] = useState(false);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const filteredData = data.filter((item) => {
    const matchesSearch = 
      item.ean.toLowerCase().includes(filter.search.toLowerCase()) ||
      (item.description && item.description.toLowerCase().includes(filter.search.toLowerCase()));
    const matchesStatus = filter.status === 'All' || item.status === filter.status;
    return matchesSearch && matchesStatus;
  }).sort((a, b) => {
    let valA: any = a[sortField];
    let valB: any = b[sortField];
    
    if (sortField === 'description') {
       valA = valA || '';
       valB = valB || '';
    }
    
    if (valA instanceof Date) valA = valA.getTime();
    if (valB instanceof Date) valB = valB.getTime();

    if (typeof valA === 'string') valA = valA.toLowerCase();
    if (typeof valB === 'string') valB = valB.toLowerCase();

    if (valA < valB) return sortAsc ? -1 : 1;
    if (valA > valB) return sortAsc ? 1 : -1;
    return 0;
  });

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <div className="w-4 h-4 ml-1 inline-block opacity-0"></div>;
    return sortAsc ? <ChevronUp className="w-4 h-4 ml-1 inline-block" /> : <ChevronDown className="w-4 h-4 ml-1 inline-block" />;
  };

  return (
    <div className="space-y-4">
      {/* Filters Toolbar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search by EAN or Description..."
            value={filter.search}
            onChange={(e) => setFilter({ ...filter, search: e.target.value })}
            className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 text-white placeholder-gray-400 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
          />
        </div>
        
        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
          <Filter className="w-5 h-5 text-gray-500" />
          {(['All', 'Active', 'Idle', 'Inactive', 'Depleted'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setFilter({ ...filter, status })}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                filter.status === status
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th 
                  onClick={() => handleSort('owner')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  Owner <SortIcon field="owner" />
                </th>
                <th 
                  onClick={() => handleSort('ean')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  Part Number / Desc <SortIcon field="ean" />
                </th>
                <th 
                  onClick={() => handleSort('current_stock')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  Current <SortIcon field="current_stock" />
                </th>
                <th 
                  onClick={() => handleSort('previous_stock')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  Prev <SortIcon field="previous_stock" />
                </th>
                <th 
                  onClick={() => handleSort('last_delta')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  Change <SortIcon field="last_delta" />
                </th>
                <th 
                  onClick={() => handleSort('last_outbound_date')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  Last Outbound <SortIcon field="last_outbound_date" />
                </th>
                <th 
                  onClick={() => handleSort('status')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  Status <SortIcon field="status" />
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    No products found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredData.map((product) => (
                  <tr 
                    key={`${product.ean}-${product.owner}`}
                    onClick={() => onSelectProduct(product)}
                    className="hover:bg-indigo-50 cursor-pointer transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                            product.owner === 'Startex B2B' 
                            ? 'bg-blue-100 text-blue-800' 
                            : 'bg-purple-100 text-purple-800'
                        }`}>
                            {product.owner.replace('Startex ', '')}
                        </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <div className="text-sm font-medium text-gray-900">{product.ean}</div>
                        {product.description && (
                            <div className="text-xs text-gray-600 mt-0.5">{product.description}</div>
                        )}
                        <div className="text-xs text-gray-400 mt-1 truncate max-w-[200px]">{product.locations.join(', ')}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 font-bold">{product.current_stock}</div>
                    </td>
                     <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-500">{product.previous_stock}</div>
                    </td>
                     <td className="px-6 py-4 whitespace-nowrap">
                      <div className={`text-sm font-bold ${product.last_delta < 0 ? 'text-red-600' : product.last_delta > 0 ? 'text-green-600' : 'text-gray-400'}`}>
                        {product.last_delta > 0 ? '+' : ''}{product.last_delta}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{formatDate(product.last_outbound_date)}</div>
                      <div className="text-xs text-gray-400">{product.days_since_last_outbound} days ago</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <StatusBadge status={product.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="bg-gray-50 px-6 py-3 border-t border-gray-200 text-sm text-gray-500 flex justify-between items-center">
          <span>Showing {filteredData.length} of {data.length} products</span>
        </div>
      </div>
    </div>
  );
};
    