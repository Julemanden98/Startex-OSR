
import React, { useState } from 'react';
import { X, Download, Table, Sliders, Activity, Search, FileSpreadsheet } from 'lucide-react';
import { ThresholdConfig, ProcessedProduct, RawInventoryRecord } from '../types';
import * as XLSX from 'xlsx';
import { formatDate } from '../utils/dateUtils';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  config: ThresholdConfig;
  onConfigChange: (newConfig: ThresholdConfig) => void;
  processedData: ProcessedProduct[];
  rawRecords: RawInventoryRecord[];
}

export const SettingsModal: React.FC<Props> = ({ isOpen, onClose, config, onConfigChange, processedData, rawRecords }) => {
  const [activeTab, setActiveTab] = useState<'general' | 'data' | 'trace'>('general');
  const [traceSearch, setTraceSearch] = useState('');

  if (!isOpen) return null;

  const handleExport = () => {
    if (processedData.length === 0) {
        alert("No data to export.");
        return;
    }

    const exportData = processedData.map(p => ({
        Owner: p.owner,
        EAN: p.ean,
        Description: p.description,
        'Current Stock': p.current_stock,
        'Previous Stock': p.previous_stock,
        'Last Delta': p.last_delta,
        'Last Outbound Date': formatDate(p.last_outbound_date),
        'Days Since Outbound': p.days_since_last_outbound,
        'Status': p.status,
        'Locations': p.locations.join(', ')
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "MasterData");
    XLSX.writeFile(wb, `Warehouse_MasterData_${formatDate(new Date())}.xlsx`);
  };

  const getTraceData = () => {
      if (!traceSearch) return null;
      const rawHits = rawRecords.filter(r => r.EAN.toLowerCase().includes(traceSearch.toLowerCase()));
      const processedHit = processedData.find(p => p.ean.toLowerCase().includes(traceSearch.toLowerCase()));
      return { rawHits, processedHit };
  };

  const traceData = getTraceData();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      {/* Force spin buttons to be visible and adjust layout */}
      <style>{`
        input[type=number]::-webkit-inner-spin-button, 
        input[type=number]::-webkit-outer-spin-button { 
          opacity: 1;
        }
      `}</style>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-900">Settings</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full text-gray-500 transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
            <button 
                onClick={() => setActiveTab('general')}
                className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors flex items-center justify-center gap-2
                    ${activeTab === 'general' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
                <Sliders className="w-4 h-4" />
                Configuration
            </button>
            <button 
                onClick={() => setActiveTab('data')}
                className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors flex items-center justify-center gap-2
                    ${activeTab === 'data' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
                <Table className="w-4 h-4" />
                Master Data
            </button>
            <button 
                onClick={() => setActiveTab('trace')}
                className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors flex items-center justify-center gap-2
                    ${activeTab === 'trace' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
                <Activity className="w-4 h-4" />
                Trace Logic
            </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 bg-gray-50/50 text-gray-900">
            {activeTab === 'general' && (
                <div className="space-y-6 max-w-xl mx-auto">
                    <div className="space-y-2">
                         <h3 className="text-md font-semibold text-gray-900">Activity Thresholds</h3>
                         <p className="text-sm text-gray-500">Define how many days since the last outbound movement determines the product status.</p>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="block text-sm font-medium text-gray-700">Active Threshold (Days)</label>
                            <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-indigo-500">
                                <input 
                                    type="number" 
                                    min="1"
                                    value={config.activeDays}
                                    onChange={(e) => onConfigChange({...config, activeDays: Number(e.target.value)})}
                                    className="flex-1 px-3 py-2 bg-gray-700 text-white border-none focus:ring-0 outline-none min-w-0 [color-scheme:dark]"
                                />
                                <div className="px-3 py-2 text-gray-700 text-xs bg-white border-l border-gray-200 font-medium">
                                    Days
                                </div>
                            </div>
                            <p className="text-xs text-gray-500">Products with movement in the last <strong>{config.activeDays}</strong> days.</p>
                        </div>

                        <div className="space-y-2">
                            <label className="block text-sm font-medium text-gray-700">Inactive Threshold (Days)</label>
                            <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-indigo-500">
                                <input 
                                    type="number" 
                                    min={config.activeDays + 1}
                                    value={config.inactiveDays}
                                    onChange={(e) => onConfigChange({...config, inactiveDays: Number(e.target.value)})}
                                    className="flex-1 px-3 py-2 bg-gray-700 text-white border-none focus:ring-0 outline-none min-w-0 [color-scheme:dark]"
                                />
                                <div className="px-3 py-2 text-gray-700 text-xs bg-white border-l border-gray-200 font-medium">
                                    Days
                                </div>
                            </div>
                            <p className="text-xs text-gray-500">Products with no movement for <strong>{config.inactiveDays}+</strong> days.</p>
                        </div>
                    </div>

                    <div className="bg-white p-4 rounded-lg border border-gray-200 text-sm text-gray-600 mt-4 shadow-sm">
                        <strong>Current Logic:</strong>
                        <ul className="list-disc list-inside mt-2 space-y-1">
                            <li><span className="inline-block w-2 h-2 rounded-full bg-green-500 mr-2"></span><strong>Active:</strong> 0 to {config.activeDays} days</li>
                            <li><span className="inline-block w-2 h-2 rounded-full bg-yellow-500 mr-2"></span><strong>Idle:</strong> {config.activeDays} to {config.inactiveDays} days</li>
                            <li><span className="inline-block w-2 h-2 rounded-full bg-red-500 mr-2"></span><strong>Inactive:</strong> {config.inactiveDays}+ days</li>
                        </ul>
                    </div>
                </div>
            )}

            {activeTab === 'data' && (
                <div className="space-y-6">
                     <div className="space-y-2">
                         <h3 className="text-md font-semibold text-gray-900">Master Data Inspector</h3>
                         <p className="text-sm text-gray-500">Verify loaded records or download the full processed dataset for offline analysis.</p>
                    </div>

                    <div className="bg-white p-4 rounded-lg border border-gray-200 flex flex-col sm:flex-row justify-between items-center gap-4 shadow-sm">
                        <div>
                            <div className="text-2xl font-bold text-gray-900">{processedData.length.toLocaleString()}</div>
                            <div className="text-xs text-gray-500 uppercase font-medium">Processed Rows</div>
                        </div>
                        <button 
                            onClick={handleExport}
                            disabled={processedData.length === 0}
                            className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Download className="w-4 h-4" />
                            Download Excel Export
                        </button>
                    </div>

                    {processedData.length > 0 && (
                        <div>
                            <h4 className="text-sm font-medium text-gray-700 mb-2">Preview (First 5 Records)</h4>
                            <div className="overflow-x-auto border border-gray-200 rounded-lg bg-white">
                                <table className="min-w-full divide-y divide-gray-200 text-xs">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-3 py-2 text-left font-medium text-gray-500">Owner</th>
                                            <th className="px-3 py-2 text-left font-medium text-gray-500">EAN</th>
                                            <th className="px-3 py-2 text-left font-medium text-gray-500">Stock</th>
                                            <th className="px-3 py-2 text-left font-medium text-gray-500">Last Outbound</th>
                                            <th className="px-3 py-2 text-left font-medium text-gray-500">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {processedData.slice(0, 5).map((p, i) => (
                                            <tr key={i}>
                                                <td className="px-3 py-2 text-gray-500">{p.owner}</td>
                                                <td className="px-3 py-2 text-gray-900">{p.ean}</td>
                                                <td className="px-3 py-2 text-gray-900">{p.current_stock}</td>
                                                <td className="px-3 py-2 text-gray-900">{formatDate(p.last_outbound_date)}</td>
                                                <td className="px-3 py-2 text-gray-900">{p.status}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'trace' && (
                <div className="space-y-6 h-full flex flex-col">
                     <div className="space-y-2">
                         <h3 className="text-md font-semibold text-gray-900">Logic Tracer</h3>
                         <p className="text-sm text-gray-500">Debug how the app interprets your files. Search for an EAN to see raw inputs vs processed timeline.</p>
                    </div>

                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input 
                            type="text"
                            placeholder="Enter EAN to trace..."
                            value={traceSearch}
                            onChange={(e) => setTraceSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm text-gray-900"
                        />
                    </div>

                    {traceData && traceData.rawHits.length > 0 ? (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 min-h-0">
                            <div className="flex flex-col min-h-0">
                                <h4 className="text-xs font-bold text-gray-500 uppercase mb-2 flex items-center gap-1">
                                    <FileSpreadsheet className="w-3 h-3" /> Raw File Inputs ({traceData.rawHits.length})
                                </h4>
                                <div className="flex-1 overflow-y-auto border border-gray-200 rounded-lg bg-white">
                                    <table className="min-w-full divide-y divide-gray-200 text-xs">
                                        <thead className="bg-gray-50 sticky top-0">
                                            <tr>
                                                <th className="px-3 py-2 text-left font-medium text-gray-500">Date</th>
                                                <th className="px-3 py-2 text-left font-medium text-gray-500">Filename</th>
                                                <th className="px-3 py-2 text-left font-medium text-gray-500">Owner</th>
                                                <th className="px-3 py-2 text-right font-medium text-gray-500">Qty</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {traceData.rawHits.sort((a,b) => a.snapshot_date.getTime() - b.snapshot_date.getTime()).map((r, i) => (
                                                <tr key={i} className="hover:bg-gray-50">
                                                    <td className="px-3 py-2 whitespace-nowrap text-gray-900">{formatDate(r.snapshot_date)}</td>
                                                    <td className="px-3 py-2 max-w-[120px] truncate text-gray-500" title={r.filename}>{r.filename}</td>
                                                    <td className="px-3 py-2 text-gray-500">{r.Owner}</td>
                                                    <td className="px-3 py-2 text-right font-bold text-gray-900">{r.available_qty}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            <div className="flex flex-col min-h-0">
                                <h4 className="text-xs font-bold text-gray-500 uppercase mb-2 flex items-center gap-1">
                                    <Activity className="w-3 h-3" /> Processed Timeline
                                </h4>
                                {traceData.processedHit ? (
                                    <div className="flex-1 overflow-y-auto border border-gray-200 rounded-lg bg-white">
                                         <table className="min-w-full divide-y divide-gray-200 text-xs">
                                            <thead className="bg-gray-50 sticky top-0">
                                                <tr>
                                                    <th className="px-3 py-2 text-left font-medium text-gray-500">Date</th>
                                                    <th className="px-3 py-2 text-right font-medium text-gray-500">Stock</th>
                                                    <th className="px-3 py-2 text-right font-medium text-gray-500">Delta</th>
                                                    <th className="px-3 py-2 text-left font-medium text-gray-500">Source</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100">
                                                {[...traceData.processedHit.history].reverse().map((h, i) => (
                                                    <tr key={i} className={`hover:bg-gray-50 ${h.available_qty === 0 && !h.source_file ? 'bg-red-50' : ''}`}>
                                                        <td className="px-3 py-2 whitespace-nowrap text-gray-900">{formatDate(h.date)}</td>
                                                        <td className="px-3 py-2 text-right font-bold text-gray-900">{h.available_qty}</td>
                                                        <td className={`px-3 py-2 text-right font-bold ${h.delta < 0 ? 'text-red-600' : h.delta > 0 ? 'text-green-600' : 'text-gray-400'}`}>
                                                            {h.delta > 0 ? '+' : ''}{h.delta}
                                                        </td>
                                                        <td className="px-3 py-2 italic text-gray-400 max-w-[120px] truncate">
                                                            {h.source_file || (
                                                                <span className="text-red-400" title="Product missing from file">Implicit 0</span>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <div className="p-4 text-gray-500 text-sm text-center border border-dashed border-gray-300 rounded-lg">
                                        Processed data not found for this EAN.
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : traceSearch ? (
                        <div className="text-center p-8 text-gray-500">
                            No raw records found for "{traceSearch}". <br/> Check if the file was parsed correctly or if the EAN is exact.
                        </div>
                    ) : (
                        <div className="text-center p-8 text-gray-400 border-2 border-dashed border-gray-100 rounded-xl">
                            Enter an EAN above to trace its data journey.
                        </div>
                    )}
                </div>
            )}
        </div>
      </div>
    </div>
  );
};
