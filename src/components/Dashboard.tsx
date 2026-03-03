import React, { useState, useEffect } from 'react';
import { 
  Users, 
  UserCheck, 
  Clock, 
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { format } from 'date-fns';

const StatCard = ({ icon: Icon, label, value, trend, trendValue }: any) => (
  <div className="bg-[#121212] border border-zinc-800 p-6 rounded-3xl">
    <div className="flex items-start justify-between mb-4">
      <div className="p-3 bg-zinc-900 rounded-2xl border border-zinc-800">
        <Icon size={24} className="text-emerald-500" />
      </div>
      <div className={cn(
        "flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold uppercase",
        trend === 'up' ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"
      )}>
        {trend === 'up' ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
        {trendValue}
      </div>
    </div>
    <p className="text-zinc-400 text-sm font-medium mb-1">{label}</p>
    <h3 className="text-3xl font-bold tracking-tight">{value}</h3>
  </div>
);

import { cn } from '../lib/utils';

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  const [insights, setInsights] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch('/api/stats');
        const data = await res.json();
        setStats(data);
        
        // Mock insights for now, will integrate Gemini later
        setInsights([
          "Attendance is 12% higher than last Monday.",
          "Peak check-in time detected at 08:45 AM.",
          "3 users have missing attendance records this week."
        ]);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="animate-pulse space-y-8">
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {[1,2,3,4].map(i => <div key={i} className="h-40 bg-zinc-900 rounded-3xl" />)}
    </div>
  </div>;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight mb-2 italic serif">Overview</h2>
        <p className="text-zinc-400">Real-time system status and attendance metrics.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          icon={Users} 
          label="Total Registered" 
          value={stats?.totalUsers || 0} 
          trend="up" 
          trendValue="4.2%" 
        />
        <StatCard 
          icon={UserCheck} 
          label="Present Today" 
          value={stats?.todayAttendance || 0} 
          trend="up" 
          trendValue="12.5%" 
        />
        <StatCard 
          icon={Clock} 
          label="Avg. Check-in" 
          value="08:52 AM" 
          trend="down" 
          trendValue="2m" 
        />
        <StatCard 
          icon={TrendingUp} 
          label="System Accuracy" 
          value="99.8%" 
          trend="up" 
          trendValue="0.1%" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Chart */}
        <div className="lg:col-span-2 bg-[#121212] border border-zinc-800 p-8 rounded-3xl">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-bold">Attendance Trends</h3>
            <select className="bg-zinc-900 border border-zinc-800 text-sm rounded-xl px-4 py-2 outline-none">
              <option>Last 7 Days</option>
              <option>Last 30 Days</option>
            </select>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.history?.reverse() || []}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  stroke="#71717a" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false}
                  tickFormatter={(val) => format(new Date(val), 'MMM dd')}
                />
                <YAxis 
                  stroke="#71717a" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false} 
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '12px' }}
                  itemStyle={{ color: '#10b981' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="count" 
                  stroke="#10b981" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorCount)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Insights */}
        <div className="bg-[#121212] border border-zinc-800 p-8 rounded-3xl flex flex-col">
          <div className="flex items-center gap-2 mb-6">
            <div className="p-2 bg-emerald-500/10 rounded-lg">
              <Sparkles size={20} className="text-emerald-500" />
            </div>
            <h3 className="text-xl font-bold">AI Insights</h3>
          </div>
          
          <div className="space-y-4 flex-1">
            {insights.map((insight, idx) => (
              <div key={idx} className="p-4 bg-zinc-900/50 rounded-2xl border border-zinc-800/50 relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500 opacity-50" />
                <p className="text-sm text-zinc-300 leading-relaxed">{insight}</p>
              </div>
            ))}
          </div>

          <button className="mt-8 w-full py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-sm font-medium hover:bg-zinc-800 transition-colors">
            Generate Full Report
          </button>
        </div>
      </div>
    </div>
  );
}
