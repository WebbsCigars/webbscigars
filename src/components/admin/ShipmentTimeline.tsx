import React from 'react';
import {
  Package, Truck, CheckCircle, Clock, Tag, AlertTriangle,
  MapPin, Mail, Navigation
} from 'lucide-react';

export interface ShipmentEvent {
  id: string;
  order_id: string;
  status: string;
  carrier?: string;
  tracking_number?: string;
  notes?: string;
  location?: string;
  email_sent: boolean;
  created_by: string;
  created_at: string;
}

const EVENT_CONFIG: Record<string, {
  icon: React.ReactNode;
  label: string;
  color: string;
  bgColor: string;
  borderColor: string;
  lineColor: string;
}> = {
  processing: {
    icon: <Clock size={14} />,
    label: 'Processing',
    color: 'text-yellow-400',
    bgColor: 'bg-yellow-500/20',
    borderColor: 'border-yellow-500/30',
    lineColor: 'bg-yellow-500/30',
  },
  label_created: {
    icon: <Tag size={14} />,
    label: 'Label Created',
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/20',
    borderColor: 'border-blue-500/30',
    lineColor: 'bg-blue-500/30',
  },
  shipped: {
    icon: <Truck size={14} />,
    label: 'Shipped',
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/20',
    borderColor: 'border-purple-500/30',
    lineColor: 'bg-purple-500/30',
  },
  in_transit: {
    icon: <Navigation size={14} />,
    label: 'In Transit',
    color: 'text-indigo-400',
    bgColor: 'bg-indigo-500/20',
    borderColor: 'border-indigo-500/30',
    lineColor: 'bg-indigo-500/30',
  },
  out_for_delivery: {
    icon: <MapPin size={14} />,
    label: 'Out for Delivery',
    color: 'text-cyan-400',
    bgColor: 'bg-cyan-500/20',
    borderColor: 'border-cyan-500/30',
    lineColor: 'bg-cyan-500/30',
  },
  delivered: {
    icon: <CheckCircle size={14} />,
    label: 'Delivered',
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/20',
    borderColor: 'border-emerald-500/30',
    lineColor: 'bg-emerald-500/30',
  },
  exception: {
    icon: <AlertTriangle size={14} />,
    label: 'Exception',
    color: 'text-red-400',
    bgColor: 'bg-red-500/20',
    borderColor: 'border-red-500/30',
    lineColor: 'bg-red-500/30',
  },
};

function formatEventDate(dateStr: string) {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  let relative = '';
  if (diffMins < 1) relative = 'Just now';
  else if (diffMins < 60) relative = `${diffMins}m ago`;
  else if (diffHours < 24) relative = `${diffHours}h ago`;
  else if (diffDays < 7) relative = `${diffDays}d ago`;
  else relative = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  const full = d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return { relative, full };
}

interface ShipmentTimelineProps {
  events: ShipmentEvent[];
  orderCreatedAt?: string;
  compact?: boolean;
}

