import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import { ProcessedProduct } from '../types';
import { formatDate } from '../utils/dateUtils';

interface Props {
  product: ProcessedProduct;
}

export const ProductChart: React.FC<Props> = ({ product }) => {
  const data = product.history.map((h) => ({
    date: formatDate(h.date),
    stock: h.available_qty,
    movement: h.delta,
  }));

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 20, right: 20, bottom: 20, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis 
            dataKey="date" 
            tick={{ fontSize: 12, fill: '#6b7280' }} 
            tickLine={false} 
            axisLine={false} 
          />
          <YAxis 
            yAxisId="left" 
            tick={{ fontSize: 12, fill: '#6b7280' }} 
            tickLine={false} 
            axisLine={false} 
            label={{ value: 'Stock Level', angle: -90, position: 'insideLeft', fill: '#6b7280', fontSize: 12 }}
          />
          <YAxis 
            yAxisId="right" 
            orientation="right" 
            tick={{ fontSize: 12, fill: '#6b7280' }} 
            tickLine={false} 
            axisLine={false}
            label={{ value: 'Movement (Delta)', angle: 90, position: 'insideRight', fill: '#6b7280', fontSize: 12 }}
          />
          <Tooltip 
            contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #e5e7eb', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
          />
          <Legend wrapperStyle={{ paddingTop: '10px' }} />
          
          <Bar 
            yAxisId="right" 
            dataKey="movement" 
            name="Daily Delta" 
            fill="#818cf8" 
            barSize={20}
            fillOpacity={0.6}
          />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="stock"
            name="Available Stock"
            stroke="#4f46e5"
            strokeWidth={3}
            dot={{ r: 4, fill: '#4f46e5', strokeWidth: 0 }}
            activeDot={{ r: 6 }}
          />
          
          <ReferenceLine y={0} yAxisId="right" stroke="#9ca3af" strokeDasharray="3 3" />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};
