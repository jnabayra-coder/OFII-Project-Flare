import React, { useState, useMemo } from 'react';
import { 
  Truck, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Package, 
  ChevronRight, 
  Activity,
  Layers,
  ArrowRight,
  TrendingUp,
  FileCheck,
  BellRing,
  AlertCircle,
  Eye,
  Calendar,
  Building2,
  BarChart3,
  CheckCircle,
  XCircle,
  Timer,
  UserCheck,
  Plus,
  FileSpreadsheet,
  Filter,
  Users,
  MapPin,
  Sparkles
} from 'lucide-react';
import { 
  DispatchRecord, 
  ShipmentRecord, 
  ForwardingProgressiveRecord, 
  ClientSummary, 
  ForwardingDispatchNotification,
  NavigationTab 
} from '../types';
import { currentUser } from '../data/mockData';
import { formatDualTimeDisplay } from '../utils/timeUtils';
import { calculateDaysBetween } from '../utils/forwardingCalculations';

export type DashboardPeriodFilter = 'ALL' | 'TODAY' | 'WEEK' | 'MONTH' | 'CUSTOM';

interface DashboardViewProps {
  dispatches: DispatchRecord[];
  shipments: ShipmentRecord[];
  forwardingRecords: ForwardingProgressiveRecord[];
  clients: ClientSummary[];
  dispatchNotifications?: ForwardingDispatchNotification[];
  onSelectDispatch: (dispatch: DispatchRecord) => void;
  onSelectShipment: (shipment: ShipmentRecord) => void;
  onSelectForwardingRecord?: (record: ForwardingProgressiveRecord) => void;
  onNavigate: (tab: NavigationTab) => void;
  onSelectClientFromDashboard: (clientName: string) => void;
  onOpenAddDispatchModal?: () => void;
  onOpenAddClientModal?: () => void;
  onOpenImportModal?: (target?: 'forwarding' | 'dispatch') => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  dispatches,
  shipments,
  forwardingRecords,
  clients,
  dispatchNotifications = [],
  onSelectDispatch,
  onSelectShipment,
  onSelectForwardingRecord,
  onNavigate,
  onSelectClientFromDashboard,
  onOpenAddDispatchModal,
  onOpenAddClientModal,
  onOpenImportModal,
}) => {
  // ---------------------------------------------------------------------------
  // 1. PERIOD FILTER STATE
  // ---------------------------------------------------------------------------
  const [selectedPeriod, setSelectedPeriod] = useState<DashboardPeriodFilter>('ALL');
  const [customStartDate, setCustomStartDate] = useState<string>('2026-08-01');
  const [customEndDate, setCustomEndDate] = useState<string>('2026-08-31');

  // Helper to test if a record's date string falls into the selected period
  const isDateInPeriod = (dateStr?: string | null): boolean => {
    if (selectedPeriod === 'ALL') return true;
    if (!dateStr || dateStr.trim() === '') return false;

    const cleanDate = dateStr.slice(0, 10);
    // Operational reference dates in prototype
    const todayRef = '2026-08-24';
    const nowIso = new Date().toISOString().slice(0, 10);

    if (selectedPeriod === 'TODAY') {
      return cleanDate === todayRef || cleanDate === '2026-08-27' || cleanDate === nowIso;
    }

    if (selectedPeriod === 'WEEK') {
      // 7-day operational window around the active prototype operations (Aug 18 - Aug 31, 2026)
      const weekStart = '2026-08-18';
      const weekEnd = '2026-08-31';
      const rollingStart = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
      return (cleanDate >= weekStart && cleanDate <= weekEnd) || (cleanDate >= rollingStart && cleanDate <= nowIso);
    }

    if (selectedPeriod === 'MONTH') {
      // Current active month in prototype (August 2026 / current system month)
      const monthPrefix = '2026-08';
      const currentMonthPrefix = nowIso.slice(0, 7);
      return cleanDate.startsWith(monthPrefix) || cleanDate.startsWith(currentMonthPrefix);
    }

    if (selectedPeriod === 'CUSTOM') {
      if (customStartDate && cleanDate < customStartDate) return false;
      if (customEndDate && cleanDate > customEndDate) return false;
      return true;
    }

    return true;
  };

  // ---------------------------------------------------------------------------
  // 2. ACTIVE & PERIOD-FILTERED DATASETS
  // ---------------------------------------------------------------------------
  // Base non-deleted collections
  const activeDispatches = useMemo(() => dispatches.filter(d => !d.isDeleted), [dispatches]);
  const activeShipments = useMemo(() => shipments.filter(s => !s.isDeleted), [shipments]);
  const activeForwarding = useMemo(() => forwardingRecords.filter(f => !f.isDeleted), [forwardingRecords]);
  const activeClients = useMemo(() => clients.filter(c => !c.isDeleted), [clients]);
  const activeNotifications = useMemo(
    () => dispatchNotifications.filter(n => !n.isDismissed && n.status !== 'COMPLETED'),
    [dispatchNotifications]
  );

  // Period-filtered collections
  const periodFilteredForwarding = useMemo(() => {
    return activeForwarding.filter(f => {
      const primaryDate = f.actualDispatchDate || f.actualDeliveryDate || f.plannedDeliveryDate;
      return isDateInPeriod(primaryDate);
    });
  }, [activeForwarding, selectedPeriod, customStartDate, customEndDate]);

  const periodFilteredShipments = useMemo(() => {
    return activeShipments.filter(s => {
      const primaryDate = s.actualDeparture || s.bookedDate || s.actualDeliveryDate;
      return isDateInPeriod(primaryDate);
    });
  }, [activeShipments, selectedPeriod, customStartDate, customEndDate]);

  const periodFilteredDispatches = useMemo(() => {
    return activeDispatches.filter(d => {
      const primaryDate = d.deliveryDate || d.plannedDeliveryDate;
      return isDateInPeriod(primaryDate);
    });
  }, [activeDispatches, selectedPeriod, customStartDate, customEndDate]);

  // Unified master shipment set for calculations (prefer Forwarding if populated, else Client Shipments)
  const masterShipmentsList = useMemo(() => {
    return periodFilteredForwarding.length > 0 ? periodFilteredForwarding : periodFilteredShipments;
  }, [periodFilteredForwarding, periodFilteredShipments]);

  // ---------------------------------------------------------------------------
  // 3. DYNAMIC DELIVERY OVERVIEW & SLA COMPLIANCE CALCULATIONS
  // Derived 100% dynamically from shared dataset
  // ---------------------------------------------------------------------------
  const deliveryMetrics = useMemo(() => {
    const totalDeliveries = masterShipmentsList.length;

    let delivered = 0;
    let inTransit = 0;
    let pending = 0;
    let delayed = 0;

    let onTimeCount = 0;
    let delayedOutcomeCount = 0;
    let incompleteOutcomeCount = 0;

    if (periodFilteredForwarding.length > 0) {
      periodFilteredForwarding.forEach(record => {
        // Status categorisation
        if (record.deliveryStatus === 'Delivered') {
          delivered++;
        } else if (record.deliveryStatus === 'In Transit') {
          inTransit++;
        } else if (record.deliveryStatus === 'Delayed') {
          delayed++;
        } else {
          pending++;
        }

        // On-time vs Delayed evaluation for completed records:
        // A record is considered completed if actualDeliveryDate exists OR deliveryStatus is Delivered
        const isCompleted = !!record.actualDeliveryDate || record.deliveryStatus === 'Delivered';
        if (isCompleted) {
          let perf = record.deliveryPerformance;
          if (record.actualDispatchDate && record.actualDeliveryDate) {
            const tat = calculateDaysBetween(record.actualDispatchDate, record.actualDeliveryDate);
            const leadTime = record.deliveryLeadTimeDays || 3;
            perf = tat <= leadTime ? 'HIT' : 'MISSED';
          }
          if (perf === 'HIT' || perf === 'On-Time') {
            onTimeCount++;
          } else {
            delayedOutcomeCount++;
          }
        } else {
          incompleteOutcomeCount++;
        }
      });
    } else {
      periodFilteredShipments.forEach(shipment => {
        if (shipment.status === 'Delivered') {
          delivered++;
        } else if (shipment.status === 'In Transit' || shipment.status === 'Out for Delivery') {
          inTransit++;
        } else if (shipment.status === 'Delayed') {
          delayed++;
        } else {
          pending++;
        }

        const isCompleted = !!shipment.actualDeliveryDate || shipment.status === 'Delivered';
        if (isCompleted) {
          if (shipment.deliveryPerformance === 'On-Time' || shipment.deliveryPerformance === 'Early' || shipment.deliveryPerformance === 'HIT') {
            onTimeCount++;
          } else {
            delayedOutcomeCount++;
          }
        } else {
          incompleteOutcomeCount++;
        }
      });
    }

    const totalCompleted = onTimeCount + delayedOutcomeCount;
    const deliveryPerformancePercentage = totalCompleted > 0
      ? ((onTimeCount / totalCompleted) * 100).toFixed(1)
      : null;

    // Visual percentage distribution of statuses (safe math)
    const baseTotal = totalDeliveries > 0 ? totalDeliveries : 1;
    const deliveredPct = Math.round((delivered / baseTotal) * 100);
    const inTransitPct = Math.round((inTransit / baseTotal) * 100);
    const pendingPct = Math.round((pending / baseTotal) * 100);
    const delayedPct = totalDeliveries > 0 ? Math.max(0, 100 - (deliveredPct + inTransitPct + pendingPct)) : 0;

    return {
      totalDeliveries,
      delivered,
      inTransit,
      pending,
      delayed,
      onTimeCount,
      delayedOutcomeCount,
      totalCompleted,
      incompleteOutcomeCount,
      deliveryPerformancePercentage,
      deliveredPct,
      inTransitPct,
      pendingPct,
      delayedPct,
    };
  }, [masterShipmentsList, periodFilteredForwarding, periodFilteredShipments]);

  // ---------------------------------------------------------------------------
  // 4. SUMMARY CARDS VALUES
  // ---------------------------------------------------------------------------
  const totalShipmentsCount = deliveryMetrics.totalDeliveries;
  const totalDispatchesCount = periodFilteredDispatches.length;
  const deliveredCount = deliveryMetrics.delivered;
  const pendingCount = deliveryMetrics.pending;
  const inTransitCount = deliveryMetrics.inTransit;
  const delayedCount = deliveryMetrics.delayed;

  // POD Pending Count
  const podPendingCount = useMemo(() => {
    if (periodFilteredForwarding.length > 0) {
      return periodFilteredForwarding.filter(f => f.podStatus !== 'Returned').length;
    }
    return periodFilteredShipments.filter(s => !s.datePodReceived || s.datePodReceived.trim() === '').length;
  }, [periodFilteredForwarding, periodFilteredShipments]);

  // ---------------------------------------------------------------------------
  // 5. DYNAMIC POD MONITORING METRICS & POD PERFORMANCE %
  // ---------------------------------------------------------------------------
  const podMetrics = useMemo(() => {
    let returned = 0;
    let pending = 0;
    let delayed = 0;
    let podHitCount = 0;
    let podMissedCount = 0;

    if (periodFilteredForwarding.length > 0) {
      periodFilteredForwarding.forEach(record => {
        if (record.podStatus === 'Returned') {
          returned++;
          // Evaluate completed POD turnaround if delivery and return dates exist
          if (record.actualDeliveryDate && record.dateOfPodReturn) {
            const podTat = calculateDaysBetween(record.actualDeliveryDate, record.dateOfPodReturn);
            const expectedLeadTime = record.podLeadTimeDays || 3;
            if (podTat <= expectedLeadTime) {
              podHitCount++;
            } else {
              podMissedCount++;
            }
          } else if (record.podPerformance === 'HIT') {
            podHitCount++;
          } else if (record.podPerformance === 'MISSED') {
            podMissedCount++;
          }
        } else if (record.podStatus === 'Delayed' || (record.podLeadTimeDays && record.podLeadTimeDays > 5)) {
          delayed++;
        } else {
          pending++;
        }
      });
    } else {
      periodFilteredShipments.forEach(shipment => {
        if (shipment.datePodReceived && shipment.datePodReceived.trim() !== '') {
          returned++;
          if (shipment.podStatus === 'Returned' || shipment.podPerformance === 'HIT' || shipment.podPerformance === 'On-Time') {
            podHitCount++;
          } else {
            podMissedCount++;
          }
        } else if (shipment.podStatus === 'Delayed') {
          delayed++;
        } else {
          pending++;
        }
      });
    }

    const totalCompletedPod = podHitCount + podMissedCount;
    const podPerformancePercentage = totalCompletedPod > 0
      ? ((podHitCount / totalCompletedPod) * 100).toFixed(1)
      : null;

    const totalPods = returned + pending + delayed || 1;

    return {
      returned,
      pending,
      delayed,
      podHitCount,
      podMissedCount,
      totalCompletedPod,
      podPerformancePercentage,
      returnedPct: Math.round((returned / totalPods) * 100),
      pendingPct: Math.round((pending / totalPods) * 100),
      delayedPct: Math.round((delayed / totalPods) * 100),
    };
  }, [periodFilteredForwarding, periodFilteredShipments]);

  // ---------------------------------------------------------------------------
  // 6. DISPATCH PERFORMANCE METRICS
  // ---------------------------------------------------------------------------
  const dispatchPerformance = useMemo(() => {
    let completed = 0;
    let inLoading = 0;
    let inTransit = 0;
    let delayed = 0;
    let pendingPickup = 0;

    periodFilteredDispatches.forEach(d => {
      if (d.status === 'Delivered' || d.status === 'Departed' || d.status === 'Arrived at Hub') {
        completed++;
      } else if (d.status === 'In Loading') {
        inLoading++;
      } else if (d.status === 'In Transit') {
        inTransit++;
      } else if (d.status === 'Delayed') {
        delayed++;
      } else {
        pendingPickup++;
      }
    });

    const total = periodFilteredDispatches.length;
    const completionRate = total > 0 ? ((completed / total) * 100).toFixed(1) : null;

    return {
      total,
      completed,
      inLoading,
      inTransit,
      delayed,
      pendingPickup,
      pendingTotal: inLoading + pendingPickup,
      completionRate,
    };
  }, [periodFilteredDispatches]);

  // ---------------------------------------------------------------------------
  // 7. CLIENT-BASED INSIGHT: SHIPMENTS BY CLIENT (Derived from shared records)
  // ---------------------------------------------------------------------------
  const shipmentsByClientList = useMemo(() => {
    const totalRecords = masterShipmentsList.length || 1;

    return activeClients.map(client => {
      const clientNameLower = client.name.toLowerCase();
      
      const matchingRecords = masterShipmentsList.filter((rec: any) => {
        const clientField = (rec.client || rec.clientName || '').toLowerCase();
        const clientIdField = rec.clientId;
        return clientField === clientNameLower || clientIdField === client.id;
      });

      const count = matchingRecords.length;
      const percentage = Math.round((count / totalRecords) * 100);

      // On-time SLA rate for this client within the period
      let hits = 0;
      let missed = 0;
      matchingRecords.forEach((r: any) => {
        if (r.deliveryStatus === 'Delivered' || r.status === 'Delivered' || r.actualDeliveryDate) {
          if (r.deliveryPerformance === 'HIT' || r.deliveryPerformance === 'On-Time') {
            hits++;
          } else if (r.deliveryPerformance === 'MISSED' || r.deliveryPerformance === 'Delayed') {
            missed++;
          }
        }
      });
      const evaluated = hits + missed;
      const onTimeRateStr = evaluated > 0 ? `${((hits / evaluated) * 100).toFixed(1)}%` : 'N/A';

      return {
        id: client.id,
        name: client.name,
        code: client.code,
        assignedCoordinator: client.assignedCoordinator || client.accountManager || 'Operations Hub',
        shipmentCount: count,
        sharePercentage: percentage,
        onTimeRateStr,
      };
    }).sort((a, b) => b.shipmentCount - a.shipmentCount);
  }, [activeClients, masterShipmentsList]);

  // ---------------------------------------------------------------------------
  // 8. COORDINATOR INSIGHT: SHIPMENTS BY COORDINATOR (Derived from Client->Coordinator)
  // ---------------------------------------------------------------------------
  const coordinatorInsightsList = useMemo(() => {
    const coordinatorMap: Record<string, {
      name: string;
      clientsCount: number;
      shipmentCount: number;
      deliveredCount: number;
      inTransitCount: number;
      delayedCount: number;
      hits: number;
      missed: number;
    }> = {};

    // Group active clients under their assigned coordinators
    activeClients.forEach(client => {
      const coordName = client.assignedCoordinator || client.accountManager || 'Unassigned Coordinator';
      if (!coordinatorMap[coordName]) {
        coordinatorMap[coordName] = {
          name: coordName,
          clientsCount: 0,
          shipmentCount: 0,
          deliveredCount: 0,
          inTransitCount: 0,
          delayedCount: 0,
          hits: 0,
          missed: 0,
        };
      }
      coordinatorMap[coordName].clientsCount++;
    });

    // Count actual shipments per coordinator from the shared master list
    masterShipmentsList.forEach((rec: any) => {
      const clientName = (rec.client || rec.clientName || '').toLowerCase();
      const clientObj = activeClients.find(c => c.name.toLowerCase() === clientName || c.id === rec.clientId);
      const coordName = clientObj?.assignedCoordinator || clientObj?.accountManager || rec.coordinator || 'Operations Hub';

      if (!coordinatorMap[coordName]) {
        coordinatorMap[coordName] = {
          name: coordName,
          clientsCount: 1,
          shipmentCount: 0,
          deliveredCount: 0,
          inTransitCount: 0,
          delayedCount: 0,
          hits: 0,
          missed: 0,
        };
      }

      coordinatorMap[coordName].shipmentCount++;

      const status = rec.deliveryStatus || rec.status;
      if (status === 'Delivered') {
        coordinatorMap[coordName].deliveredCount++;
        if (rec.deliveryPerformance === 'HIT' || rec.deliveryPerformance === 'On-Time') {
          coordinatorMap[coordName].hits++;
        } else if (rec.deliveryPerformance === 'MISSED' || rec.deliveryPerformance === 'Delayed') {
          coordinatorMap[coordName].missed++;
        }
      } else if (status === 'In Transit' || status === 'Departed') {
        coordinatorMap[coordName].inTransitCount++;
      } else if (status === 'Delayed') {
        coordinatorMap[coordName].delayedCount++;
      }
    });

    const totalShipments = masterShipmentsList.length || 1;

    return Object.values(coordinatorMap).map(c => {
      const totalEval = c.hits + c.missed;
      const onTimeAdherence = totalEval > 0 ? `${((c.hits / totalEval) * 100).toFixed(1)}%` : 'N/A';
      const sharePct = Math.round((c.shipmentCount / totalShipments) * 100);

      return {
        ...c,
        onTimeAdherence,
        sharePct,
      };
    }).sort((a, b) => b.shipmentCount - a.shipmentCount);
  }, [activeClients, masterShipmentsList]);

  // ---------------------------------------------------------------------------
  // 9. TODAY'S / PERIOD DISPATCHES LIST
  // ---------------------------------------------------------------------------
  const dispatchesDisplayList = useMemo(() => {
    if (periodFilteredDispatches.length > 0) {
      return periodFilteredDispatches.slice(0, 6);
    }
    // Fallback: if period has no dispatches, show top 5 active
    return activeDispatches.slice(0, 5);
  }, [periodFilteredDispatches, activeDispatches]);

  // ---------------------------------------------------------------------------
  // 10. RECENT MASTER SHIPMENTS LIST
  // ---------------------------------------------------------------------------
  const recentShipmentsList = useMemo(() => {
    if (masterShipmentsList.length > 0) {
      return masterShipmentsList.slice(0, 6);
    }
    return activeShipments.slice(0, 5);
  }, [masterShipmentsList, activeShipments]);

  // ---------------------------------------------------------------------------
  // 11. ACTION REQUIRED ITEMS (Automated alerts from shared state)
  // ---------------------------------------------------------------------------
  const actionRequiredItems = useMemo(() => {
    const items: Array<{
      id: string;
      title: string;
      subtitle: string;
      category: 'Incomplete Dispatch' | 'Delivery Delayed' | 'POD Pending' | 'POD Delayed';
      severity: 'high' | 'medium' | 'low';
      badgeText: string;
      actionLabel: string;
      onAction: () => void;
    }> = [];

    // Alert 1: Incomplete Dispatch Notifications (Forwarding -> Dispatching handoff)
    activeNotifications.forEach(notif => {
      items.push({
        id: `act-notif-${notif.id}`,
        title: `Dispatch Info Incomplete: ${notif.client}`,
        subtitle: `POD ${notif.podNumber} • ${notif.consignee} (${notif.destinationCode || notif.destination || 'NCR'}) requires truck, driver & departure info`,
        category: 'Incomplete Dispatch',
        severity: 'high',
        badgeText: 'DISPATCH REQUIRED',
        actionLabel: 'DISPATCH',
        onAction: () => onNavigate('dispatch')
      });
    });

    // Alert 2: Delivery Delayed in current dataset
    const delayedShipments = masterShipmentsList.filter((f: any) => 
      f.deliveryStatus === 'Delayed' || f.status === 'Delayed' || f.deliveryPerformance === 'MISSED'
    );
    delayedShipments.slice(0, 3).forEach((ds: any) => {
      items.push({
        id: `act-delayed-${ds.id}`,
        title: `Delivery Delayed: ${ds.client || ds.clientName}`,
        subtitle: `Ref ${ds.referenceNumber || ds.podNumber} • POD ${ds.podNumber} • ${ds.consignee} (${ds.reasonForDelay || 'Transit / weather delay'})`,
        category: 'Delivery Delayed',
        severity: 'high',
        badgeText: 'DELAYED',
        actionLabel: 'VIEW',
        onAction: () => {
          if (onSelectForwardingRecord && ds.referenceNumber) {
            onSelectForwardingRecord(ds);
          } else {
            onNavigate('forwarding_report');
          }
        }
      });
    });

    // Alert 3: POD Return Pending for delivered consignments
    const podPendingShipments = masterShipmentsList.filter((f: any) => 
      (f.deliveryStatus === 'Delivered' || f.status === 'Delivered') && f.podStatus !== 'Returned'
    );
    podPendingShipments.slice(0, 2).forEach((ps: any) => {
      items.push({
        id: `act-pod-${ps.id}`,
        title: `POD Return Pending: ${ps.client || ps.clientName}`,
        subtitle: `POD ${ps.podNumber} delivered on ${ps.actualDeliveryDate || 'recent date'}. Physical receipt pending courier transmission.`,
        category: 'POD Pending',
        severity: 'medium',
        badgeText: 'POD PENDING',
        actionLabel: 'VIEW',
        onAction: () => {
          if (onSelectForwardingRecord && ps.referenceNumber) {
            onSelectForwardingRecord(ps);
          } else {
            onNavigate('forwarding_report');
          }
        }
      });
    });

    return items;
  }, [activeNotifications, masterShipmentsList, onNavigate, onSelectForwardingRecord]);

  // Helper for status badges
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Delivered':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Delivered</span>;
      case 'In Transit':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200">In Transit</span>;
      case 'Departed':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">Departed</span>;
      case 'In Loading':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">In Loading</span>;
      case 'Pending Pickup':
      case 'Pending Delivery':
      case 'Booked':
      case 'Pending':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300">Pending</span>;
      case 'Delayed':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">Delayed</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">{status}</span>;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      
      {/* --------------------------------------------------------------------- */}
      {/* 1. HEADER GREETING & QUICK ACTIONS */}
      {/* --------------------------------------------------------------------- */}
      <div className="bg-white p-5 sm:p-6 rounded-lg border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <span>Good day, {currentUser.name}!</span>
              <span role="img" aria-label="wave">👋</span>
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
              Automated Operations Dashboard
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Real-time calculations synchronized across Daily Dispatching, Forwarding Progressive Reports, and Client Monitoring.
          </p>
        </div>

        {/* Quick Actions Bar */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {onOpenAddDispatchModal && (
            <button
              id="dashboard-btn-add-dispatch"
              onClick={onOpenAddDispatchModal}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ADD DISPATCH</span>
            </button>
          )}

          {onOpenAddClientModal && (
            <button
              id="dashboard-btn-add-client"
              onClick={onOpenAddClientModal}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded shadow-2xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ADD CLIENT</span>
            </button>
          )}

          <button
            id="dashboard-btn-view-forwarding"
            onClick={() => onNavigate('forwarding_report')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded transition-colors cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-slate-600" />
            <span>VIEW FORWARDING REPORT</span>
          </button>

          {onOpenImportModal && (
            <button
              id="dashboard-btn-import-excel"
              onClick={() => onOpenImportModal('forwarding')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded transition-colors cursor-pointer"
              title="Bulk Import Excel Records into Forwarding or Dispatching"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
              <span>IMPORT EXCEL</span>
            </button>
          )}
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* 2. DYNAMIC PERIOD FILTER TOOLBAR */}
      {/* --------------------------------------------------------------------- */}
      <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
          <Calendar className="w-4 h-4 text-blue-700" />
          <span>Dashboard Period:</span>
          <span className="text-slate-400 font-normal">|</span>
          <span className="text-[11px] font-medium text-slate-500">
            {selectedPeriod === 'ALL' && 'All available records in database'}
            {selectedPeriod === 'TODAY' && "Operations for Today (Aug 24-27, 2026)"}
            {selectedPeriod === 'WEEK' && 'Current Operational Week'}
            {selectedPeriod === 'MONTH' && 'Current Month (August 2026)'}
            {selectedPeriod === 'CUSTOM' && `Custom Range: ${customStartDate} to ${customEndDate}`}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button
              id="period-filter-all"
              onClick={() => setSelectedPeriod('ALL')}
              className={`px-3 py-1 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                selectedPeriod === 'ALL'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Time
            </button>

            <button
              id="period-filter-today"
              onClick={() => setSelectedPeriod('TODAY')}
              className={`px-3 py-1 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                selectedPeriod === 'TODAY'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Today
            </button>

            <button
              id="period-filter-week"
              onClick={() => setSelectedPeriod('WEEK')}
              className={`px-3 py-1 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                selectedPeriod === 'WEEK'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              This Week
            </button>

            <button
              id="period-filter-month"
              onClick={() => setSelectedPeriod('MONTH')}
              className={`px-3 py-1 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                selectedPeriod === 'MONTH'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              This Month
            </button>

            <button
              id="period-filter-custom"
              onClick={() => setSelectedPeriod('CUSTOM')}
              className={`px-3 py-1 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                selectedPeriod === 'CUSTOM'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Custom Range
            </button>
          </div>

          {selectedPeriod === 'CUSTOM' && (
            <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-md border border-slate-300 text-xs">
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-slate-800 text-xs font-mono"
              />
              <span className="text-slate-400 text-xs">to</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-slate-800 text-xs font-mono"
              />
            </div>
          )}
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* 3. DYNAMIC SUMMARY CARDS (All 7 Live Metrics with Click-Through) */}
      {/* --------------------------------------------------------------------- */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3.5">
        
        {/* Card 1: TOTAL SHIPMENTS */}
        <div 
          id="summary-card-total-shipments"
          onClick={() => onNavigate('clients')}
          className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs hover:border-blue-400 hover:shadow-sm transition-all flex flex-col justify-between cursor-pointer group"
          title="Click to view all shipments in Client Monitoring"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 group-hover:text-blue-700 transition-colors">
              Total Shipments
            </span>
            <div className="p-1.5 rounded bg-slate-100 text-slate-700 group-hover:bg-blue-50 group-hover:text-blue-700 transition-colors">
              <Package className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2.5">
            <span className="text-2xl font-bold text-slate-900 font-mono">
              {totalShipmentsCount}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-medium truncate flex items-center justify-between">
            <span>Shared dataset</span>
            <ChevronRight className="w-3 h-3 text-slate-400 group-hover:text-blue-600 transition-colors" />
          </div>
        </div>

        {/* Card 2: TOTAL DISPATCHES */}
        <div 
          id="summary-card-total-dispatches"
          onClick={() => onNavigate('dispatch')}
          className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs hover:border-blue-400 hover:shadow-sm transition-all flex flex-col justify-between cursor-pointer group"
          title="Click to open Daily Dispatching Monitoring"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 group-hover:text-blue-700 transition-colors">
              Total Dispatches
            </span>
            <div className="p-1.5 rounded bg-blue-50 text-blue-700 group-hover:bg-blue-100 transition-colors">
              <Truck className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2.5">
            <span className="text-2xl font-bold text-blue-700 font-mono">
              {totalDispatchesCount}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-blue-600 font-medium truncate flex items-center justify-between">
            <span>Daily Monitoring</span>
            <ChevronRight className="w-3 h-3 text-blue-400 group-hover:text-blue-700 transition-colors" />
          </div>
        </div>

        {/* Card 3: DELIVERED */}
        <div 
          id="summary-card-delivered"
          onClick={() => onNavigate('forwarding_report')}
          className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs hover:border-emerald-400 hover:shadow-sm transition-all flex flex-col justify-between cursor-pointer group"
          title="Click to view Delivered records in Forwarding Report"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 group-hover:text-emerald-700 transition-colors">
              Delivered
            </span>
            <div className="p-1.5 rounded bg-emerald-50 text-emerald-700 group-hover:bg-emerald-100 transition-colors">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2.5">
            <span className="text-2xl font-bold text-emerald-700 font-mono">
              {deliveredCount}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-emerald-700 font-medium truncate flex items-center justify-between">
            <span>{totalShipmentsCount > 0 ? `${Math.round((deliveredCount / totalShipmentsCount) * 100)}% completed` : '—'}</span>
            <ChevronRight className="w-3 h-3 text-emerald-400 group-hover:text-emerald-700 transition-colors" />
          </div>
        </div>

        {/* Card 4: PENDING */}
        <div 
          id="summary-card-pending"
          onClick={() => onNavigate('forwarding_report')}
          className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs hover:border-amber-400 hover:shadow-sm transition-all flex flex-col justify-between cursor-pointer group"
          title="Click to view Pending consignments"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 group-hover:text-amber-700 transition-colors">
              Pending
            </span>
            <div className="p-1.5 rounded bg-amber-50 text-amber-700 group-hover:bg-amber-100 transition-colors">
              <Clock className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2.5">
            <span className="text-2xl font-bold text-amber-700 font-mono">
              {pendingCount}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-amber-700 font-medium truncate flex items-center justify-between">
            <span>Awaiting prep</span>
            <ChevronRight className="w-3 h-3 text-amber-400 group-hover:text-amber-700 transition-colors" />
          </div>
        </div>

        {/* Card 5: IN TRANSIT */}
        <div 
          id="summary-card-in-transit"
          onClick={() => onNavigate('forwarding_report')}
          className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs hover:border-cyan-400 hover:shadow-sm transition-all flex flex-col justify-between cursor-pointer group"
          title="Click to view In-Transit shipments"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 group-hover:text-cyan-700 transition-colors">
              In Transit
            </span>
            <div className="p-1.5 rounded bg-cyan-50 text-cyan-700 group-hover:bg-cyan-100 transition-colors">
              <Activity className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2.5">
            <span className="text-2xl font-bold text-cyan-700 font-mono">
              {inTransitCount}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-cyan-700 font-medium truncate flex items-center justify-between">
            <span>En route</span>
            <ChevronRight className="w-3 h-3 text-cyan-400 group-hover:text-cyan-700 transition-colors" />
          </div>
        </div>

        {/* Card 6: DELAYED */}
        <div 
          id="summary-card-delayed"
          onClick={() => onNavigate('forwarding_report')}
          className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs hover:border-rose-400 hover:shadow-sm transition-all flex flex-col justify-between cursor-pointer group"
          title="Click to inspect Delayed shipments requiring attention"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 group-hover:text-rose-700 transition-colors">
              Delayed
            </span>
            <div className="p-1.5 rounded bg-rose-50 text-rose-700 group-hover:bg-rose-100 transition-colors">
              <AlertTriangle className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2.5">
            <span className="text-2xl font-bold text-rose-700 font-mono">
              {delayedCount}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-rose-700 font-medium truncate flex items-center justify-between">
            <span>{delayedCount > 0 ? 'Requires action' : 'Zero delays'}</span>
            <ChevronRight className="w-3 h-3 text-rose-400 group-hover:text-rose-700 transition-colors" />
          </div>
        </div>

        {/* Card 7: POD PENDING */}
        <div 
          id="summary-card-pod-pending"
          onClick={() => onNavigate('forwarding_report')}
          className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs hover:border-purple-400 hover:shadow-sm transition-all flex flex-col justify-between cursor-pointer group col-span-2 sm:col-span-1"
          title="Click to track pending POD receipts"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 group-hover:text-purple-700 transition-colors">
              POD Pending
            </span>
            <div className="p-1.5 rounded bg-purple-50 text-purple-700 group-hover:bg-purple-100 transition-colors">
              <FileCheck className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2.5">
            <span className="text-2xl font-bold text-purple-700 font-mono">
              {podPendingCount}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-purple-700 font-medium truncate flex items-center justify-between">
            <span>Awaiting hardcopy</span>
            <ChevronRight className="w-3 h-3 text-purple-400 group-hover:text-purple-700 transition-colors" />
          </div>
        </div>

      </div>

      {/* --------------------------------------------------------------------- */}
      {/* 4. DEDICATED DELIVERY OVERVIEW & PERFORMANCE SECTION */}
      {/* --------------------------------------------------------------------- */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-5 space-y-4">
        
        {/* Header with KPI highlights */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded bg-blue-50 text-blue-700">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <span>Delivery Overview & Performance</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  Dynamic Calculation
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                Calculated dynamically from shared operational records for the selected period ({deliveryMetrics.totalDeliveries} total records)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded bg-slate-50 border border-slate-200 text-xs">
              <span className="text-slate-500">Completed Deliveries:</span>
              <span className="font-mono font-bold text-slate-800">{deliveryMetrics.totalCompleted}</span>
            </div>
            <button 
              onClick={() => onNavigate('forwarding_report')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>View Source Records</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 8 Connected Overview Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          
          {/* 1. Total Deliveries */}
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Deliveries</span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-xl font-bold font-mono text-slate-900">{deliveryMetrics.totalDeliveries}</span>
              <Package className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <span className="text-[10px] text-slate-400 mt-1">Active period records</span>
          </div>

          {/* 2. Delivered */}
          <div className="p-3 rounded-lg bg-emerald-50/50 border border-emerald-100 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider">Delivered</span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-xl font-bold font-mono text-emerald-700">{deliveryMetrics.delivered}</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            </div>
            <span className="text-[10px] text-emerald-600 mt-1">{deliveryMetrics.deliveredPct}% of total</span>
          </div>

          {/* 3. Pending */}
          <div className="p-3 rounded-lg bg-amber-50/50 border border-amber-100 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-amber-800 uppercase tracking-wider">Pending</span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-xl font-bold font-mono text-amber-700">{deliveryMetrics.pending}</span>
              <Clock className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <span className="text-[10px] text-amber-600 mt-1">{deliveryMetrics.pendingPct}% of total</span>
          </div>

          {/* 4. In Transit */}
          <div className="p-3 rounded-lg bg-cyan-50/50 border border-cyan-100 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-cyan-800 uppercase tracking-wider">In Transit</span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-xl font-bold font-mono text-cyan-700">{deliveryMetrics.inTransit}</span>
              <Activity className="w-3.5 h-3.5 text-cyan-500" />
            </div>
            <span className="text-[10px] text-cyan-600 mt-1">{deliveryMetrics.inTransitPct}% of total</span>
          </div>

          {/* 5. Delayed */}
          <div className="p-3 rounded-lg bg-rose-50/50 border border-rose-100 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-rose-800 uppercase tracking-wider">Delayed</span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-xl font-bold font-mono text-rose-700">{deliveryMetrics.delayed}</span>
              <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
            </div>
            <span className="text-[10px] text-rose-600 mt-1">{deliveryMetrics.delayedPct}% of total</span>
          </div>

          {/* 6. On-Time / HIT */}
          <div className="p-3 rounded-lg bg-emerald-50/80 border border-emerald-200 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-emerald-900 uppercase tracking-wider">On-Time (HIT)</span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-xl font-bold font-mono text-emerald-800">{deliveryMetrics.onTimeCount}</span>
              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <span className="text-[10px] text-emerald-700 mt-1">TAT ≤ Lead Time</span>
          </div>

          {/* 7. Delayed / MISSED */}
          <div className="p-3 rounded-lg bg-rose-50/80 border border-rose-200 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-rose-900 uppercase tracking-wider">Delayed (MISSED)</span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-xl font-bold font-mono text-rose-800">{deliveryMetrics.delayedOutcomeCount}</span>
              <XCircle className="w-3.5 h-3.5 text-rose-600" />
            </div>
            <span className="text-[10px] text-rose-700 mt-1">TAT &gt; Lead Time</span>
          </div>

          {/* 8. Delivery Performance % */}
          <div className="p-3 rounded-lg bg-blue-50/80 border border-blue-200 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-blue-900 uppercase tracking-wider">Performance %</span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-xl font-bold font-mono text-blue-800">
                {deliveryMetrics.deliveryPerformancePercentage !== null 
                  ? `${deliveryMetrics.deliveryPerformancePercentage}%` 
                  : 'N/A'}
              </span>
              <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
            </div>
            <span className="text-[10px] text-blue-700 mt-1">On-Time ÷ Completed</span>
          </div>
        </div>

        {/* Visual Multi-Segment Status Distribution Bar */}
        <div className="pt-2 space-y-1.5">
          <div className="flex justify-between items-center text-xs text-slate-600 flex-wrap gap-2">
            <span className="font-medium">Operational Status Distribution</span>
            <div className="flex items-center gap-3 text-[11px] font-semibold">
              <span className="text-emerald-700 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Delivered: {deliveryMetrics.delivered} ({deliveryMetrics.deliveredPct}%)</span>
              </span>
              <span className="text-cyan-700 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-cyan-500" />
                <span>In Transit: {deliveryMetrics.inTransit} ({deliveryMetrics.inTransitPct}%)</span>
              </span>
              <span className="text-amber-700 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span>Pending: {deliveryMetrics.pending} ({deliveryMetrics.pendingPct}%)</span>
              </span>
              {deliveryMetrics.delayed > 0 && (
                <span className="text-rose-700 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  <span>Delayed: {deliveryMetrics.delayed} ({deliveryMetrics.delayedPct}%)</span>
                </span>
              )}
            </div>
          </div>

          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
            {deliveryMetrics.totalDeliveries > 0 ? (
              <>
                <div 
                  style={{ width: `${deliveryMetrics.deliveredPct}%` }} 
                  className="bg-emerald-500 h-full transition-all duration-500" 
                  title={`Delivered: ${deliveryMetrics.deliveredPct}%`} 
                />
                <div 
                  style={{ width: `${deliveryMetrics.inTransitPct}%` }} 
                  className="bg-cyan-500 h-full transition-all duration-500" 
                  title={`In Transit: ${deliveryMetrics.inTransitPct}%`} 
                />
                <div 
                  style={{ width: `${deliveryMetrics.pendingPct}%` }} 
                  className="bg-amber-400 h-full transition-all duration-500" 
                  title={`Pending: ${deliveryMetrics.pendingPct}%`} 
                />
                <div 
                  style={{ width: `${deliveryMetrics.delayedPct}%` }} 
                  className="bg-rose-500 h-full transition-all duration-500" 
                  title={`Delayed: ${deliveryMetrics.delayedPct}%`} 
                />
              </>
            ) : (
              <div className="bg-slate-200 w-full h-full flex items-center justify-center text-[10px] text-slate-500 font-medium">
                No delivery data available for this period
              </div>
            )}
          </div>
        </div>

        {/* On-Time vs Delayed Visual Comparison Ratio */}
        <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-4">
            <span className="font-bold text-slate-700">Delivery SLA Outcome:</span>
            <div className="flex items-center gap-3">
              <span className="text-emerald-800 font-semibold flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>On-Time: {deliveryMetrics.onTimeCount}</span>
              </span>
              <span className="text-rose-800 font-semibold flex items-center gap-1">
                <XCircle className="w-3.5 h-3.5 text-rose-600" />
                <span>Delayed: {deliveryMetrics.delayedOutcomeCount}</span>
              </span>
              <span className="text-slate-500">
                (Completed: {deliveryMetrics.totalCompleted})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-500">On-Time Performance Rate:</span>
            <span className="font-bold font-mono text-sm text-blue-700">
              {deliveryMetrics.deliveryPerformancePercentage !== null 
                ? `${deliveryMetrics.deliveryPerformancePercentage}%` 
                : 'N/A (No completed data)'}
            </span>
          </div>
        </div>

      </div>

      {/* --------------------------------------------------------------------- */}
      {/* 5. POD MONITORING, DISPATCH PERFORMANCE & ACTION REQUIRED */}
      {/* --------------------------------------------------------------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Box 1: POD MONITORING */}
        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-bold text-slate-900">POD Monitoring</h2>
                <p className="text-xs text-slate-500">Proof of Delivery tracking & turnaround adherence</p>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-purple-700 font-bold bg-purple-50 px-2 py-0.5 rounded border border-purple-200 font-mono">
                <FileCheck className="w-3.5 h-3.5" />
                <span>
                  {podMetrics.podPerformancePercentage !== null 
                    ? `${podMetrics.podPerformancePercentage}% HIT` 
                    : 'N/A'}
                </span>
              </div>
            </div>

            {/* POD Metric Breakdown */}
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2.5 rounded bg-emerald-50/70 border border-emerald-100">
                <div className="font-bold text-emerald-800 font-mono text-base">{podMetrics.returned}</div>
                <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">POD Returned</div>
              </div>
              <div className="p-2.5 rounded bg-purple-50/70 border border-purple-100">
                <div className="font-bold text-purple-800 font-mono text-base">{podMetrics.pending}</div>
                <div className="text-[11px] text-purple-700 font-semibold mt-0.5">POD Pending</div>
              </div>
              <div className="p-2.5 rounded bg-amber-50/70 border border-amber-100">
                <div className="font-bold text-amber-800 font-mono text-base">{podMetrics.delayed}</div>
                <div className="text-[11px] text-amber-700 font-semibold mt-0.5">POD Delayed</div>
              </div>
            </div>

            {/* Visual POD Distribution Bar */}
            <div className="mt-4 space-y-1.5">
              <div className="flex justify-between text-xs text-slate-600">
                <span className="font-medium">POD Return Fulfillment</span>
                <span className="font-bold font-mono text-slate-900">{podMetrics.returnedPct}% Returned</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
                <div 
                  style={{ width: `${podMetrics.returnedPct}%` }} 
                  className="bg-emerald-500 h-full transition-all duration-500" 
                  title={`Returned: ${podMetrics.returnedPct}%`} 
                />
                <div 
                  style={{ width: `${podMetrics.pendingPct}%` }} 
                  className="bg-purple-400 h-full transition-all duration-500" 
                  title={`Pending: ${podMetrics.pendingPct}%`} 
                />
                <div 
                  style={{ width: `${podMetrics.delayedPct}%` }} 
                  className="bg-amber-400 h-full transition-all duration-500" 
                  title={`Delayed: ${podMetrics.delayedPct}%`} 
                />
              </div>
            </div>

            {/* POD Performance & Operational Details */}
            <div className="mt-4 pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">POD Performance % (On-Time Returns):</span>
                <span className="font-bold text-purple-800 font-mono">
                  {podMetrics.podPerformancePercentage !== null 
                    ? `${podMetrics.podPerformancePercentage}%` 
                    : 'N/A'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Evaluated POD Turnarounds:</span>
                <span className="font-bold text-slate-800 font-mono">{podMetrics.totalCompletedPod} records</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Physical Hardcopies Verified:</span>
                <span className="font-bold text-emerald-700 font-mono">{podMetrics.returned} receipts</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Target Turnaround: <strong>3-5 Days</strong></span>
            <button 
              onClick={() => onNavigate('forwarding_report')}
              className="text-blue-700 hover:text-blue-900 font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Manage PODs</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Box 2: DISPATCH PERFORMANCE SUMMARY */}
        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Dispatch Performance</h2>
                <p className="text-xs text-slate-500">Daily Dispatching fleet & terminal departures</p>
              </div>
              <div className="flex items-center gap-1 text-xs text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded border border-blue-200 font-mono">
                <Truck className="w-3.5 h-3.5" />
                <span>
                  {dispatchPerformance.completionRate !== null
                    ? `${dispatchPerformance.completionRate}% Done`
                    : 'N/A'}
                </span>
              </div>
            </div>

            {/* Dispatch Breakdown Cards */}
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2.5 rounded bg-blue-50/70 border border-blue-100">
                <div className="font-bold text-blue-800 font-mono text-base">{dispatchPerformance.total}</div>
                <div className="text-[11px] text-blue-700 font-semibold mt-0.5">Total Runs</div>
              </div>
              <div className="p-2.5 rounded bg-emerald-50/70 border border-emerald-100">
                <div className="font-bold text-emerald-800 font-mono text-base">{dispatchPerformance.completed}</div>
                <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">Departed/Done</div>
              </div>
              <div className="p-2.5 rounded bg-amber-50/70 border border-amber-100">
                <div className="font-bold text-amber-800 font-mono text-base">{dispatchPerformance.pendingTotal}</div>
                <div className="text-[11px] text-amber-700 font-semibold mt-0.5">In Loading/Prep</div>
              </div>
            </div>

            {/* Detailed Dispatch Metrics List */}
            <div className="mt-4 space-y-2 text-xs text-slate-600 pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Departed / In Transit:</span>
                <span className="font-bold text-slate-800 font-mono">{dispatchPerformance.inTransit} runs</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Loading Bay Activity:</span>
                <span className="font-bold text-amber-700 font-mono">{dispatchPerformance.inLoading} loading</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Dispatch Delays / Issues:</span>
                <span className={`font-bold font-mono ${dispatchPerformance.delayed > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                  {dispatchPerformance.delayed} delayed
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Terminal Dispatch Operations</span>
            <button 
              onClick={() => onNavigate('dispatch')}
              className="text-blue-700 hover:text-blue-900 font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Daily Dispatch View</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Box 3: ACTION REQUIRED / NOTIFICATIONS */}
        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">Action Required</h2>
                {actionRequiredItems.length > 0 && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                    {actionRequiredItems.length} Urgent
                  </span>
                )}
              </div>
              <BellRing className="w-4 h-4 text-slate-400" />
            </div>

            {/* Action Items List */}
            <div className="mt-3 space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
              {actionRequiredItems.length > 0 ? (
                actionRequiredItems.map((item) => (
                  <div 
                    key={item.id}
                    className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-slate-100/70 transition-colors flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          item.category === 'Incomplete Dispatch' 
                            ? 'bg-amber-100 text-amber-900 border border-amber-200'
                            : item.category === 'Delivery Delayed'
                            ? 'bg-rose-100 text-rose-900 border border-rose-200'
                            : 'bg-purple-100 text-purple-900 border border-purple-200'
                        }`}>
                          {item.badgeText}
                        </span>
                        <h3 className="text-xs font-bold text-slate-900 truncate">
                          {item.title}
                        </h3>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                        {item.subtitle}
                      </p>
                    </div>

                    <button
                      onClick={item.onAction}
                      className="px-2.5 py-1 text-xs font-bold text-blue-700 bg-white hover:bg-blue-50 border border-slate-300 hover:border-blue-300 rounded shrink-0 shadow-2xs transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <span>{item.actionLabel}</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-xs text-slate-500 rounded-lg border border-dashed border-slate-200 bg-slate-50">
                  <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
                  <p className="font-semibold text-slate-700">All Operations Clear</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">No overdue dispatches, delays, or pending SLA interventions.</p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Automated operational monitoring</span>
            <button 
              onClick={() => onNavigate('dispatch')}
              className="text-blue-700 hover:text-blue-900 font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <span>View Dispatches</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>

      {/* --------------------------------------------------------------------- */}
      {/* 6. OPERATIONAL INSIGHTS: SHIPMENTS BY CLIENT & COORDINATOR */}
      {/* --------------------------------------------------------------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Section: SHIPMENTS BY CLIENT */}
        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-700" />
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Shipments by Client</h2>
                  <p className="text-xs text-slate-500">Total shipment volume and SLA rate per client account</p>
                </div>
              </div>
              <button
                onClick={() => onNavigate('clients')}
                className="text-xs font-semibold text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Client Monitoring</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Client List with Interactive Click-Through */}
            <div className="mt-4 space-y-3 max-h-[300px] overflow-y-auto pr-1">
              {shipmentsByClientList.length > 0 ? (
                shipmentsByClientList.map((client) => (
                  <div
                    key={client.id}
                    onClick={() => onSelectClientFromDashboard(client.name)}
                    className="p-2.5 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition-all cursor-pointer group"
                    title={`Click to filter shipments for ${client.name}`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 group-hover:text-blue-700 truncate">
                            {client.name}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500 px-1.5 py-0.2 bg-slate-100 rounded border border-slate-200 shrink-0">
                            {client.code}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 mt-0.5 block truncate">
                          Coord: {client.assignedCoordinator}
                        </span>
                      </div>

                      <div className="text-right shrink-0 ml-3">
                        <span className="font-mono font-bold text-sm text-slate-900 block">
                          {client.shipmentCount} {client.shipmentCount === 1 ? 'shipment' : 'shipments'}
                        </span>
                        <span className="text-[10px] text-emerald-700 font-semibold font-mono">
                          SLA: {client.onTimeRateStr}
                        </span>
                      </div>
                    </div>

                    {/* Progress distribution bar */}
                    <div className="mt-2 w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-blue-600 h-full rounded-full transition-all duration-500 group-hover:bg-blue-700" 
                        style={{ width: `${Math.min(100, client.sharePercentage)}%` }} 
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-xs text-slate-500 rounded-lg border border-dashed border-slate-200 bg-slate-50">
                  No client records available for this period
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Total Active Accounts: <strong>{activeClients.length}</strong></span>
            <span className="text-blue-700 font-medium">Click client to view shipments</span>
          </div>
        </div>

        {/* Section: SHIPMENTS BY COORDINATOR */}
        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-700" />
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Shipments by Coordinator</h2>
                  <p className="text-xs text-slate-500">Account coordinator operational load and fulfillment</p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-purple-800 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                {coordinatorInsightsList.length} Coordinators
              </span>
            </div>

            {/* Coordinator List */}
            <div className="mt-4 space-y-3 max-h-[300px] overflow-y-auto pr-1">
              {coordinatorInsightsList.length > 0 ? (
                coordinatorInsightsList.map((coord, idx) => (
                  <div
                    key={`coord-${idx}-${coord.name}`}
                    className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 hover:bg-slate-100/60 transition-colors"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-slate-900 block">
                          {coord.name}
                        </span>
                        <span className="text-[11px] text-slate-500 mt-0.5 block">
                          {coord.clientsCount} assigned {coord.clientsCount === 1 ? 'client' : 'clients'}
                        </span>
                      </div>

                      <div className="text-right">
                        <span className="font-mono font-bold text-sm text-purple-800 block">
                          {coord.shipmentCount} shipments
                        </span>
                        <span className="text-[10px] text-slate-600 font-medium">
                          Adherence: <strong className="text-emerald-700 font-mono">{coord.onTimeAdherence}</strong>
                        </span>
                      </div>
                    </div>

                    <div className="mt-2.5 grid grid-cols-3 gap-2 text-center text-[11px]">
                      <div className="p-1 rounded bg-emerald-50 border border-emerald-100 text-emerald-800 font-semibold">
                        {coord.deliveredCount} Delivered
                      </div>
                      <div className="p-1 rounded bg-cyan-50 border border-cyan-100 text-cyan-800 font-semibold">
                        {coord.inTransitCount} In Transit
                      </div>
                      <div className="p-1 rounded bg-rose-50 border border-rose-100 text-rose-800 font-semibold">
                        {coord.delayedCount} Delayed
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-xs text-slate-500 rounded-lg border border-dashed border-slate-200 bg-slate-50">
                  No coordinator data available for this period
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Derived from Client → Coordinator mappings</span>
            <button
              onClick={() => onNavigate('client_management')}
              className="text-blue-700 hover:text-blue-900 font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Manage Coordinators</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>

      {/* --------------------------------------------------------------------- */}
      {/* 7. TODAY'S / PERIOD DISPATCHES TABLE */}
      {/* --------------------------------------------------------------------- */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/50">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">Today&apos;s Dispatches</h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                {periodFilteredDispatches.length} Active Run{periodFilteredDispatches.length === 1 ? '' : 's'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Live fleet departures, loading bay activities, and consignee deliveries for the selected period
            </p>
          </div>
          <button
            id="btn-view-all-dispatches"
            onClick={() => onNavigate('dispatch')}
            className="text-xs text-blue-700 hover:text-blue-900 font-bold inline-flex items-center gap-1 cursor-pointer px-3 py-1.5 bg-blue-50/80 hover:bg-blue-100 rounded border border-blue-200 transition-colors"
          >
            <span>VIEW ALL DISPATCHES ({activeDispatches.length})</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-100/80 text-slate-600 text-[11px] font-bold uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4">Planned Delivery</th>
                <th className="py-2.5 px-4">Delivery Date</th>
                <th className="py-2.5 px-4">Client</th>
                <th className="py-2.5 px-4">Consignee</th>
                <th className="py-2.5 px-4">POD Number</th>
                <th className="py-2.5 px-4">Destination</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {dispatchesDisplayList.length > 0 ? (
                dispatchesDisplayList.map((dispatch) => (
                  <tr 
                    key={dispatch.id} 
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    onClick={() => onSelectDispatch(dispatch)}
                  >
                    <td className="py-3 px-4 font-mono text-slate-600">
                      {dispatch.plannedDeliveryDate || '—'}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-800 font-medium">
                      {dispatch.deliveryDate || '—'}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectClientFromDashboard(dispatch.clientName);
                        }}
                        className="hover:underline text-left text-slate-900 hover:text-blue-700 font-semibold"
                      >
                        {dispatch.clientName}
                      </button>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800 max-w-[180px] truncate" title={dispatch.consignee}>
                      {dispatch.consignee}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-blue-700">
                      {dispatch.podNumber}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-[200px] truncate" title={dispatch.destination}>
                      {dispatch.destination}
                    </td>
                    <td className="py-3 px-4">
                      {getStatusBadge(dispatch.status)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectDispatch(dispatch);
                        }}
                        className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:text-blue-700 hover:bg-blue-50 rounded border border-slate-300 transition-colors inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs text-slate-500 bg-slate-50/50">
                    No dispatches for this period
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* 8. RECENT MASTER SHIPMENTS TABLE */}
      {/* --------------------------------------------------------------------- */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/50">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">Recent Master Shipments</h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                Shared Master List
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Latest client consignments and freight forward movements across the nationwide distribution network
            </p>
          </div>
          <button
            id="btn-view-all-shipments"
            onClick={() => onNavigate('clients')}
            className="text-xs text-blue-700 hover:text-blue-900 font-bold inline-flex items-center gap-1 cursor-pointer px-3 py-1.5 bg-blue-50/80 hover:bg-blue-100 rounded border border-blue-200 transition-colors"
          >
            <span>VIEW ALL SHIPMENTS ({activeShipments.length})</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-100/80 text-slate-600 text-[11px] font-bold uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4">Client</th>
                <th className="py-2.5 px-4">Consignee</th>
                <th className="py-2.5 px-4">Destination</th>
                <th className="py-2.5 px-4">POD Number</th>
                <th className="py-2.5 px-4">Dispatch Date</th>
                <th className="py-2.5 px-4">Delivery Status</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {recentShipmentsList.length > 0 ? (
                recentShipmentsList.map((shipment: any) => (
                  <tr 
                    key={shipment.id} 
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    onClick={() => {
                      if (shipment.referenceNumber && onSelectForwardingRecord) {
                        onSelectForwardingRecord(shipment);
                      } else {
                        onSelectShipment(shipment);
                      }
                    }}
                  >
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectClientFromDashboard(shipment.client || shipment.clientName);
                        }}
                        className="hover:underline text-left text-slate-900 hover:text-blue-700 font-semibold"
                      >
                        {shipment.client || shipment.clientName}
                      </button>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800 max-w-[180px] truncate" title={shipment.consignee}>
                      {shipment.consignee}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-[200px] truncate" title={shipment.destination}>
                      {shipment.destination}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-blue-700">
                      {shipment.podNumber}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">
                      {shipment.actualDispatchDate || shipment.actualDeparture || shipment.bookedDate || '—'}
                    </td>
                    <td className="py-3 px-4">
                      {getStatusBadge(shipment.deliveryStatus || shipment.status)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (shipment.referenceNumber && onSelectForwardingRecord) {
                            onSelectForwardingRecord(shipment);
                          } else {
                            onSelectShipment(shipment);
                          }
                        }}
                        className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:text-blue-700 hover:bg-blue-50 rounded border border-slate-300 transition-colors inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-slate-500 bg-slate-50/50">
                    No shipments available for this period
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
