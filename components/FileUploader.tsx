import React, { useCallback } from 'react';
import { Upload, FileSpreadsheet, AlertCircle } from 'lucide-react';

interface Props {
  onFilesSelected: (files: File[]) => void;
  isProcessing: boolean;
}

export const FileUploader: React.FC<Props> = ({ onFilesSelected, isProcessing }) => {
  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      if (isProcessing) return;
      const files = (Array.from(e.dataTransfer.files) as File[]).filter(
        (f) => f.name.endsWith('.xlsx') || f.name.endsWith('.xls') || f.name.endsWith('.csv')
      );
      if (files.length > 0) onFilesSelected(files);
    },
    [onFilesSelected, isProcessing]
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && !isProcessing) {
      const files = Array.from(e.target.files);
      onFilesSelected(files);
    }
  };

  return (
    <div
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
      className={`
        relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200
        ${isProcessing ? 'border-gray-300 bg-gray-50 opacity-50 cursor-not-allowed' : 'border-indigo-200 hover:border-indigo-500 hover:bg-indigo-50 bg-white'}
      `}
    >
      <div className="flex flex-col items-center justify-center space-y-4">
        <div className="p-4 bg-indigo-100 rounded-full">
          {isProcessing ? (
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          ) : (
            <Upload className="w-8 h-8 text-indigo-600" />
          )}
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            {isProcessing ? 'Processing Snapshots...' : 'Upload Inventory Snapshots'}
          </h3>
          <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
            Drag and drop your daily Excel files here, or click to select. 
            Ensure filenames contain dates (e.g., <code>inventory_2023-10-25.xlsx</code>).
          </p>
        </div>
        
        <label className={`btn-primary cursor-pointer ${isProcessing ? 'pointer-events-none' : ''}`}>
          <input
            type="file"
            multiple
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={handleChange}
            disabled={isProcessing}
          />
          <span className="px-6 py-2 bg-indigo-600 text-white rounded-lg shadow hover:bg-indigo-700 transition-colors">
            Select Files
          </span>
        </label>

        {!isProcessing && (
          <div className="flex items-center gap-2 text-xs text-gray-400 mt-4">
            <FileSpreadsheet className="w-4 h-4" />
            <span>Supports .xlsx, .xls</span>
          </div>
        )}
      </div>
    </div>
  );
};