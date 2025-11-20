
import React from 'react';
import { ProcessedProduct } from '../types';
import { X, MapPin, Calendar, Package, Activity, Info } from 'lucide-react';
import { ProductChart } from './ProductChart';
import { StatusBadge } from './StatusBadge';
import { formatDate } from '../utils/dateUtils';

interface Props {
  product: ProcessedProduct | null;
  onClose: () => void;
}

export const ProductDetail: React.FC<Props> = ({ product, onClose }) => {
  if (!product) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-2xl font-bold text-gray-900">{product.ean}</h2>
              <StatusBadge status={product.status} />
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                  product.owner === 'Startex B2B' 
                  ? 'bg-blue-100 text-blue-800 border-blue-200' 
                  : 'bg-purple-100 text-purple-800 border-purple-200'
              }`}>
                  {product.owner}
              </span>
            </div>
            {product.description && (
                <p className="text-lg text-gray-700 mt-1 font-medium">{product.description}</p>
            )}
            <p className="text-sm text-gray-500 mt-1">Inventory Analysis & Movement History</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6 space-y-8 flex-1">
          
          {/* Key Metrics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <div className="flex items-center gap-2 text-gray-500 mb-2">
                <Package className="w-4 h-4" />
                <span className="text-xs font-medium uppercase">Current Stock</span>
              </div>
              <div className="text-2xl font-bold text-gray-900">{product.current_stock}</div>
            </div>
            
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <div className="flex items-center gap-2 text-gray-500 mb-2">
                <Activity className="w-4 h-4" />
                <span className="text-xs font-medium uppercase">Last Delta</span>
              </div>
              <div className={`text-2xl font-bold ${product.last_delta < 0 ? 'text-red-600' : 'text-green-600'}`}>
                {product.last_delta > 0 ? '+' : ''}{product.last_delta}
              </div>
            </div>

            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 relative group">
              <div className="flex items-center gap-2 text-gray-500 mb-2 cursor-help">
                <Calendar className="w-4 h-4" />
                <span className="text-xs font-medium uppercase">Last Outbound</span>
                <Info className="w-3 h-3 text-gray-400" />
              </div>
              <div className="text-xl font-bold text-gray-900">
                {formatDate(product.last_outbound_date)}
              </div>
              <div className="text-xs text-gray-500 mt-1">
                {product.days_since_last_outbound} days ago (relative to latest file)
              </div>
              
              {/* Tooltip */}
              <div className="absolute hidden group-hover:block top-full left-0 mt-2 w-72 bg-gray-900 text-white text-xs p-4 rounded-lg shadow-xl z-20">
                <p className="font-bold mb-2 text-gray-300">Calculation Logic:</p>
                <ul className="list-disc list-inside space-y-1 text-gray-300">
                  <li>The date of the last <strong>negative delta</strong> (stock decrease).</li>
                  <li>If stock drops to 0 (missing from file), it counts as outbound.</li>
                  <li>If no outbound movement ever detected, it defaults to the <strong>first date</strong> in your files (Baseline).</li>
                  <li>"Days ago" is calculated from the <strong>newest file date</strong> in your upload, not today's date.</li>
                </ul>
              </div>
            </div>

            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <div className="flex items-center gap-2 text-gray-500 mb-2">
                <MapPin className="w-4 h-4" />
                <span className="text-xs font-medium uppercase">Latest Location</span>
              </div>
              <div className="text-sm font-medium text-gray-900 break-words">
                {product.locations.join(', ') || 'N/A'}
              </div>
            </div>
          </div>

          {/* Chart Section */}
          <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Stock & Movement Timeline</h3>
            <ProductChart product={product} />
          </div>

          {/* History Table */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity Log</h3>
            <div className="overflow-hidden border border-gray-200 rounded-lg">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Change</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Source File</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {[...product.history].reverse().slice(0, 15).map((record, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatDate(record.date)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                        {record.available_qty}
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm font-bold ${record.delta < 0 ? 'text-red-600' : record.delta > 0 ? 'text-green-600' : 'text-gray-400'}`}>
                        {record.delta > 0 ? '+' : ''}{record.delta}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {record.is_outbound ? 'Outbound' : record.delta > 0 ? 'Inbound' : record.available_qty === 0 ? 'Depleted' : 'No Movement'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-400 italic">
                         {record.source_file ? record.source_file : 'Missing from snapshot'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};