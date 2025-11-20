import React from 'react';
import { ActivityStatus } from '../types';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

interface Props {
  status: ActivityStatus;
  className?: string;
}

export const StatusBadge: React.FC<Props> = ({ status, className }) => {
  const colors = {
    Active: 'bg-green-100 text-green-800 border-green-200',
    Idle: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    Inactive: 'bg-red-100 text-red-800 border-red-200',
    Depleted: 'bg-gray-100 text-gray-800 border-gray-200',
  };

  return (
    <span
      className={twMerge(
        'px-2.5 py-0.5 rounded-full text-xs font-medium border',
        colors[status],
        className
      )}
    >
      {status}
    </span>
  );
};
