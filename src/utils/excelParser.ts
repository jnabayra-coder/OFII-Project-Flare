import * as XLSX from 'xlsx';
import { OFIIFieldKey } from '../types';

export interface OFIIFieldDefinition {
  key: OFIIFieldKey;
  label: string;
  required: boolean;
  category: 'Required' | 'Identification' | 'Cargo' | 'Delivery' | 'POD';
  description: string;
  aliases: string[];
}

export const OFII_FIELD_DEFINITIONS: OFIIFieldDefinition[] = [
  // 1. Required Core Fields
  {
    key: 'client',
    label: 'Client / Account',
    required: true,
    category: 'Required',
    description: 'Name of the client enterprise (e.g. Vamsler, RefaMED, PCSO)',
    aliases: ['client', 'client name', 'customer', 'customer name', 'account', 'shipper', 'principal'],
  },
  {
    key: 'consignee',
    label: 'Consignee',
    required: true,
    category: 'Required',
    description: 'Recipient business or store name',
    aliases: ['consignee', 'receiver', 'recipient', 'deliver to', 'consignee name', 'destination store', 'store'],
  },
  {
    key: 'modeOfShipment',
    label: 'Mode of Shipment',
    required: true,
    category: 'Required',
    description: 'Transport method: Sea Freight, Air Freight, RORO, or Land Freight',
    aliases: ['mode', 'mode of shipment', 'shipment mode', 'transport mode', 'freight mode', 'service type', 'shipping mode'],
  },
  {
    key: 'area',
    label: 'Area',
    required: true,
    category: 'Required',
    description: 'Philippine destination zone: Luzon, Visayas, Mindanao, or NCR',
    aliases: ['area', 'region', 'destination area', 'zone', 'island group', 'philippine area'],
  },
  {
    key: 'referenceNumber',
    label: 'Reference Number',
    required: true,
    category: 'Required',
    description: 'Unique project code or shipment reference (e.g. PRJ-ISCI-101)',
    aliases: ['reference number', 'ref no', 'ref no.', 'ref number', 'reference no', 'reference no.', 'project code', 'ref', 'so number', 'sales order'],
  },
  {
    key: 'actualDispatchDate',
    label: 'Actual Dispatched Date',
    required: true,
    category: 'Required',
    description: 'Date freight left origin hub (YYYY-MM-DD)',
    aliases: ['dispatch date', 'actual dispatch date', 'actual dispatched date', 'dispatched date', 'departure date', 'date dispatched', 'ship date', 'etd'],
  },

  // 2. Identification & Project Details
  {
    key: 'month',
    label: 'Month',
    required: false,
    category: 'Identification',
    description: 'Operational tracking month (e.g. August 2026)',
    aliases: ['month', 'billing month', 'period', 'cycle', 'month started'],
  },
  {
    key: 'coordinator',
    label: 'Coordinator',
    required: false,
    category: 'Identification',
    description: 'Account coordinator (Auto-assigned from Client if omitted)',
    aliases: ['coordinator', 'account coordinator', 'assigned coordinator', 'ops coordinator', 'coordinator name'],
  },
  {
    key: 'podNumber',
    label: 'POD Number',
    required: false,
    category: 'Identification',
    description: 'Proof of Delivery document number (e.g. POD-10293)',
    aliases: ['pod', 'pod number', 'pod no', 'pod no.', 'dr number', 'dr no', 'delivery receipt'],
  },
  {
    key: 'awbCourierRefNumber',
    label: 'Air Waybill / Courier Ref No.',
    required: false,
    category: 'Identification',
    description: 'Air Waybill, Bill of Lading, or carrier tracking number',
    aliases: ['awb', 'awb number', 'air waybill', 'waybill', 'courier ref', 'courier reference', 'tracking number', 'bl number', 'bill of lading', 'air waybill courier reference number'],
  },

  // 3. Cargo & Destination Details
  {
    key: 'destination',
    label: 'Destination',
    required: false,
    category: 'Cargo',
    description: 'Delivery destination / store / drop-off location',
    aliases: ['destination', 'destination address', 'delivery destination', 'delivery address', 'location', 'dest address', 'dropoff', 'drop-off location', 'terminal destination', 'store location'],
  },
  {
    key: 'destinationCode',
    label: 'Destination Code',
    required: false,
    category: 'Cargo',
    description: 'Specific port or city code (e.g. CEB-01, DVO-HUB, ILO-02)',
    aliases: ['destination code', 'dest code', 'port code', 'city code', 'hub', 'destination city', 'terminal code'],
  },
  {
    key: 'quantity',
    label: 'Quantity',
    required: false,
    category: 'Cargo',
    description: 'Number of boxes or packages',
    aliases: ['quantity', 'qty', 'cases', 'boxes', 'packages', 'pkgs', 'pieces', 'units', 'cartons', 'quantity cases boxes'],
  },
  {
    key: 'unit',
    label: 'Unit',
    required: false,
    category: 'Cargo',
    description: 'Package unit (Boxes, Cases, Pallets, Bundles)',
    aliases: ['unit', 'uom', 'package unit', 'unit of measure'],
  },
  {
    key: 'cbm',
    label: 'CBM',
    required: false,
    category: 'Cargo',
    description: 'Cubic volume for Sea Freight',
    aliases: ['cbm', 'volume cbm', 'cubic meter', 'cubic meters'],
  },
  {
    key: 'actualWeightKg',
    label: 'Actual Weight',
    required: false,
    category: 'Cargo',
    description: 'Gross cargo weight in kilograms',
    aliases: ['actual weight', 'weight', 'weight kg', 'weight (kg)', 'gross weight', 'actual weight kg', 'total weight kg'],
  },
  {
    key: 'volumeWeightKg',
    label: 'Volume Weight',
    required: false,
    category: 'Cargo',
    description: 'Volumetric weight for Air Freight',
    aliases: ['volume weight', 'volumetric weight', 'vol weight', 'volume weight kg'],
  },
  {
    key: 'chargeableWeightFees',
    label: 'Fees / Chargeable Weight',
    required: false,
    category: 'Cargo',
    description: 'Billed amount or chargeable rate (e.g. PHP 25,000.00)',
    aliases: ['fees', 'chargeable fees', 'freight fee', 'rate', 'freight charges', 'chargeable weight fees', 'billing amount', 'amount', 'fees chargeable weight'],
  },
  {
    key: 'declaredValue',
    label: 'Declared Value',
    required: false,
    category: 'Cargo',
    description: 'Declared commercial value for insurance',
    aliases: ['declared value', 'cargo value', 'invoice value', 'commercial value'],
  },
  {
    key: 'courier',
    label: 'Courier / Provider',
    required: false,
    category: 'Cargo',
    description: 'Logistics provider or trucker (e.g. OFII Fleet, 2GO, LBC)',
    aliases: ['courier', 'forwarder', 'carrier', 'trucker', 'logistics provider', 'transporter', 'truck provider'],
  },
  {
    key: 'plateNumber',
    label: 'Plate Number',
    required: false,
    category: 'Cargo',
    description: 'Vehicle license plate number (e.g. NDB-4921)',
    aliases: ['plate number', 'truck plate', 'plate no', 'plate no.', 'vehicle plate', 'truck plate number', 'truck plate no'],
  },
  {
    key: 'driverName',
    label: 'Driver Name',
    required: false,
    category: 'Cargo',
    description: 'Assigned truck driver / hauler operator',
    aliases: ['driver', 'driver name', 'assigned driver', 'truck driver', 'operator'],
  },

  // 4. Delivery Information & Performance
  {
    key: 'plannedDeliveryDate',
    label: 'Planned Delivery Date',
    required: false,
    category: 'Delivery',
    description: 'Target or scheduled delivery arrival date (YYYY-MM-DD)',
    aliases: ['planned delivery date', 'planned delivery', 'target delivery date', 'scheduled delivery date', 'scheduled delivery', 'scheduled date', 'edd', 'eta', 'target date', 'requested delivery date'],
  },
  {
    key: 'deliveryStatus',
    label: 'Delivery Status',
    required: false,
    category: 'Delivery',
    description: 'Delivered, In Transit, Pending Delivery, or Delayed',
    aliases: ['delivery status', 'status', 'shipment status', 'dispatch status', 'current status'],
  },
  {
    key: 'actualDeliveryDate',
    label: 'Delivery Date',
    required: false,
    category: 'Delivery',
    description: 'Date package was received by consignee (YYYY-MM-DD)',
    aliases: ['actual delivery date', 'delivery date', 'date delivered', 'delivered date', 'received date'],
  },
  {
    key: 'receiversName',
    label: "Receiver's Name",
    required: false,
    category: 'Delivery',
    description: 'Name of the person who signed at destination',
    aliases: ['receiver', 'receivers name', "receiver's name", 'received by', 'signatory', 'consignee receiver'],
  },
  {
    key: 'deliveryLeadTimeDays',
    label: 'Delivery Leadtime',
    required: false,
    category: 'Delivery',
    description: 'Agreed Delivery SLA in business days (Auto-calculated)',
    aliases: ['delivery leadtime', 'delivery lead time', 'lead time', 'delivery sla'],
  },
  {
    key: 'deliveryTatDays',
    label: 'Delivery TAT',
    required: false,
    category: 'Delivery',
    description: 'Actual Turnaround Time for delivery in days',
    aliases: ['delivery tat', 'delivery turn around time', 'tat days', 'delivery days'],
  },
  {
    key: 'deliveryPerformance',
    label: 'Delivery Performance',
    required: false,
    category: 'Delivery',
    description: 'HIT / MISSED vs delivery lead time SLA',
    aliases: ['delivery performance', 'delivery sla performance', 'sla result', 'delivery hit missed'],
  },
  {
    key: 'reasonForDelay',
    label: 'Delivery Reason of Delay',
    required: false,
    category: 'Delivery',
    description: 'Explanation for delivery SLA slip',
    aliases: ['reason for delay', 'delivery delay reason', 'delay remark', 'delivery exception', 'delivery reason of delay'],
  },

  // 5. POD Monitoring & Performance
  {
    key: 'podStatus',
    label: 'POD Status',
    required: false,
    category: 'POD',
    description: 'Returned, Pending Return, Transmitted, or Under Review',
    aliases: ['pod status', 'proof of delivery status', 'pod state'],
  },
  {
    key: 'dateOfPodReturn',
    label: 'POD Return Date',
    required: false,
    category: 'POD',
    description: 'Date signed hardcopy POD was returned to OFII hub',
    aliases: ['pod return date', 'date of pod return', 'pod date', 'pod received date', 'date pod returned'],
  },
  {
    key: 'podLeadTimeDays',
    label: 'POD Leadtime',
    required: false,
    category: 'POD',
    description: 'Agreed POD return SLA in business days (default: 3 days)',
    aliases: ['pod leadtime', 'pod lead time', 'pod sla'],
  },
  {
    key: 'podTatDays',
    label: 'POD TAT',
    required: false,
    category: 'POD',
    description: 'Actual POD Return turnaround time in days',
    aliases: ['pod tat', 'pod turn around time', 'pod days'],
  },
  {
    key: 'podPerformance',
    label: 'POD Performance',
    required: false,
    category: 'POD',
    description: 'HIT / MISSED vs POD SLA',
    aliases: ['pod performance', 'pod sla performance', 'pod hit missed'],
  },
  {
    key: 'podReasonForDelay',
    label: 'POD Reason of Delay',
    required: false,
    category: 'POD',
    description: 'Explanation for delayed hardcopy POD submission',
    aliases: ['pod reason of delay', 'pod delay reason', 'pod exception', 'reason for pod delay'],
  },

  // 6. Operational Timestamps
  {
    key: 'timeArrived',
    label: 'Time Arrived',
    required: false,
    category: 'Delivery',
    description: 'Actual time vehicle arrived at compound (e.g. 07:30 AM)',
    aliases: ['time arrived', 'time arrive', 'arrival time', 'truck arrival', 'truck arrival time', 'arrived time', 'arrived at', 'time in', 'gate in', 'compound arrival', 'truck arrival time (24h/12h)'],
  },
  {
    key: 'startLoadingTime',
    label: 'Start Loading Time',
    required: false,
    category: 'Delivery',
    description: 'Actual time loading operations started (e.g. 08:00 AM)',
    aliases: ['start loading time', 'start loading', 'loading start', 'loading start time', 'started loading', 'commence loading', 'loading time start', 'start load', 'loading start time (24h/12h)'],
  },
  {
    key: 'endLoadingTime',
    label: 'End Loading Time',
    required: false,
    category: 'Delivery',
    description: 'Actual time loading operations finished (e.g. 09:15 AM)',
    aliases: ['end loading time', 'end loading', 'loading end', 'loading end time', 'loading finished', 'finished loading', 'loading complete', 'loading completed', 'end load', 'loading end time (24h/12h)'],
  },
  {
    key: 'actualDepartureTime',
    label: 'Actual Departure Time',
    required: false,
    category: 'Delivery',
    description: 'Actual time vehicle departed from compound (e.g. 09:45 AM)',
    aliases: ['actual departure time', 'actual departure', 'departure time', 'truck departure', 'departed time', 'depart time', 'time out', 'gate out', 'actual depart', 'departure time (24h/12h)'],
  },
];

