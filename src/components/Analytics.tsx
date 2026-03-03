import React, { useState, useEffect } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { format } from 'date-fns';
import { Download, Filter, Calendar } from 'lucide-react';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444'];

export default function Analytics() {
  const [attendance, setAttendance] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/attendance')
      .then(res => res.json())
      .then(data => {
        setAttendance(data);
        setLoading(false);
      });
  }, []);

  const roleData = [
    { name: 'Students', value: 45 },
    { name: 'Staff', value: 15 },
    { name: 'Visitors', value: 5 },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight mb-2 italic serif">Analytics Engine</h2>
          <p className="text-zinc-400">Deep insights into attendance patterns and security logs.</p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-sm font-medium hover:bg-zinc-800 transition-colors">
            <Filter size={18} />
            Filter
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-xl text-sm font-bold hover:bg-emerald-600 transition-colors">
            <Download size={18} />
            Export CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Activity Table */}
        <div className="lg:col-span-2 bg-[#121212] border border-zinc-800 rounded-3xl overflow-hidden">
          <div className="p-8 border-b border-zinc-800 flex items-center justify-between">
            <h3 className="text-xl font-bold">Recent Activity</h3>
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <Calendar size={14} />
              Today, {format(new Date(), 'MMM dd')}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-zinc-800/50 bg-zinc-900/30">
                  <th className="px-8 py-4 text-[10px] font-bold uppercase text-zinc-500 tracking-widest">User</th>
                  <th className="px-8 py-4 text-[10px] font-bold uppercase text-zinc-500 tracking-widest">Department</th>
                  <th className="px-8 py-4 text-[10px] font-bold uppercase text-zinc-500 tracking-widest">Time</th>
                  <th className="px-8 py-4 text-[10px] font-bold uppercase text-zinc-500 tracking-widest">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/50">
                {attendance.slice(0, 10).map((record) => (
                  <tr key={record.id} className="hover:bg-zinc-900/30 transition-colors group">
                    <td className="px-8 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-emerald-500 text-xs font-bold">
                          {record.name[0]}
                        </div>
                        <span className="font-medium">{record.name}</span>
                      </div>
                    </td>
                    <td className="px-8 py-4 text-sm text-zinc-400">{record.department}</td>
                    <td className="px-8 py-4 text-sm text-zinc-400">{format(new Date(record.timestamp), 'hh:mm a')}</td>
                    <td className="px-8 py-4">
                      <span className="px-2 py-1 bg-emerald-500/10 text-emerald-500 text-[10px] font-bold uppercase rounded-md">
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Distribution Chart */}
        <div className="space-y-8">
          <div className="bg-[#121212] border border-zinc-800 p-8 rounded-3xl">
            <h3 className="text-xl font-bold mb-8">User Distribution</h3>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={roleData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {roleData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-4 mt-4">
              {roleData.map((role, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[idx] }} />
                    <span className="text-sm text-zinc-400">{role.name}</span>
                  </div>
                  <span className="font-bold">{role.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#121212] border border-zinc-800 p-8 rounded-3xl">
            <h3 className="text-xl font-bold mb-4">Security Logs</h3>
            <div className="space-y-4">
              {[1,2,3].map(i => (
                <div key={i} className="flex gap-4 p-3 bg-zinc-900/50 rounded-2xl border border-zinc-800/50">
                  <div className="w-1 h-full bg-emerald-500 rounded-full" />
                  <div>
                    <p className="text-xs font-bold text-zinc-300">System Calibration</p>
                    <p className="text-[10px] text-zinc-500">2 hours ago • Success</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
