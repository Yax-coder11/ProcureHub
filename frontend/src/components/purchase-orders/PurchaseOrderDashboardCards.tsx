import * as React from 'react';
import { ClipboardList, Hourglass, CheckCircle2, Truck, IndianRupee, TrendingUp, TrendingDown } from 'lucide-react';
import { Card } from '../ui/card';
import { Skeleton } from '../ui/skeleton';

interface DashboardCardsProps {
  isLoading: boolean;
  stats?: {
    totalCount: number;
    totalCountTrend: number;
    pendingCount: number;
    pendingCountTrend: number;
    approvedCount: number;
    approvedCountTrend: number;
    deliveredCount: number;
    deliveredCountTrend: number;
    totalValue: number;
    totalValueTrend: number;
  };
}

export function PurchaseOrderDashboardCards({ isLoading, stats }: DashboardCardsProps) {
  const theme = typeof window !== 'undefined' ? localStorage.getItem('po_dashboard_theme') || 'light' : 'light';

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const cardsData = [
    {
      title: 'Total Purchase Orders',
      value: stats?.totalCount,
      trend: stats?.totalCountTrend || 0,
      icon: ClipboardList,
      bgLight: 'rgba(124, 58, 237, 0.06)',
      bgDark: 'rgba(124, 58, 237, 0.15)',
      colorLight: '#7c3aed',
      colorDark: '#a78bfa',
      description: 'Total orders initialized',
    },
    {
      title: 'Pending Approvals',
      value: stats?.pendingCount,
      trend: stats?.pendingCountTrend || 0,
      icon: Hourglass,
      bgLight: 'rgba(217, 119, 6, 0.06)',
      bgDark: 'rgba(217, 119, 6, 0.15)',
      colorLight: '#d97706',
      colorDark: '#fbbf24',
      description: 'Awaiting manager approval',
    },
    {
      title: 'Approved Orders',
      value: stats?.approvedCount,
      trend: stats?.approvedCountTrend || 0,
      icon: CheckCircle2,
      bgLight: 'rgba(37, 99, 235, 0.06)',
      bgDark: 'rgba(37, 99, 235, 0.15)',
      colorLight: '#2563eb',
      colorDark: '#60a5fa',
      description: 'Approved & sent orders',
    },
    {
      title: 'Delivered Commitment',
      value: stats?.deliveredCount,
      trend: stats?.deliveredCountTrend || 0,
      icon: Truck,
      bgLight: 'rgba(5, 150, 105, 0.06)',
      bgDark: 'rgba(5, 150, 105, 0.15)',
      colorLight: '#059669',
      colorDark: '#34d399',
      description: 'Shipped & fulfilled orders',
    },
    {
      title: 'Total Order Value',
      value: stats?.totalValue ? formatCurrency(stats.totalValue) : undefined,
      trend: stats?.totalValueTrend || 0,
      icon: IndianRupee,
      bgLight: 'rgba(139, 92, 246, 0.06)',
      bgDark: 'rgba(139, 92, 246, 0.15)',
      colorLight: '#8b5cf6',
      colorDark: '#c084fc',
      description: 'Excluding cancelled orders',
    },
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
        {Array.from({ length: 5 }).map((_, idx) => (
          <Card key={idx} className="p-5 flex flex-col space-y-3 dark:bg-slate-900 dark:border-slate-800">
            <Skeleton className="h-4 w-28 dark:bg-slate-800" />
            <Skeleton className="h-8 w-20 dark:bg-slate-800" />
            <Skeleton className="h-3 w-32 dark:bg-slate-800" />
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
      {cardsData.map((card, idx) => {
        const Icon = card.icon;
        const isTrendPositive = card.trend >= 0;
        return (
          <Card
            key={idx}
            className="p-5 rounded-xl border transition-all duration-300 transform hover:-translate-y-1 hover:shadow-md bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
          >
            <div className="flex justify-between items-start">
              <span 
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: '#475569' }}
              >
                {card.title}
              </span>
              <div 
                className="p-1.5 rounded-lg flex items-center justify-center"
                style={{
                  backgroundColor: theme === 'dark' ? card.bgDark : card.bgLight,
                  color: theme === 'dark' ? card.colorDark : card.colorLight
                }}
              >
                <Icon className="h-4 w-4" />
              </div>
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span 
                className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
                style={{ color: theme === 'dark' ? '#F1F5F9' : '#0F172A' }}
              >
                {card.value !== undefined ? card.value : '0'}
              </span>
            </div>

            <div className="mt-2 flex items-center justify-between text-xs">
              <div className={`flex items-center font-semibold ${isTrendPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-455'}`}>
                {isTrendPositive ? (
                  <TrendingUp className="h-3.5 w-3.5 mr-1" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5 mr-1" />
                )}
                <span>{Math.abs(card.trend)}%</span>
              </div>
              <span className="text-[11px]" style={{ color: '#64748B' }}>vs last month</span>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