/**
 * Normalizes string for matching (lowercase, strips special chars).
 */
function cleanHeaderString(str: string): string {
  return str
    .toLowerCase()
    .replace(/[._\-–—/()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Auto-maps Excel columns to OFII fields based on intelligent heuristic analysis.
 */
export function autoMapHeaders(
  headers: string[],
  targetModule: 'forwarding' | 'dispatch' = 'forwarding'
): Record<string, OFIIFieldKey> {
  const mapping: Record<string, OFIIFieldKey> = {};
  const usedFields = new Set<OFIIFieldKey>();

  // Pass 1: Exact and alias matches
  headers.forEach((header) => {
    const clean = cleanHeaderString(header);
    if (!clean) {
      mapping[header] = 'none';
      return;
    }

    let matchedField: OFIIFieldKey = 'none';

    // Dispatch-specific explicit priority checks
    if (targetModule === 'dispatch') {
      if (clean === 'planned delivery date' || clean === 'planned delivery' || clean === 'target delivery date' || clean === 'target delivery' || clean === 'scheduled date') {
        matchedField = 'plannedDeliveryDate';
      } else if (clean === 'destination' || clean === 'destination address' || clean === 'delivery destination') {
        matchedField = 'destination';
      } else if (clean === 'plate number' || clean === 'truck plate' || clean === 'plate no' || clean === 'plate no.') {
        matchedField = 'plateNumber';
      } else if (clean === 'driver' || clean === 'driver name' || clean === 'assigned driver') {
        matchedField = 'driverName';
      } else if (clean === 'delivery date' || clean === 'dispatch date' || clean === 'date dispatched') {
        matchedField = 'actualDispatchDate';
      } else if (clean === 'time arrived' || clean === 'arrival time' || clean === 'truck arrival' || clean === 'truck arrival time' || clean === 'time in' || clean === 'gate in') {
        matchedField = 'timeArrived';
      } else if (clean === 'start loading' || clean === 'start loading time' || clean === 'loading start' || clean === 'loading start time' || clean === 'start load') {
        matchedField = 'startLoadingTime';
      } else if (clean === 'end loading' || clean === 'end loading time' || clean === 'loading end' || clean === 'loading end time' || clean === 'loading finished' || clean === 'end load') {
        matchedField = 'endLoadingTime';
      } else if (clean === 'actual departure' || clean === 'actual departure time' || clean === 'departure time' || clean === 'truck departure' || clean === 'departed time' || clean === 'time out' || clean === 'gate out') {
        matchedField = 'actualDepartureTime';
      }
    }

    if (matchedField === 'none') {
      for (const def of OFII_FIELD_DEFINITIONS) {
        if (usedFields.has(def.key)) continue;

        // Check exact label match
        if (clean === cleanHeaderString(def.label)) {
          matchedField = def.key;
          break;
        }

        // Check aliases
        for (const alias of def.aliases) {
          if (clean === cleanHeaderString(alias)) {
            matchedField = def.key;
            break;
          }
        }

        if (matchedField !== 'none') break;
      }
    }

    // Pass 2: Fuzzy / substring matches if not matched yet
    if (matchedField === 'none') {
      for (const def of OFII_FIELD_DEFINITIONS) {
        if (usedFields.has(def.key)) continue;

        for (const alias of def.aliases) {
          const cleanAlias = cleanHeaderString(alias);
          if (clean.includes(cleanAlias) || cleanAlias.includes(clean)) {
            // Avoid matching 'dispatch date' or 'planned delivery' incorrectly
            if (clean.includes('dispatch') && def.key === 'actualDeliveryDate') continue;
            if (clean.includes('planned') && def.key === 'actualDeliveryDate') continue;
            if (clean.includes('planned') && def.key === 'actualDispatchDate') continue;
            if (clean.includes('pod') && clean.includes('return') && def.key === 'podNumber') continue;

            matchedField = def.key;
            break;
          }
        }
        if (matchedField !== 'none') break;
      }
    }

    if (matchedField !== 'none') {
      usedFields.add(matchedField);
      mapping[header] = matchedField;
    } else {
      mapping[header] = 'none';
    }
  });

  return mapping;
}

/**
 * Parses dates from Excel (handles numeric serials, ISO strings, slash/dash dates).
 */
export function parseExcelDate(val: any): string {
  if (val === null || val === undefined || val === '') return '';

  if (val instanceof Date && !isNaN(val.getTime())) {
    return val.toISOString().split('T')[0];
  }

  // Handle Excel Serial Number (e.g. 45894)
  if (typeof val === 'number') {
    // 25569 is days between 1900-01-01 and 1970-01-01, plus Excel leap year bug adjustment
    const date = new Date((val - 25569) * 86400 * 1000);
    if (!isNaN(date.getTime())) {
      return date.toISOString().split('T')[0];
    }
  }

  const str = String(val).trim();
  if (!str) return '';

  // Check YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return str;
  }

  // Handle MM/DD/YYYY or DD/MM/YYYY
  const parts = str.split(/[/.-]/);
  if (parts.length === 3) {
    let year = parts[2];
    let month = parts[0];
    let day = parts[1];

    if (year.length === 2) year = `20${year}`;
    if (parts[0].length === 4) {
      year = parts[0];
      month = parts[1];
      day = parts[2];
    }

    const m = month.padStart(2, '0');
    const d = day.padStart(2, '0');
    const iso = `${year}-${m}-${d}`;
    const testDate = new Date(iso);
    if (!isNaN(testDate.getTime())) {
      return iso;
    }
  }

  // Standard Date parse fallback
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().split('T')[0];
  }

  return str;
}

/**
 * Cleans numbers from Excel cells (currency symbols, commas, whitespace).
 */
export function parseExcelNumber(val: any, defaultVal = 0): number {
  if (typeof val === 'number') return isNaN(val) ? defaultVal : val;
  if (!val) return defaultVal;
  const str = String(val).replace(/[^0-9.-]/g, '');
  const num = parseFloat(str);
  return isNaN(num) ? defaultVal : num;
}

/**
 * Reads an uploaded Excel file (.xlsx or .xls) and extracts raw headers & rows.
 */
export async function readExcelFile(file: File): Promise<{
  headers: string[];
  rows: Record<string, any>[];
  fileName: string;
  fileSizeFormatted: string;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, {
          type: 'array',
          cellDates: true,
          cellNF: false,
          cellText: false,
        });

        const firstSheetName = workbook.SheetNames[0];
        if (!firstSheetName) {
          throw new Error('No worksheets found in this Excel file.');
        }

        const worksheet = workbook.Sheets[firstSheetName];
        if (!worksheet) {
          throw new Error('Unable to read the first worksheet.');
        }

        // Convert to JSON array of objects
        const rawJson: any[] = XLSX.utils.sheet_to_json(worksheet, {
          header: 1,
          defval: '',
          blankrows: false,
        });

        if (!rawJson || rawJson.length === 0) {
          throw new Error('No shipment records were found in this file.');
        }

        // Find header row (first non-empty row)
        let headerRowIndex = -1;
        for (let i = 0; i < rawJson.length; i++) {
          const row = rawJson[i];
          if (Array.isArray(row) && row.some((cell) => cell !== undefined && String(cell).trim() !== '')) {
            headerRowIndex = i;
            break;
          }
        }

        if (headerRowIndex === -1) {
          throw new Error('No shipment records were found in this file.');
        }

        const rawHeaderRow = rawJson[headerRowIndex] as any[];
        const headers: string[] = rawHeaderRow
          .map((h, idx) => (h !== undefined && String(h).trim() !== '' ? String(h).trim() : `Column_${idx + 1}`))
          .filter(Boolean);

        const rows: Record<string, any>[] = [];

        for (let r = headerRowIndex + 1; r < rawJson.length; r++) {
          const rowArray = rawJson[r] as any[];
          if (!rowArray || !Array.isArray(rowArray)) continue;

          // Skip completely blank rows
          const hasData = rowArray.some((cell) => cell !== undefined && String(cell).trim() !== '');
          if (!hasData) continue;

          const rowObj: Record<string, any> = {};
          headers.forEach((header, colIdx) => {
            rowObj[header] = rowArray[colIdx] !== undefined ? rowArray[colIdx] : '';
          });
          rows.push(rowObj);
        }

        if (rows.length === 0) {
          throw new Error('No shipment records were found in this file.');
        }

        // Format file size
        const sizeKb = (file.size / 1024).toFixed(1);
        const fileSizeFormatted = file.size > 1024 * 1024 
          ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` 
          : `${sizeKb} KB`;

        resolve({
          headers,
          rows,
          fileName: file.name,
          fileSizeFormatted,
        });
      } catch (err: any) {
        reject(new Error(err.message || 'Unable to read this Excel file.'));
      }
    };

    reader.onerror = () => {
      reject(new Error('Unable to read this Excel file.'));
    };

    reader.readAsArrayBuffer(file);
  });
}

/**
 * Generates and triggers download of a standardized OFII Bulk Import Excel Template.
 */
export function downloadSampleExcelTemplate(
  targetModule: 'forwarding' | 'dispatch' = 'forwarding'
): void {
  if (targetModule === 'dispatch') {
    const dispatchTemplateData = [
      {
        'Planned Delivery Date': '2026-08-26',
        'Delivery Date': '2026-08-25',
        'Client': 'Vamsler Philippines',
        'Coordinator': 'Alodia Manalansan',
        'Consignee': 'Mercury Drug - Cebu Main',
        'Destination': 'Cebu Fuente Osmena Terminal',
        'Destination Code': 'CEB-01',
        'Mode of Shipment': 'Sea Freight',
        'Area': 'Visayas',
        'Quantity': 120,
        'Unit': 'Boxes',
        'Reference Number': 'PRJ-VAM-901',
        'Courier': 'OFII Fleet Logistics',
        'Plate Number': 'NDB-4921',
        'Driver Name': 'Danilo P. Hernandez',
        'POD Number': 'POD-88101',
        'Air Waybill / Courier Reference Number': 'AWB-CEB-88101',
        'Delivery Status': 'In Transit',
        'Receiver\'s Name': '',
        'Delivery Reason of Delay': '',
      },
      {
        'Planned Delivery Date': '2026-08-25',
        'Delivery Date': '2026-08-25',
        'Client': 'RefaMED',
        'Coordinator': 'Alodia Manalansan',
        'Consignee': 'Davao Doctors Hospital Pharmacy',
        'Destination': 'Davao Central Hub',
        'Destination Code': 'DVO-02',
        'Mode of Shipment': 'Air Freight',
        'Area': 'Mindanao',
        'Quantity': 65,
        'Unit': 'Cases',
        'Reference Number': 'PRJ-RFM-902',
        'Courier': 'Philippine Airlines Cargo',
        'Plate Number': 'NCA-7812',
        'Driver Name': 'Eduardo Santos',
        'POD Number': 'POD-88102',
        'Air Waybill / Courier Reference Number': 'AWB-DVO-88102',
        'Delivery Status': 'In Transit',
        'Receiver\'s Name': '',
        'Delivery Reason of Delay': '',
      },
      {
        'Planned Delivery Date': '2026-08-26',
        'Delivery Date': '2026-08-24',
        'Client': 'Golden Archers Development Corporation',
        'Coordinator': 'Justine Ryan Paular',
        'Consignee': 'McDonalds Iloilo Regional DC',
        'Destination': 'Iloilo DC Bay 3',
        'Destination Code': 'ILO-01',
        'Mode of Shipment': 'RORO',
        'Area': 'Visayas',
        'Quantity': 350,
        'Unit': 'Boxes',
        'Reference Number': 'PRJ-GADC-903',
        'Courier': 'OFII RORO Logistics',
        'Plate Number': 'RKG-5520',
        'Driver Name': 'Arnel Ramos',
        'POD Number': 'POD-88103',
        'Air Waybill / Courier Reference Number': 'AWB-ILO-88103',
        'Delivery Status': 'Delivered',
        'Receiver\'s Name': 'Ramon Bautista',
        'Delivery Reason of Delay': '',
      },
      {
        'Planned Delivery Date': '2026-08-27',
        'Delivery Date': '2026-08-25',
        'Client': 'Philippine Charity Sweepstake Office',
        'Coordinator': 'Alodia Manalansan',
        'Consignee': 'PCSO Cagayan De Oro Branch Office',
        'Destination': 'CDO Provincial Warehouse',
        'Destination Code': 'CDO-01',
        'Mode of Shipment': 'Sea Freight',
        'Area': 'Mindanao',
        'Quantity': 200,
        'Unit': 'Boxes',
        'Reference Number': 'PRJ-PCSO-904',
        'Courier': 'OFII Marine Transport',
        'Plate Number': 'CAT-3391',
        'Driver Name': 'Vicente Cruz',
        'POD Number': 'POD-88104',
        'Air Waybill / Courier Reference Number': 'AWB-CDO-88104',
        'Delivery Status': 'In Transit',
        'Receiver\'s Name': '',
        'Delivery Reason of Delay': '',
      },
      {
        'Planned Delivery Date': '2026-08-26',
        'Delivery Date': '2026-08-25',
        'Client': 'Intelligent Skin Care Inc.',
        'Coordinator': 'Rojaylene Baldesancho',
        'Consignee': 'Belo Medical Clinic - Bacolod',
        'Destination': 'Bacolod Clinic Terminal',
        'Destination Code': 'BCD-01',
        'Mode of Shipment': 'RORO',
        'Area': 'Visayas',
        'Quantity': 80,
        'Unit': 'Cases',
        'Reference Number': 'PRJ-ISCI-905',
        'Courier': 'OFII RORO Express',
        'Plate Number': 'ABC-1234',
        'Driver Name': 'Mario Legaspi',
        'POD Number': 'POD-88105',
        'Air Waybill / Courier Reference Number': 'AWB-BCD-88105',
        'Delivery Status': 'In Transit',
        'Receiver\'s Name': '',
        'Delivery Reason of Delay': '',
      },
      {
        'Planned Delivery Date': '2026-08-25',
        'Delivery Date': '2026-08-25',
        'Client': 'Dunsk Kuhner',
        'Coordinator': 'Alodia Manalansan',
        'Consignee': 'Robinson Supermarket - Pampanga',
        'Destination': 'Pampanga Warehouse Terminal',
        'Destination Code': 'PMP-01',
        'Mode of Shipment': 'Land Freight',
        'Area': 'Luzon',
        'Quantity': 150,
        'Unit': 'Boxes',
        'Reference Number': 'PRJ-DK-906',
        'Courier': 'OFII North Luzon Fleet',
        'Plate Number': 'NDB-4921',
        'Driver Name': 'Danilo P. Hernandez',
        'POD Number': 'POD-88106',
        'Air Waybill / Courier Reference Number': 'AWB-PMP-88106',
        'Delivery Status': 'Delivered',
        'Receiver\'s Name': 'Maricel Santos',
        'Delivery Reason of Delay': '',
      }
    ];

    const worksheet = XLSX.utils.json_to_sheet(dispatchTemplateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Dispatches');

    worksheet['!cols'] = [
      { wch: 22 }, // Planned Delivery Date
      { wch: 16 }, // Delivery Date
      { wch: 32 }, // Client
      { wch: 22 }, // Coordinator
      { wch: 32 }, // Consignee
      { wch: 28 }, // Destination
      { wch: 16 }, // Destination Code
      { wch: 16 }, // Mode of Shipment
      { wch: 12 }, // Area
      { wch: 10 }, // Quantity
      { wch: 10 }, // Unit
      { wch: 18 }, // Reference Number
      { wch: 22 }, // Courier
      { wch: 14 }, // Plate Number
      { wch: 20 }, // Driver Name
      { wch: 14 }, // POD Number
      { wch: 36 }, // Air Waybill / Courier Reference Number
      { wch: 16 }, // Delivery Status
      { wch: 20 }, // Receiver's Name
      { wch: 26 }, // Delivery Reason of Delay
    ];

    XLSX.writeFile(workbook, 'OFII_Daily_Dispatch_Import_Template.xlsx');
    return;
  }

  const templateData = [
    {
      'Client Name': 'Vamsler Philippines',
      'Consignee': 'Mercury Drug - Cebu Main',
      'Mode': 'Sea Freight',
      'Area': 'Visayas',
      'Reference Number': 'PRJ-VAM-801',
      'Dispatch Date': '2026-08-25',
      'POD Number': 'POD-94101',
      'AWB Number': 'AWB-55410',
      'Quantity': 120,
      'Unit': 'Boxes',
      'Destination Code': 'CEB-01',
      'Courier': 'OFII Fleet Logistics',
      'Delivery Status': 'In Transit',
      'Actual Delivery Date': '',
      'Receiver Name': '',
      'Date of POD Return': '',
      'CBM': 4.5,
      'Actual Weight (kg)': 1440,
      'Chargeable Fees': 'PHP 38,000.00',
      'Declared Value': 'PHP 1,200,000.00',
    },
    {
      'Client Name': 'RefaMED',
      'Consignee': 'Davao Doctors Hospital Pharmacy',
      'Mode': 'Air Freight',
      'Area': 'Mindanao',
      'Reference Number': 'PRJ-RFM-802',
      'Dispatch Date': '2026-08-25',
      'POD Number': 'POD-94102',
      'AWB Number': 'AWB-55411',
      'Quantity': 65,
      'Unit': 'Cases',
      'Destination Code': 'DVO-02',
      'Courier': 'Philippine Airlines Cargo',
      'Delivery Status': 'In Transit',
      'Actual Delivery Date': '',
      'Receiver Name': '',
      'Date of POD Return': '',
      'CBM': 1.8,
      'Actual Weight (kg)': 420,
      'Chargeable Fees': 'PHP 26,500.00',
      'Declared Value': 'PHP 850,000.00',
    },
    {
      'Client Name': 'Golden Archers Development Corporation',
      'Consignee': 'McDonalds Iloilo Regional DC',
      'Mode': 'RORO',
      'Area': 'Visayas',
      'Reference Number': 'PRJ-GADC-803',
      'Dispatch Date': '2026-08-24',
      'POD Number': 'POD-94103',
      'AWB Number': 'AWB-55412',
      'Quantity': 350,
      'Unit': 'Boxes',
      'Destination Code': 'ILO-01',
      'Courier': 'OFII RORO Logistics',
      'Delivery Status': 'Delivered',
      'Actual Delivery Date': '2026-08-26',
      'Receiver Name': 'Ramon Bautista',
      'Date of POD Return': '2026-08-28',
      'CBM': 12.0,
      'Actual Weight (kg)': 4200,
      'Chargeable Fees': 'PHP 95,000.00',
      'Declared Value': 'PHP 2,800,000.00',
    },
    {
      'Client Name': 'Philippine Charity Sweepstake Office',
      'Consignee': 'PCSO Cagayan De Oro Branch Office',
      'Mode': 'Sea Freight',
      'Area': 'Mindanao',
      'Reference Number': 'PRJ-PCSO-804',
      'Dispatch Date': '2026-08-25',
      'POD Number': 'POD-94104',
      'AWB Number': 'AWB-55413',
      'Quantity': 200,
      'Unit': 'Boxes',
      'Destination Code': 'CDO-01',
      'Courier': 'OFII Marine Transport',
      'Delivery Status': 'In Transit',
      'Actual Delivery Date': '',
      'Receiver Name': '',
      'Date of POD Return': '',
      'CBM': 6.2,
      'Actual Weight (kg)': 2100,
      'Chargeable Fees': 'PHP 52,000.00',
      'Declared Value': 'PHP 1,500,000.00',
    },
    {
      'Client Name': 'Intelligent Skin Care Inc.',
      'Consignee': 'Belo Medical Clinic - Bacolod',
      'Mode': 'RORO',
      'Area': 'Visayas',
      'Reference Number': 'PRJ-ISCI-805',
      'Dispatch Date': '2026-08-25',
      'POD Number': 'POD-94105',
      'AWB Number': 'AWB-55414',
      'Quantity': 80,
      'Unit': 'Cases',
      'Destination Code': 'BCD-01',
      'Courier': 'OFII RORO Express',
      'Delivery Status': 'In Transit',
      'Actual Delivery Date': '',
      'Receiver Name': '',
      'Date of POD Return': '',
      'CBM': 2.4,
      'Actual Weight (kg)': 720,
      'Chargeable Fees': 'PHP 28,000.00',
      'Declared Value': 'PHP 980,000.00',
    },
    {
      'Client Name': 'Dunsk Kuhner',
      'Consignee': 'Robinson Supermarket - Pampanga',
      'Mode': 'Land Freight',
      'Area': 'Luzon',
      'Reference Number': 'PRJ-DK-806',
      'Dispatch Date': '2026-08-25',
      'POD Number': 'POD-94106',
      'AWB Number': 'AWB-55415',
      'Quantity': 150,
      'Unit': 'Boxes',
      'Destination Code': 'PMP-01',
      'Courier': 'OFII North Luzon Fleet',
      'Delivery Status': 'Delivered',
      'Actual Delivery Date': '2026-08-25',
      'Receiver Name': 'Maricel Santos',
      'Date of POD Return': '2026-08-26',
      'CBM': 5.0,
      'Actual Weight (kg)': 1800,
      'Chargeable Fees': 'PHP 22,000.00',
      'Declared Value': 'PHP 650,000.00',
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(templateData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Shipments');

  // Column widths
  worksheet['!cols'] = [
    { wch: 32 }, // Client Name
    { wch: 30 }, // Consignee
    { wch: 15 }, // Mode
    { wch: 12 }, // Area
    { wch: 18 }, // Reference Number
    { wch: 14 }, // Dispatch Date
    { wch: 14 }, // POD Number
    { wch: 14 }, // AWB Number
    { wch: 10 }, // Quantity
    { wch: 10 }, // Unit
    { wch: 16 }, // Destination Code
    { wch: 22 }, // Courier
    { wch: 16 }, // Delivery Status
    { wch: 18 }, // Actual Delivery Date
    { wch: 20 }, // Receiver Name
    { wch: 18 }, // Date of POD Return
    { wch: 10 }, // CBM
    { wch: 18 }, // Actual Weight
    { wch: 18 }, // Chargeable Fees
    { wch: 18 }, // Declared Value
  ];

  XLSX.writeFile(workbook, 'OFII_Shipments_Bulk_Import_Template.xlsx');
}