export default function ShipmentTimeline({ events, orderCreatedAt, compact = false }: ShipmentTimelineProps) {
  // Build full timeline including order creation
  const timelineItems: Array<{
    type: 'order_placed' | 'event';
    event?: ShipmentEvent;
    date: string;
  }> = [];

  if (orderCreatedAt) {
    timelineItems.push({ type: 'order_placed', date: orderCreatedAt });
  }

  events
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .forEach(event => {
      timelineItems.push({ type: 'event', event, date: event.created_at });
    });

  if (timelineItems.length === 0) {
    return (
      <div className="text-center py-6">
        <Package size={24} className="text-[#3E2723] mx-auto mb-2" />
        <p className="text-[#5A4A3A] font-serif text-xs">No fulfillment events yet</p>
      </div>
    );
  }

  return (
    <div className="relative">
      {timelineItems.map((item, idx) => {
        const isLast = idx === timelineItems.length - 1;
        const isOrderPlaced = item.type === 'order_placed';
        const event = item.event;
        const config = event
          ? EVENT_CONFIG[event.status] || EVENT_CONFIG.processing
          : {
              icon: <Package size={14} />,
              label: 'Order Placed',
              color: 'text-[#C9A961]',
              bgColor: 'bg-[#C9A961]/20',
              borderColor: 'border-[#C9A961]/30',
              lineColor: 'bg-[#C9A961]/30',
            };

        const { relative, full } = formatEventDate(item.date);

        return (
          <div key={isOrderPlaced ? 'order-placed' : event!.id} className="relative flex gap-3">
            {/* Timeline line */}
            {!isLast && (
              <div
                className={`absolute left-[13px] top-[28px] w-[2px] ${config.lineColor}`}
                style={{ height: compact ? '28px' : '100%', minHeight: compact ? '28px' : '40px' }}
              />
            )}

            {/* Icon */}
            <div
              className={`relative z-10 w-7 h-7 rounded-full ${config.bgColor} border ${config.borderColor} flex items-center justify-center flex-shrink-0 ${config.color}`}
            >
              {config.icon}
            </div>

            {/* Content */}
            <div className={`flex-1 ${compact ? 'pb-3' : 'pb-5'} min-w-0`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className={`font-serif text-sm font-semibold ${config.color}`}>
                    {config.label}
                  </p>
                  {!compact && (
                    <>
                      {event?.tracking_number && (
                        <p className="text-[#8B7355] font-mono text-[10px] mt-0.5">
                          {event.carrier && <span className="text-[#5A4A3A]">{event.carrier}: </span>}
                          {event.tracking_number}
                        </p>
                      )}
                      {event?.location && (
                        <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5 flex items-center gap-1">
                          <MapPin size={9} /> {event.location}
                        </p>
                      )}
                      {event?.notes && (
                        <p className="text-[#8B7355] font-serif text-xs mt-1 bg-[#0D0D0D] rounded px-2 py-1.5 border border-[#3E2723]/20">
                          {event.notes}
                        </p>
                      )}
                      {event?.email_sent && (
                        <p className="text-emerald-500/70 font-serif text-[10px] mt-1 flex items-center gap-1">
                          <Mail size={9} /> Customer notified
                        </p>
                      )}
                    </>
                  )}
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-[#8B7355] font-serif text-[10px]" title={full}>
                    {relative}
                  </p>
                  {!compact && (
                    <p className="text-[#3E2723] font-serif text-[9px] mt-0.5">
                      {new Date(item.date).toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Progress Bar Component ─────────────────────────────────────────
const PROGRESS_STEPS = [
  { key: 'paid', label: 'Paid', icon: <Package size={12} /> },
  { key: 'shipped', label: 'Shipped', icon: <Truck size={12} /> },
  { key: 'delivered', label: 'Delivered', icon: <CheckCircle size={12} /> },
];

export function ShipmentProgressBar({ currentStatus }: { currentStatus: string }) {
  const statusOrder = ['pending', 'paid', 'processing', 'label_created', 'shipped', 'in_transit', 'out_for_delivery', 'delivered'];
  const currentIdx = statusOrder.indexOf(currentStatus);

  const getStepState = (stepKey: string) => {
    const stepIdx = statusOrder.indexOf(stepKey);
    if (currentIdx >= stepIdx) return 'complete';
    if (currentIdx === stepIdx - 1) return 'current';
    return 'upcoming';
  };

  return (
    <div className="flex items-center w-full">
      {PROGRESS_STEPS.map((step, idx) => {
        const state = getStepState(step.key);
        const isComplete = state === 'complete';
        const isCurrent = state === 'current';

        return (
          <React.Fragment key={step.key}>
            <div className="flex flex-col items-center gap-1">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                  isComplete
                    ? 'bg-[#C9A961] text-[#0D0D0D]'
                    : isCurrent
                    ? 'bg-[#C9A961]/20 text-[#C9A961] border-2 border-[#C9A961] animate-pulse'
                    : 'bg-[#1A1A1A] text-[#3E2723] border border-[#3E2723]'
                }`}
              >
                {step.icon}
              </div>
              <span
                className={`font-serif text-[9px] tracking-[0.15em] uppercase ${
                  isComplete ? 'text-[#C9A961]' : isCurrent ? 'text-[#C9A961]/70' : 'text-[#3E2723]'
                }`}
              >
                {step.label}
              </span>
            </div>
            {idx < PROGRESS_STEPS.length - 1 && (
              <div className="flex-1 mx-2">
                <div
                  className={`h-[2px] rounded-full transition-all ${
                    isComplete && getStepState(PROGRESS_STEPS[idx + 1].key) !== 'upcoming'
                      ? 'bg-[#C9A961]'
                      : 'bg-[#3E2723]/50'
                  }`}
                />
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
