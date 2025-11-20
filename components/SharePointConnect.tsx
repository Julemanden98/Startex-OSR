
import React, { useState, useEffect } from 'react';
import { Cloud, Check, Settings, AlertCircle, Loader2, FolderInput } from 'lucide-react';
import { SharePointConfig } from '../types';
import { authenticateSharePoint, fetchSharePointFiles } from '../services/sharepoint';

interface Props {
  onFilesLoaded: (files: File[]) => void;
  isProcessing: boolean;
}

const DEFAULT_CONFIG: SharePointConfig = {
  clientId: '', // User must provide this
  tenantId: 'common',
  siteUrl: 'startexdk.sharepoint.com',
  sitePath: '/sites/Operations',
  driveName: 'Delte dokumenter',
  folderPath: 'OSR stock',
};

export const SharePointConnect: React.FC<Props> = ({ onFilesLoaded, isProcessing }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [config, setConfig] = useState<SharePointConfig>(DEFAULT_CONFIG);
  const [status, setStatus] = useState<'idle' | 'authenticating' | 'fetching' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('sp_config');
    if (saved) {
      setConfig(JSON.parse(saved));
    }
  }, []);

  const handleConnect = async () => {
    if (!config.clientId) {
      setErrorMsg("Client ID is required. Please register an app in Azure Portal.");
      return;
    }

    localStorage.setItem('sp_config', JSON.stringify(config));
    setErrorMsg('');
    setStatus('authenticating');

    try {
      const token = await authenticateSharePoint(config);
      setStatus('fetching');
      
      const files = await fetchSharePointFiles(config, token);
      
      if (files.length === 0) {
        setErrorMsg("Connected, but no Excel files found in the specified folder.");
        setStatus('error');
      } else {
        setStatus('success');
        onFilesLoaded(files);
        setTimeout(() => {
           setIsOpen(false);
           setStatus('idle');
        }, 1500);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Failed to connect to SharePoint");
      setStatus('error');
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 text-sm font-medium text-gray-700 transition-colors"
      >
        <Cloud className="w-4 h-4 text-blue-600" />
        SharePoint
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <div className="flex items-center gap-2">
                 <div className="bg-blue-100 p-2 rounded-lg">
                    <FolderInput className="w-5 h-5 text-blue-600" />
                 </div>
                 <h2 className="text-lg font-bold text-gray-900">Connect SharePoint</h2>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>

            <div className="p-6 space-y-4">
              {errorMsg && (
                <div className="p-3 bg-red-50 text-red-700 text-sm rounded-lg flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <div>{errorMsg}</div>
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Azure Client ID (Required)</label>
                  <input
                    type="text"
                    value={config.clientId}
                    onChange={(e) => setConfig({ ...config, clientId: e.target.value })}
                    placeholder="e.g. 00000000-0000-0000-0000-000000000000"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  <p className="text-[10px] text-gray-400 mt-1">
                    Register an SPA in Azure Portal with permissions <code>Files.Read.All</code>.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Site URL</label>
                    <input
                        type="text"
                        value={config.siteUrl}
                        onChange={(e) => setConfig({ ...config, siteUrl: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    </div>
                    <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Site Path</label>
                    <input
                        type="text"
                        value={config.sitePath}
                        onChange={(e) => setConfig({ ...config, sitePath: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Library Name</label>
                    <input
                        type="text"
                        value={config.driveName}
                        onChange={(e) => setConfig({ ...config, driveName: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    </div>
                    <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Folder Path</label>
                    <input
                        type="text"
                        value={config.folderPath}
                        onChange={(e) => setConfig({ ...config, folderPath: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    </div>
                </div>
              </div>

              <button
                onClick={handleConnect}
                disabled={status === 'authenticating' || status === 'fetching' || isProcessing}
                className={`w-full py-2.5 rounded-lg font-medium text-white transition-all flex items-center justify-center gap-2
                  ${status === 'success' ? 'bg-green-600 hover:bg-green-700' : 'bg-blue-600 hover:bg-blue-700'}
                  ${(status === 'authenticating' || status === 'fetching') ? 'opacity-75 cursor-wait' : ''}
                `}
              >
                {status === 'authenticating' && <><Loader2 className="w-4 h-4 animate-spin" /> Authenticating...</>}
                {status === 'fetching' && <><Loader2 className="w-4 h-4 animate-spin" /> Downloading Files...</>}
                {status === 'success' && <><Check className="w-4 h-4" /> Files Loaded!</>}
                {status === 'idle' || status === 'error' ? 'Connect & Load' : ''}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
