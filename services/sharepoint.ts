
import { PublicClientApplication } from "@azure/msal-browser";
import { SharePointConfig } from "../types";

let msalInstance: PublicClientApplication | null = null;

const getMsalInstance = async (clientId: string, tenantId: string = 'common') => {
  if (msalInstance) return msalInstance;

  msalInstance = new PublicClientApplication({
    auth: {
      clientId: clientId,
      authority: `https://login.microsoftonline.com/${tenantId}`,
      redirectUri: window.location.origin,
    },
    cache: {
      cacheLocation: "sessionStorage",
    },
  });

  await msalInstance.initialize();
  return msalInstance;
};

export const authenticateSharePoint = async (config: SharePointConfig): Promise<string> => {
  const msal = await getMsalInstance(config.clientId, config.tenantId);
  
  const request = {
    scopes: ["Files.Read.All", "Sites.Read.All", "User.Read"],
  };

  try {
    // Try silent first
    const accounts = msal.getAllAccounts();
    if (accounts.length > 0) {
      const result = await msal.acquireTokenSilent({
        ...request,
        account: accounts[0],
      });
      return result.accessToken;
    } else {
        // Popup
        const result = await msal.loginPopup(request);
        return result.accessToken;
    }
  } catch (error) {
    console.warn("Silent auth failed, trying popup", error);
    const result = await msal.loginPopup(request);
    return result.accessToken;
  }
};

export const fetchSharePointFiles = async (config: SharePointConfig, accessToken: string): Promise<File[]> => {
    // 1. Get Site ID
    // GET https://graph.microsoft.com/v1.0/sites/{hostname}:/{server-relative-path}
    const siteRes = await fetch(
        `https://graph.microsoft.com/v1.0/sites/${config.siteUrl}:${config.sitePath}`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    
    if (!siteRes.ok) throw new Error("Could not find SharePoint site. Check URL and Path.");
    const siteData = await siteRes.json();
    const siteId = siteData.id;

    // 2. Get Drives to find the correct Document Library (e.g. "Delte dokumenter")
    // GET https://graph.microsoft.com/v1.0/sites/{site-id}/drives
    const drivesRes = await fetch(
        `https://graph.microsoft.com/v1.0/sites/${siteId}/drives`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    const drivesData = await drivesRes.json();
    const drives = drivesData.value as any[];
    
    // Find drive by name (flexible matching)
    const drive = drives.find(d => 
        d.name.toLowerCase() === config.driveName.toLowerCase() || 
        decodeURIComponent(d.name).toLowerCase() === config.driveName.toLowerCase()
    );

    if (!drive) {
        throw new Error(`Could not find Document Library named "${config.driveName}". Available: ${drives.map(d => d.name).join(', ')}`);
    }

    // 3. Get Children of the folder
    // GET https://graph.microsoft.com/v1.0/drives/{drive-id}/root:/{path-relative-to-root}:/children
    // Clean leading/trailing slashes from folder path
    const cleanPath = config.folderPath.replace(/^\/|\/$/g, '');
    
    const childrenUrl = cleanPath 
        ? `https://graph.microsoft.com/v1.0/drives/${drive.id}/root:/${cleanPath}:/children`
        : `https://graph.microsoft.com/v1.0/drives/${drive.id}/root/children`;

    const childrenRes = await fetch(childrenUrl, { headers: { Authorization: `Bearer ${accessToken}` } });
    
    if (!childrenRes.ok) throw new Error(`Could not find folder "${cleanPath}".`);
    const childrenData = await childrenRes.json();
    
    // Filter for Excel/CSV files
    const fileItems = (childrenData.value as any[]).filter(item => 
        item.file && (item.name.endsWith('.xlsx') || item.name.endsWith('.xls') || item.name.endsWith('.csv'))
    );

    // 4. Download file contents
    const files: File[] = [];
    
    // Limit concurrent downloads to avoid rate limits
    // For simplicity in this demo, we do sequential or small batches. 
    // If there are hundreds, this might take a moment.
    for (const item of fileItems) {
        if (item['@microsoft.graph.downloadUrl']) {
            const contentRes = await fetch(item['@microsoft.graph.downloadUrl']);
            const blob = await contentRes.blob();
            const file = new File([blob], item.name, { type: item.file.mimeType });
            files.push(file);
        }
    }

    return files;
};
