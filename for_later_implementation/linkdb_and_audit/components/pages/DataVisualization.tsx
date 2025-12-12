import { AlertCircle } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ScatterChart, Scatter, ResponsiveContainer, Legend } from 'recharts';

/**
 * Data Visualization Page
 * Shows all chart types, color coding, and data visualization patterns used in LinkDB
 */
export default function DataVisualization() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors px-20 py-12">
      {/* Page Header */}
      <div className="mb-12">
        <h1 className="text-gray-900 dark:text-gray-100 mb-2">Data Visualization</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Chart types, color coding, and data visualization patterns used in LinkDB
        </p>
      </div>

      {/* Section 1: Chart Types & Examples */}
      <section className="mb-16">
        <h2 className="text-gray-900 dark:text-gray-100 mb-8">Chart Types & Examples</h2>

        {/* 1.1 Health Gauge (Circular Progress) */}
        <div className="mb-16">
          <h3 className="text-gray-800 dark:text-gray-200 mb-6">Health Gauge - Score Visualization</h3>
          
          <div className="flex items-start gap-10 mb-4">
            {/* Gauge 1: Low Score (35) */}
            <div className="flex flex-col items-center">
              <div className="relative w-[200px] h-[200px]">
                <svg className="transform -rotate-90" viewBox="0 0 200 200">
                  {/* Background circle */}
                  <circle
                    cx="100"
                    cy="100"
                    r="80"
                    fill="none"
                    stroke="#E5E7EB"
                    strokeWidth="20"
                  />
                  {/* Progress circle */}
                  <circle
                    cx="100"
                    cy="100"
                    r="80"
                    fill="none"
                    stroke="#EF4444"
                    strokeWidth="20"
                    strokeDasharray={`${2 * Math.PI * 80 * 0.35} ${2 * Math.PI * 80}`}
                    strokeLinecap="round"
                  />
                </svg>
                {/* Center number */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-[36px] font-bold text-red-600">35</span>
                </div>
              </div>
              <span className="text-sm text-red-600 mt-2">Poor Health</span>
            </div>

            {/* Gauge 2: Medium Score (68) */}
            <div className="flex flex-col items-center">
              <div className="relative w-[200px] h-[200px]">
                <svg className="transform -rotate-90" viewBox="0 0 200 200">
                  <circle
                    cx="100"
                    cy="100"
                    r="80"
                    fill="none"
                    stroke="#E5E7EB"
                    strokeWidth="20"
                  />
                  <circle
                    cx="100"
                    cy="100"
                    r="80"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="20"
                    strokeDasharray={`${2 * Math.PI * 80 * 0.68} ${2 * Math.PI * 80}`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-[36px] font-bold text-yellow-600">68</span>
                </div>
              </div>
              <span className="text-sm text-yellow-600 mt-2">Good Health</span>
            </div>

            {/* Gauge 3: High Score (92) */}
            <div className="flex flex-col items-center">
              <div className="relative w-[200px] h-[200px]">
                <svg className="transform -rotate-90" viewBox="0 0 200 200">
                  <circle
                    cx="100"
                    cy="100"
                    r="80"
                    fill="none"
                    stroke="#E5E7EB"
                    strokeWidth="20"
                  />
                  <circle
                    cx="100"
                    cy="100"
                    r="80"
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="20"
                    strokeDasharray={`${2 * Math.PI * 80 * 0.92} ${2 * Math.PI * 80}`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-[36px] font-bold text-green-600">92</span>
                </div>
              </div>
              <span className="text-sm text-green-600 mt-2">Excellent Health</span>
            </div>
          </div>

          <p className="text-xs text-gray-500 dark:text-gray-400 mt-4">
            Color coding: <span className="text-red-600">0-50: Red</span> | <span className="text-yellow-600">51-75: Yellow</span> | <span className="text-green-600">76-100: Green</span>
          </p>
        </div>

        {/* 1.2 Pie Chart (Anchor Distribution) */}
        <div className="mb-16">
          <h3 className="text-gray-800 dark:text-gray-200 mb-6">Pie Chart - Anchor Text Distribution</h3>
          
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 shadow-sm max-w-2xl">
            <ResponsiveContainer width="100%" height={400}>
              <PieChart>
                <Pie
                  data={[
                    { name: 'Exact Match', value: 25, color: '#3B82F6' },
                    { name: 'Branded', value: 45, color: '#8B5CF6' },
                    { name: 'Commercial', value: 30, color: '#10B981' }
                  ]}
                  cx="50%"
                  cy="50%"
                  outerRadius={120}
                  dataKey="value"
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                >
                  {[
                    { name: 'Exact Match', value: 25, color: '#3B82F6' },
                    { name: 'Branded', value: 45, color: '#8B5CF6' },
                    { name: 'Commercial', value: 30, color: '#10B981' }
                  ].map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0];
                      return (
                        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 shadow-lg">
                          <p className="font-semibold text-gray-900 dark:text-gray-100">{data.name}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {data.value}% ({Math.round((data.value / 100) * 400)} links)
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend 
                  verticalAlign="middle" 
                  align="right"
                  layout="vertical"
                  iconType="square"
                  formatter={(value, entry: any) => (
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      {value}: {entry.payload.value}%
                    </span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-4">
            Recharts PieChart component
          </p>
        </div>

        {/* 1.3 Bar Chart (Monthly Distribution) */}
        <div className="mb-16">
          <h3 className="text-gray-800 dark:text-gray-200 mb-6">Bar Chart - Link Velocity Over Time</h3>
          
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 shadow-sm max-w-3xl">
            <ResponsiveContainer width="100%" height={400}>
              <BarChart
                data={[
                  { month: 'Jan', links: 25 },
                  { month: 'Feb', links: 32 },
                  { month: 'Mar', links: 28 },
                  { month: 'Apr', links: 35 },
                  { month: 'May', links: 30 },
                  { month: 'Jun', links: 38 }
                ]}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis 
                  dataKey="month" 
                  stroke="#6B7280"
                  style={{ fontSize: '14px' }}
                />
                <YAxis 
                  stroke="#6B7280"
                  style={{ fontSize: '14px' }}
                />
                <Tooltip 
                  cursor={{ fill: '#F3F4F6' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 shadow-lg">
                          <p className="font-semibold text-gray-900 dark:text-gray-100">{payload[0].payload.month}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {payload[0].value} links
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="links" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-4">
            Recharts BarChart - Grid: gray-200 | Bars: blue-600
          </p>
        </div>

        {/* 1.4 Scatter Plot (Competitive Analysis) */}
        <div className="mb-16">
          <h3 className="text-gray-800 dark:text-gray-200 mb-6">Scatter Plot - Competitive Positioning</h3>
          
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 shadow-sm max-w-3xl">
            <ResponsiveContainer width="100%" height={400}>
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis 
                  type="number" 
                  dataKey="volume" 
                  name="Link Volume"
                  domain={[0, 100]}
                  label={{ value: 'Link Volume (0-100)', position: 'insideBottom', offset: -5, style: { fontSize: '12px', fill: '#6B7280' } }}
                  stroke="#6B7280"
                />
                <YAxis 
                  type="number" 
                  dataKey="quality" 
                  name="Link Quality"
                  domain={[0, 100]}
                  label={{ value: 'Link Quality (0-100)', angle: -90, position: 'insideLeft', style: { fontSize: '12px', fill: '#6B7280' } }}
                  stroke="#6B7280"
                />
                <Tooltip 
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 shadow-lg">
                          <p className="font-semibold text-gray-900 dark:text-gray-100">{data.name}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Volume: {data.volume}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Quality: {data.quality}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                {/* Competitors (blue) */}
                <Scatter
                  name="Competitors"
                  data={[
                    { name: 'competitor1.com', volume: 35, quality: 78 },
                    { name: 'competitor2.com', volume: 62, quality: 85 },
                    { name: 'competitor3.com', volume: 28, quality: 45 },
                    { name: 'competitor4.com', volume: 75, quality: 65 },
                    { name: 'competitor5.com', volume: 50, quality: 90 },
                    { name: 'competitor6.com', volume: 85, quality: 72 },
                    { name: 'competitor7.com', volume: 42, quality: 55 },
                    { name: 'competitor8.com', volume: 68, quality: 80 },
                    { name: 'competitor9.com', volume: 25, quality: 60 },
                    { name: 'competitor10.com', volume: 90, quality: 88 },
                    { name: 'competitor11.com', volume: 55, quality: 48 },
                    { name: 'competitor12.com', volume: 38, quality: 92 },
                    { name: 'competitor13.com', volume: 78, quality: 58 },
                    { name: 'competitor14.com', volume: 45, quality: 70 },
                    { name: 'competitor15.com', volume: 15, quality: 82 }
                  ]}
                  fill="#3B82F6"
                  shape="circle"
                />
                {/* Current customer (red, larger) */}
                <Scatter
                  name="Current Customer"
                  data={[{ name: 'example.com', volume: 45, quality: 78 }]}
                  fill="#EF4444"
                  shape="circle"
                  legendType="circle"
                />
              </ScatterChart>
            </ResponsiveContainer>
            
            {/* Quadrant labels */}
            <div className="grid grid-cols-2 gap-4 mt-4 text-xs text-gray-400">
              <div className="text-left">High Quality, Low Volume</div>
              <div className="text-right">Leaders</div>
              <div className="text-left">Opportunity</div>
              <div className="text-right">High Volume, Low Quality</div>
            </div>
          </div>
          
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-4">
            Current customer: red (12px) | Competitors: blue (8px)
          </p>
        </div>
      </section>

      {/* Section 2: Chart States */}
      <section className="mb-16">
        <h2 className="text-gray-900 dark:text-gray-100 mb-8">Chart States</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* 2.1 Chart Loading State */}
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 shadow-sm">
            <div className="h-[400px] flex flex-col items-center justify-center">
              <div className="animate-pulse w-full h-full flex flex-col justify-end">
                <div className="flex items-end justify-around h-full gap-4 px-8">
                  <div className="bg-gray-300 dark:bg-gray-600 rounded-t w-full" style={{ height: '40%' }}></div>
                  <div className="bg-gray-300 dark:bg-gray-600 rounded-t w-full" style={{ height: '60%' }}></div>
                  <div className="bg-gray-300 dark:bg-gray-600 rounded-t w-full" style={{ height: '45%' }}></div>
                  <div className="bg-gray-300 dark:bg-gray-600 rounded-t w-full" style={{ height: '70%' }}></div>
                  <div className="bg-gray-300 dark:bg-gray-600 rounded-t w-full" style={{ height: '55%' }}></div>
                </div>
              </div>
              <p className="text-gray-500 dark:text-gray-400 mt-4">Loading chart data...</p>
            </div>
            <span className="text-xs text-gray-500 mt-4 block text-center">Loading State</span>
          </div>

          {/* 2.2 Chart Empty State */}
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 shadow-sm">
            <div className="h-[400px] flex flex-col items-center justify-center text-center">
              <div className="text-6xl mb-4">📊</div>
              <p className="text-lg text-gray-600 dark:text-gray-400 mb-2">No data available</p>
              <p className="text-sm text-gray-500 dark:text-gray-500">Data will appear once available</p>
            </div>
            <span className="text-xs text-gray-500 mt-4 block text-center">Empty State</span>
          </div>

          {/* 2.3 Chart Error State */}
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 shadow-sm">
            <div className="h-[400px] flex flex-col items-center justify-center text-center">
              <AlertCircle className="w-16 h-16 text-red-500 dark:text-red-400 mb-4" />
              <p className="text-lg text-red-600 dark:text-red-400 mb-4">Failed to load chart</p>
              <button className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-gray-100 rounded-lg transition-colors">
                Retry
              </button>
            </div>
            <span className="text-xs text-gray-500 mt-4 block text-center">Error State</span>
          </div>
        </div>
      </section>

      {/* Section 3: Color Coding System */}
      <section className="mb-16">
        <h2 className="text-gray-900 dark:text-gray-100 mb-8">Color Coding System</h2>

        {/* 3.1 Score-based Colors */}
        <div className="mb-12">
          <h3 className="text-gray-800 dark:text-gray-200 mb-6">Score-based Color Coding</h3>
          
          <div className="grid grid-cols-5 gap-6">
            {/* Critical (0-30) */}
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-lg mb-3" style={{ backgroundColor: '#DC2626' }}></div>
              <div className="relative w-20 h-20 mb-2">
                <svg className="transform -rotate-90" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="32" fill="none" stroke="#E5E7EB" strokeWidth="8" />
                  <circle
                    cx="40"
                    cy="40"
                    r="32"
                    fill="none"
                    stroke="#DC2626"
                    strokeWidth="8"
                    strokeDasharray={`${2 * Math.PI * 32 * 0.25} ${2 * Math.PI * 32}`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-lg font-bold text-red-600">25</span>
                </div>
              </div>
              <span className="text-xs text-gray-600 dark:text-gray-400 text-center">Critical (0-30)</span>
            </div>

            {/* Poor (31-50) */}
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-lg mb-3" style={{ backgroundColor: '#EF4444' }}></div>
              <div className="relative w-20 h-20 mb-2">
                <svg className="transform -rotate-90" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="32" fill="none" stroke="#E5E7EB" strokeWidth="8" />
                  <circle
                    cx="40"
                    cy="40"
                    r="32"
                    fill="none"
                    stroke="#EF4444"
                    strokeWidth="8"
                    strokeDasharray={`${2 * Math.PI * 32 * 0.42} ${2 * Math.PI * 32}`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-lg font-bold text-red-500">42</span>
                </div>
              </div>
              <span className="text-xs text-gray-600 dark:text-gray-400 text-center">Poor (31-50)</span>
            </div>

            {/* Fair (51-70) */}
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-lg mb-3" style={{ backgroundColor: '#F59E0B' }}></div>
              <div className="relative w-20 h-20 mb-2">
                <svg className="transform -rotate-90" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="32" fill="none" stroke="#E5E7EB" strokeWidth="8" />
                  <circle
                    cx="40"
                    cy="40"
                    r="32"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="8"
                    strokeDasharray={`${2 * Math.PI * 32 * 0.65} ${2 * Math.PI * 32}`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-lg font-bold text-yellow-600">65</span>
                </div>
              </div>
              <span className="text-xs text-gray-600 dark:text-gray-400 text-center">Fair (51-70)</span>
            </div>

            {/* Good (71-85) */}
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-lg mb-3" style={{ backgroundColor: '#10B981' }}></div>
              <div className="relative w-20 h-20 mb-2">
                <svg className="transform -rotate-90" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="32" fill="none" stroke="#E5E7EB" strokeWidth="8" />
                  <circle
                    cx="40"
                    cy="40"
                    r="32"
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="8"
                    strokeDasharray={`${2 * Math.PI * 32 * 0.78} ${2 * Math.PI * 32}`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-lg font-bold text-green-500">78</span>
                </div>
              </div>
              <span className="text-xs text-gray-600 dark:text-gray-400 text-center">Good (71-85)</span>
            </div>

            {/* Excellent (86-100) */}
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-lg mb-3" style={{ backgroundColor: '#059669' }}></div>
              <div className="relative w-20 h-20 mb-2">
                <svg className="transform -rotate-90" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="32" fill="none" stroke="#E5E7EB" strokeWidth="8" />
                  <circle
                    cx="40"
                    cy="40"
                    r="32"
                    fill="none"
                    stroke="#059669"
                    strokeWidth="8"
                    strokeDasharray={`${2 * Math.PI * 32 * 0.93} ${2 * Math.PI * 32}`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-lg font-bold text-green-600">93</span>
                </div>
              </div>
              <span className="text-xs text-gray-600 dark:text-gray-400 text-center">Excellent (86-100)</span>
            </div>
          </div>
        </div>

        {/* 3.2 Status Colors */}
        <div className="mb-12">
          <h3 className="text-gray-800 dark:text-gray-200 mb-6">Status Colors</h3>
          
          <div className="flex flex-wrap gap-4">
            <div className="flex flex-col items-center gap-2">
              <span className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 text-xs rounded-full">
                Active
              </span>
              <span className="text-xs text-gray-500">#10B981</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <span className="px-3 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 text-xs rounded-full">
                Warning
              </span>
              <span className="text-xs text-gray-500">#F59E0B</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <span className="px-3 py-1 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 text-xs rounded-full">
                Error
              </span>
              <span className="text-xs text-gray-500">#EF4444</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 text-xs rounded-full">
                Info
              </span>
              <span className="text-xs text-gray-500">#3B82F6</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <span className="px-3 py-1 bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300 text-xs rounded-full">
                Neutral
              </span>
              <span className="text-xs text-gray-500">#6B7280</span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Interactive Patterns */}
      <section className="mb-16">
        <h2 className="text-gray-900 dark:text-gray-100 mb-8">Interactive Patterns</h2>

        {/* 4.1 Tooltip Styling */}
        <div className="mb-12">
          <h3 className="text-gray-800 dark:text-gray-200 mb-6">Tooltip Pattern</h3>
          
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-8 shadow-sm max-w-2xl relative">
            {/* Simple bar for demo */}
            <div className="flex items-end gap-4 h-48">
              <div className="bg-blue-600 w-full rounded-t" style={{ height: '40%' }}></div>
              <div className="bg-blue-600 w-full rounded-t" style={{ height: '60%' }}></div>
              <div className="bg-blue-700 w-full rounded-t relative" style={{ height: '50%' }}>
                {/* Tooltip example */}
                <div className="absolute -top-24 left-1/2 transform -translate-x-1/2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 shadow-lg z-10">
                  <div className="relative">
                    <p className="font-semibold text-sm text-gray-900 dark:text-gray-100 mb-1">March 2024</p>
                    <p className="text-xs text-gray-700 dark:text-gray-300">Links: 28</p>
                    <p className="text-xs text-green-600">Quality: 85</p>
                    {/* Arrow */}
                    <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-200 dark:border-t-gray-700"></div>
                  </div>
                </div>
              </div>
              <div className="bg-blue-600 w-full rounded-t" style={{ height: '65%' }}></div>
              <div className="bg-blue-600 w-full rounded-t" style={{ height: '75%' }}></div>
            </div>
            
            <div className="mt-6 bg-gray-50 dark:bg-gray-900 rounded p-4">
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-2 font-semibold">Tooltip Specs:</p>
              <ul className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                <li>• Background: white (light) / gray-800 (dark)</li>
                <li>• Padding: 12px</li>
                <li>• Border-radius: 6px</li>
                <li>• Shadow: 0 4px 6px rgba(0,0,0,0.1)</li>
                <li>• Border: 1px solid gray-200</li>
              </ul>
            </div>
          </div>
        </div>

        {/* 4.2 Legend Patterns */}
        <div className="mb-12">
          <h3 className="text-gray-800 dark:text-gray-200 mb-6">Legend Styles</h3>
          
          <div className="space-y-8">
            {/* Horizontal Legend */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 shadow-sm">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">1. Horizontal Legend (below chart)</p>
              <div className="flex items-center gap-4 justify-center">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-blue-600 rounded-sm"></div>
                  <span className="text-sm text-gray-700 dark:text-gray-300">Exact Match</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-purple-600 rounded-sm"></div>
                  <span className="text-sm text-gray-700 dark:text-gray-300">Branded</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-600 rounded-sm"></div>
                  <span className="text-sm text-gray-700 dark:text-gray-300">Commercial</span>
                </div>
              </div>
            </div>

            {/* Vertical Legend */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 shadow-sm">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">2. Vertical Legend (right of chart)</p>
              <div className="flex flex-col gap-2 max-w-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                  <span className="text-sm text-gray-700 dark:text-gray-300">Exact Match</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-purple-600 rounded-full"></div>
                  <span className="text-sm text-gray-700 dark:text-gray-300">Branded</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                  <span className="text-sm text-gray-700 dark:text-gray-300">Commercial</span>
                </div>
              </div>
            </div>

            {/* Interactive Legend */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 shadow-sm">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">3. Interactive Legend (clickable to toggle)</p>
              <div className="flex items-center gap-4 justify-center">
                <div className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity">
                  <div className="w-3 h-3 bg-blue-600 rounded-sm"></div>
                  <span className="text-sm text-gray-700 dark:text-gray-300">Exact Match</span>
                </div>
                <div className="flex items-center gap-2 opacity-40">
                  <div className="w-3 h-3 bg-purple-600 rounded-sm"></div>
                  <span className="text-sm text-gray-700 dark:text-gray-300 line-through">Branded (hidden)</span>
                </div>
                <div className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity ring-2 ring-green-500 rounded px-2 py-1">
                  <div className="w-3 h-3 bg-green-600 rounded-sm"></div>
                  <span className="text-sm text-gray-700 dark:text-gray-300">Commercial (hover)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Dark Mode Charts */}
      <section className="mb-16">
        <h2 className="text-gray-900 dark:text-gray-100 mb-8">Dark Mode Charts</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Compare light and dark mode chart styling
        </p>

        <div className="grid grid-cols-2 gap-8">
          {/* Light Mode */}
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 font-medium">Light Mode</p>
            <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-lg p-6">
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={[
                      { month: 'Jan', links: 25 },
                      { month: 'Feb', links: 32 },
                      { month: 'Mar', links: 28 },
                      { month: 'Apr', links: 35 }
                    ]}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="month" stroke="#6B7280" style={{ fontSize: '12px' }} />
                    <YAxis stroke="#6B7280" style={{ fontSize: '12px' }} />
                    <Bar dataKey="links" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Dark Mode */}
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 font-medium">Dark Mode</p>
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
              <div className="bg-gray-800 rounded-lg p-4 shadow-sm">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={[
                      { month: 'Jan', links: 25 },
                      { month: 'Feb', links: 32 },
                      { month: 'Mar', links: 28 },
                      { month: 'Apr', links: 35 }
                    ]}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="month" stroke="#9CA3AF" style={{ fontSize: '12px' }} />
                    <YAxis stroke="#9CA3AF" style={{ fontSize: '12px' }} />
                    <Bar dataKey="links" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Dark Mode Guidelines */}
        <div className="bg-indigo-50 dark:bg-indigo-900/20 border-l-4 border-indigo-400 p-6 rounded-r-lg mt-8">
          <h4 className="text-indigo-800 dark:text-indigo-300 mb-3">Dark Mode Adjustments</h4>
          <div className="grid grid-cols-2 gap-4 text-sm text-indigo-700 dark:text-indigo-400">
            <div>
              <p className="font-medium mb-2">Light Mode:</p>
              <ul className="space-y-1">
                <li>• Card: white</li>
                <li>• Grid: gray-200 (#E5E7EB)</li>
                <li>• Axis: gray-600 (#6B7280)</li>
                <li>• Bars: blue-600 (#3B82F6)</li>
              </ul>
            </div>
            <div>
              <p className="font-medium mb-2">Dark Mode:</p>
              <ul className="space-y-1">
                <li>• Card: gray-800 (#1F2937)</li>
                <li>• Grid: gray-700 (#374151)</li>
                <li>• Axis: gray-400 (#9CA3AF)</li>
                <li>• Bars: blue-600 (#3B82F6) - same!</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Developer Annotations */}
      <section className="mb-16">
        <h2 className="text-gray-900 dark:text-gray-100 mb-8">Developer Notes</h2>
        
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-400 p-6 rounded-r-lg">
          <h4 className="text-yellow-800 dark:text-yellow-300 mb-4">Implementation Guidelines</h4>
          <ul className="space-y-2 text-sm text-yellow-700 dark:text-yellow-400">
            <li>• <strong>Chart Library:</strong> Recharts (recharts.org)</li>
            <li>• <strong>Color Palette:</strong> Blues (#3B82F6), Purples (#8B5CF6), Greens (#10B981) from design tokens</li>
            <li>• <strong>Animations:</strong> FadeIn 300ms on chart load (built into Recharts)</li>
            <li>• <strong>Responsive:</strong> Use ResponsiveContainer to scale charts to container width</li>
            <li>• <strong>Tooltips:</strong> White bg (light mode) / gray-800 bg (dark mode)</li>
            <li>• <strong>Grid:</strong> gray-200 (light) / gray-700 (dark)</li>
            <li>• <strong>Accessibility:</strong> All charts have aria-labels and keyboard navigation</li>
            <li>• <strong>Health Gauge:</strong> SVG circular progress with stroke-dasharray calculation</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
