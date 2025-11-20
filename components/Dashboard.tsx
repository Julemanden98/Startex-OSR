import React from 'react';
import { DashboardStats } from '../types';
import { Package, AlertTriangle, Clock, CheckCircle, Archive } from 'lucide-react';

interface Props {
  stats: DashboardStats;
}

export const Dashboard: React.FC<Props> = ({ stats }) => {
  const cards = [
    { 
      label: 'Total Items', 
      value: stats.totalProducts, 
      icon: Package, 
      color: 'text-indigo-600', 
      bg: 'bg-indigo-100' 
    },
    { 
      label: 'Active', 
      value: stats.activeCount, 
      icon: CheckCircle, 
      color: 'text-green-600', 
      bg: 'bg-green-100' 
    },
    { 
      label: 'Idle', 
      value: stats.idleCount, 
      icon: Clock, 
      color: 'text-yellow-600', 
      bg: 'bg-yellow-100' 
    },
    { 
      label: 'Inactive', 
      value: stats.inactiveCount, 
      icon: AlertTriangle, 
      color: 'text-red-600', 
      bg: 'bg-red-100' 
    },
    { 
      label: 'Depleted', 
      value: stats.depletedCount, 
      icon: Archive, 
      color: 'text-gray-600', 
      bg: 'bg-gray-100' 
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
      {cards.map((card) => (
        <div key={card.label} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center space-x-4 hover:shadow-md transition-shadow">
          <div className={`p-3 rounded-lg ${card.bg}`}>
            <card.icon className={`w-6 h-6 ${card.color}`} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">{card.label}</p>
            <p className="text-2xl font-bold text-gray-900">{card.value.toLocaleString()}</p>
          </div>
        </div>
      ))}
    </div>
  );
};
