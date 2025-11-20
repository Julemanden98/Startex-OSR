
import React, { useState, useEffect, useMemo } from 'react';
import { FileUploader } from './components/FileUploader';
import { InventoryTable } from './components/InventoryTable';
import { ProductDetail } from './components/ProductDetail';
import { Dashboard } from './components/Dashboard';
import { SharePointConnect } from './components/SharePointConnect';
import { SettingsModal } from './components/SettingsModal';
import { parseExcelFile, processInventoryData } from './services/processor';
import { ProcessedProduct, DashboardStats, RawInventoryRecord, ThresholdConfig } from './types';
import { LayoutDashboard, FileText, Info, Settings } from 'lucide-react';

type OwnerFilterType = 'All' | 'Startex B2B' | 'Startex B2C';

const App: React.FC = () => {
  const [rawRecords, setRawRecords] = useState<RawInventoryRecord[]>([]);
  const [processedData, setProcessedData] = useState<ProcessedProduct[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProcessedProduct | null>(null);
  const [ownerFilter, setOwnerFilter] = useState<OwnerFilterType>('All');
  
  // Settings State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [thresholdConfig, setThresholdConfig] = useState<ThresholdConfig>({
      activeDays: 30,
      inactiveDays: 60
  });

  const handleFilesSelected = async (files: File[]) => {
    setIsProcessing(true);
    try {
      // Filter out files that have already been loaded to avoid duplication
      const existingFilenames = new Set(rawRecords.map(r => r.filename));
      const newFiles = files.filter(f => !existingFilenames.has(f.name));

      if (newFiles.length === 0) {
        if (files.length > 0) {
          alert("These files have already been uploaded.");
        }
        setIsProcessing(false);
        return;
      }

      const promises = newFiles.map(parseExcelFile);
      const results = await Promise.all(promises);
      
      // Flatten array of arrays
      const newRecords = results.flat();
      
      // Combine with existing records
      const combined = [...rawRecords, ...newRecords];
      
      setRawRecords(combined);
    } catch (error) {
      console.error("Error parsing files", error);
      alert("Failed to parse some files. Please ensure they are valid Excel/CSV files.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Re-process data whenever raw records, owner filter, or thresholds change
  useEffect(() => {
    if (rawRecords.length === 0) {
        setProcessedData([]);
        return;
    }

    const filterRecords = () => {
      if (ownerFilter === 'All') return rawRecords;
      return rawRecords.filter(r => r.Owner === ownerFilter);
    };

    const filteredRaw = filterRecords();
    const processed = processInventoryData(filteredRaw, thresholdConfig);
    setProcessedData(processed);
  }, [rawRecords, ownerFilter, thresholdConfig]);

  // Calculate dashboard stats
  const stats: DashboardStats = useMemo(() => {
    return {
      totalProducts: processedData.length,
      activeCount: processedData.filter(p => p.status === 'Active').length,
      idleCount: processedData.filter(p => p.status === 'Idle').length,
      inactiveCount: processedData.filter(p => p.status === 'Inactive').length,
      depletedCount: processedData.filter(p => p.status === 'Depleted').length,
      totalStock: processedData.reduce((acc, curr) => acc + curr.current_stock, 0),
    };
  }, [processedData]);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-gray-900">
      
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <LayoutDashboard className="text-white w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600 hidden sm:block">
              Warehouse Monitor
            </h1>
            <h1 className="text-xl font-bold text-indigo-600 sm:hidden">WM</h1>
          </div>
          <div className="flex items-center gap-2 sm:gap-4 text-sm text-gray-500">
             <button 
                onClick={() => setIsSettingsOpen(true)}
                className="text-gray-500 hover:text-indigo-600 flex items-center gap-1 px-2 py-1 hover:bg-gray-100 rounded transition-colors mr-2"
             >
                <Settings className="w-4 h-4" />
                <span className="hidden sm:inline">Settings</span>
             </button>
             <div className="hidden md:flex items-center gap-1">
                <FileText className="w-4 h-4" />
                <span>{rawRecords.length} Records</span>
             </div>
             <div className="h-6 w-px bg-gray-200 hidden md:block"></div>
             <SharePointConnect onFilesLoaded={handleFilesSelected} isProcessing={isProcessing} />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {rawRecords.length === 0 ? (
          <div className="max-w-2xl mx-auto mt-12 space-y-8">
            <div className="text-center space-y-4">
              <h2 className="text-3xl font-bold text-gray-900">Welcome to Warehouse Monitor</h2>
              <p className="text-gray-500 text-lg">
                To get started, upload your daily inventory snapshot Excel files or connect to SharePoint.
              </p>
            </div>
            <FileUploader onFilesSelected={handleFilesSelected} isProcessing={isProcessing} />
            
            <div className="bg-blue-50 p-6 rounded-xl border border-blue-100 text-sm text-blue-800 flex gap-3 items-start">
              <Info className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <div>
                <strong>Data Format:</strong>
                <p className="mt-1">
                  Ensure filenames contain dates (e.g., <code>inventory_2023-10-01.xlsx</code>).
                </p>
                <p className="mt-2 font-medium">Expected Columns:</p>
                <ul className="list-disc list-inside mt-1 space-y-1 opacity-90">
                    <li><code>Owner Name</code> (Must be 'Startex B2B' or 'Startex B2C')</li>
                    <li><code>Part Number</code> (or EAN)</li>
                    <li><code>Description</code></li>
                    <li><code>Location Name</code> (or Location)</li>
                    <li><code>Total Qty</code> (or available_qty)</li>
                </ul>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            
            {/* Top Section: Stats & Upload */}
            <div className="space-y-6">
              <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
                <div className="w-full lg:w-auto">
                  <h2 className="text-2xl font-bold text-gray-900">Inventory Overview</h2>
                  <p className="text-gray-500">Real-time activity analysis based on {rawRecords.length} records.</p>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 w-full lg:w-auto items-stretch sm:items-center">
                   {/* Owner Filter */}
                   <div className="flex bg-gray-200 p-1 rounded-lg self-start sm:self-auto">
                      {(['All', 'Startex B2B', 'Startex B2C'] as const).map((option) => (
                        <button
                          key={option}
                          onClick={() => setOwnerFilter(option)}
                          className={`px-3 sm:px-4 py-2 rounded-md text-xs sm:text-sm font-medium transition-all whitespace-nowrap ${
                            ownerFilter === option 
                              ? 'bg-white text-indigo-600 shadow-sm' 
                              : 'text-gray-600 hover:text-gray-900'
                          }`}
                        >
                          {option === 'All' ? 'Combined' : option.replace('Startex ', '')}
                        </button>
                      ))}
                   </div>

                   {/* Mini Uploader */}
                   <label className="cursor-pointer inline-flex items-center justify-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 transition-colors text-sm font-medium text-gray-700">
                      <FileText className="w-4 h-4" />
                      Add Files
                      <input type="file" multiple accept=".xlsx,.xls" className="hidden" onChange={(e) => {
                        if(e.target.files) handleFilesSelected(Array.from(e.target.files));
                      }} />
                   </label>
                </div>
              </div>
              
              <Dashboard stats={stats} />
            </div>

            {/* Table Section */}
            <InventoryTable 
              data={processedData} 
              onSelectProduct={setSelectedProduct} 
            />

          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          <p className="text-center text-sm text-gray-400">
            Warehouse Monitor &copy; {new Date().getFullYear()}
          </p>
        </div>
      </footer>

      {/* Product Detail Modal */}
      <ProductDetail 
        product={selectedProduct} 
        onClose={() => setSelectedProduct(null)} 
      />

      {/* Settings Modal */}
      <SettingsModal 
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        config={thresholdConfig}
        onConfigChange={setThresholdConfig}
        processedData={processedData}
        rawRecords={rawRecords}
      />

      {/* External Script for XLSX */}
      <script src="https://cdn.sheetjs.com/xlsx-0.20.0/package/dist/xlsx.full.min.js"></script>
    </div>
  );
};

export default App;
