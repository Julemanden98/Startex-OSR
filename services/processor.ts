
import * as XLSX from 'xlsx';
import { RawInventoryRecord, ProcessedProduct, DailySnapshot, MovementRecord, ThresholdConfig } from '../types';
import { getDaysDifference, parseDateFromFilename } from '../utils/dateUtils';
import { format } from 'date-fns';

export const parseExcelFile = async (file: File): Promise<RawInventoryRecord[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(sheet) as any[];

        // Attempt to determine date from filename, fallback to file modified date
        let fileDate = parseDateFromFilename(file.name);
        if (!fileDate) {
            fileDate = new Date(file.lastModified);
        }

        const findValue = (row: any, candidates: string[]) => {
            const rowKeys = Object.keys(row);
            for (const candidate of candidates) {
                if (row[candidate] !== undefined) return row[candidate];
                const foundKey = rowKeys.find(k => k.trim().toLowerCase() === candidate.toLowerCase());
                if (foundKey && row[foundKey] !== undefined) return row[foundKey];
            }
            return undefined;
        };

        const records = jsonData.map((row) => {
            const ownerRaw = findValue(row, ['Owner Name', 'Owner']);
            const owner = ownerRaw ? String(ownerRaw).trim() : undefined;
            
            if (owner !== 'Startex B2B' && owner !== 'Startex B2C') {
                return null;
            }

            const ean = findValue(row, ['Part Number', 'EAN', 'ean', 'Product']) || 'Unknown';
            const loc = findValue(row, ['Location Name', 'Location', 'location']) || 'Unknown';
            const qty = findValue(row, ['Total Qty', 'available_qty', 'Qty']) || 0;
            const desc = findValue(row, ['Description', 'Product Name', 'description']);
            const reserved = findValue(row, ['reserved_qty', 'Reserved']) || 0;

            return {
                EAN: String(ean),
                Description: desc ? String(desc) : undefined,
                Location: String(loc),
                Owner: owner,
                available_qty: Number(qty),
                reserved_qty: Number(reserved),
                snapshot_date: fileDate,
                filename: file.name,
            } as RawInventoryRecord;
        }).filter((r): r is RawInventoryRecord => 
            r !== null && 
            r.EAN !== 'Unknown' && 
            r.EAN !== 'Part Number'
        ); 

        resolve(records);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = (err) => reject(err);
    reader.readAsBinaryString(file);
  });
};

export const processInventoryData = (
  rawRecords: RawInventoryRecord[], 
  config: ThresholdConfig
): ProcessedProduct[] => {
  
  if (rawRecords.length === 0) return [];

  // 1. Identify Global Timeline
  const uniqueDateStrings = new Set<string>();
  rawRecords.forEach(r => {
    uniqueDateStrings.add(format(r.snapshot_date, 'yyyy-MM-dd'));
  });
  
  const sortedDateStrings = Array.from(uniqueDateStrings).sort();
  const dateLookup: Record<string, Date> = {};
  sortedDateStrings.forEach(ds => {
     const rec = rawRecords.find(r => format(r.snapshot_date, 'yyyy-MM-dd') === ds);
     dateLookup[ds] = rec ? rec.snapshot_date : new Date(ds);
  });

  const firstSnapshotDate = dateLookup[sortedDateStrings[0]];
  const latestSnapshotDate = dateLookup[sortedDateStrings[sortedDateStrings.length - 1]];

  // 2. Group by EAN AND Owner
  // This ensures B2B and B2C records for the same EAN are treated as separate product lines
  const grouped = new Map<string, RawInventoryRecord[]>();
  rawRecords.forEach(rec => {
    const key = `${rec.EAN}|${rec.Owner}`;
    const existing = grouped.get(key) || [];
    existing.push(rec);
    grouped.set(key, existing);
  });

  const processedList: ProcessedProduct[] = [];

  grouped.forEach((records, key) => {
    // Extract details from the first record in this group
    const firstRec = records[0];
    const ean = firstRec.EAN;
    const owner = firstRec.Owner;

    // 3. Build Continuous (Dense) Timeline
    const dayQtyMap = new Map<string, number>();
    const daySourceMap = new Map<string, string>(); // Track source filename
    const recordsByDate = new Map<string, RawInventoryRecord[]>();
    
    records.forEach(r => {
        const dateKey = format(r.snapshot_date, 'yyyy-MM-dd');
        const list = recordsByDate.get(dateKey) || [];
        list.push(r);
        recordsByDate.set(dateKey, list);
    });

    recordsByDate.forEach((dailyRecs, dateKey) => {
        const uniqueLocations = new Map<string, number>();
        dailyRecs.forEach(r => {
            const currentLocQty = uniqueLocations.get(r.Location) || 0;
            if (r.available_qty > currentLocQty) {
                uniqueLocations.set(r.Location, r.available_qty);
            } else if (!uniqueLocations.has(r.Location)) {
                uniqueLocations.set(r.Location, r.available_qty);
            }
        });
        let sum = 0;
        uniqueLocations.forEach(qty => sum += qty);
        dayQtyMap.set(dateKey, sum);
        
        // Capture first filename as source
        if (dailyRecs.length > 0) {
            daySourceMap.set(dateKey, dailyRecs[0].filename);
        }
    });

    const history: DailySnapshot[] = [];
    let lastOutboundSnapshotDate: Date | null = null;
    
    for (let i = 0; i < sortedDateStrings.length; i++) {
        const dateKey = sortedDateStrings[i];
        const dateObj = dateLookup[dateKey];
        
        const qty = dayQtyMap.has(dateKey) ? dayQtyMap.get(dateKey)! : 0;
        const source = daySourceMap.get(dateKey);
        const prevQty = i > 0 ? history[i-1].available_qty : 0; 
        
        let delta = 0;
        if (i > 0) {
           delta = qty - prevQty;
        } else {
           delta = 0;
        }

        const isOutbound = delta < 0;
        if (isOutbound) {
            lastOutboundSnapshotDate = dateObj;
        }

        history.push({
            date: dateObj,
            available_qty: qty,
            delta,
            is_outbound: isOutbound,
            source_file: source
        });
    }

    // 4. Last Outbound Logic
    let finalLastOutbound = firstSnapshotDate;
    if (lastOutboundSnapshotDate) {
      finalLastOutbound = lastOutboundSnapshotDate;
    }

    // 5. Classification
    const lastRecord = history[history.length - 1];
    const currentStock = lastRecord ? lastRecord.available_qty : 0;
    const prevStock = history.length > 1 ? history[history.length - 2].available_qty : 0;
    const daysSince = getDaysDifference(latestSnapshotDate, finalLastOutbound);
    
    let status: ProcessedProduct['status'] = 'Active';

    if (currentStock === 0) {
      status = 'Depleted';
    } else {
      if (daysSince < config.activeDays) {
        status = 'Active';
      } else if (daysSince >= config.activeDays && daysSince < config.inactiveDays) {
        status = 'Idle';
      } else {
        status = 'Inactive';
      }
    }

    const sortedRecords = [...records].sort((a,b) => b.snapshot_date.getTime() - a.snapshot_date.getTime());
    const latestRecordDate = sortedRecords[0]?.snapshot_date;
    const latestLocations = records
        .filter(r => r.snapshot_date.getTime() === latestRecordDate?.getTime())
        .map(r => r.Location);
        
    const uniqueLocations = Array.from(new Set(latestLocations));
    const latestRecordForDesc = records.find(r => r.Description) || records[0];
    const description = latestRecordForDesc?.Description;

    processedList.push({
      ean,
      owner,
      description,
      current_stock: currentStock,
      previous_stock: prevStock,
      last_delta: lastRecord ? lastRecord.delta : 0,
      last_outbound_date: finalLastOutbound,
      days_since_last_outbound: daysSince,
      status,
      history,
      locations: uniqueLocations
    });
  });

  return processedList;
};