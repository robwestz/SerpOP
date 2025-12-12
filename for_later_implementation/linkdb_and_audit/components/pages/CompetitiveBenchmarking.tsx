/**
 * Competitive Benchmarking Page - Enterprise Intelligence Platform
 * 
 * Advanced competitive analysis with market quadrants, growth tracking,
 * multi-dimensional comparison, and actionable insights.
 * 
 * Features:
 * - Your Position Dashboard
 * - Market Quadrants (Leaders, Challengers, Followers, Niche)
 * - 3 View Modes (Quadrant, Growth Trajectory, Multi-Dimensional)
 * - Competitive Gap Analysis
 * - Competitor Selector
 * - AI-Generated Insights
 * - Export Functionality
 * 
 * @page
 */

import { useState } from 'react';
import Card from '../common/Card';
import Button from '../common/Button';
import Badge from '../common/Badge';
import { Download, Award, AlertTriangle, TrendingUp, Target } from 'lucide-react';
import {
  ScatterChart,
  Scatter,
  LineChart,
  Line,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Project } from '../common/ProjectSelector';

interface CompetitiveBenchmarkingProps {
  selectedProject?: Project | null;
}

// Types
type ViewMode = 'quadrants' | 'growth' | 'radar';

type Quadrant = 'leaders' | 'challengers' | 'followers' | 'niche';

interface Customer {
  domain: string;
  links: number;
  quality: number;
  growth: number;
  domainAuthority: number;
  uniqueDomains: number;
  quadrant: Quadrant;
  isYou?: boolean;
}

interface GrowthDataPoint {
  month: string;
  you: number;
  competitor: number;
  industry: number;
}

interface RadarDataPoint {
  dimension: string;
  you: number;
  competitor: number;
  industry: number;
  fullMark: number;
}

// Mock Data
const customers: Customer[] = [
  { domain: 'ecommerce-shop.com', links: 456, quality: 92, growth: 31.2, domainAuthority: 75, uniqueDomains: 203, quadrant: 'leaders' },
  { domain: 'designagency.se', links: 387, quality: 88, growth: 28.5, domainAuthority: 72, uniqueDomains: 178, quadrant: 'leaders' },
  { domain: 'techstartup.com', links: 342, quality: 85, growth: 23.5, domainAuthority: 68, uniqueDomains: 156, quadrant: 'leaders', isYou: true },
  { domain: 'softwarecompany.com', links: 298, quality: 82, growth: 19.8, domainAuthority: 70, uniqueDomains: 142, quadrant: 'challengers' },
  { domain: 'marketingagency.se', links: 254, quality: 79, growth: 16.2, domainAuthority: 65, uniqueDomains: 128, quadrant: 'challengers' },
  { domain: 'contentcreator.com', links: 223, quality: 76, growth: 12.8, domainAuthority: 63, uniqueDomains: 115, quadrant: 'challengers' },
  { domain: 'consulting-firm.se', links: 187, quality: 73, growth: 9.5, domainAuthority: 61, uniqueDomains: 98, quadrant: 'followers' },
  { domain: 'retailbrand.com', links: 165, quality: 71, growth: 7.2, domainAuthority: 59, uniqueDomains: 87, quadrant: 'followers' },
  { domain: 'healthtech.se', links: 143, quality: 68, growth: 42.1, domainAuthority: 57, uniqueDomains: 76, quadrant: 'followers' },
  { domain: 'education-platform.com', links: 124, quality: 65, growth: 45.2, domainAuthority: 55, uniqueDomains: 68, quadrant: 'followers' },
  { domain: 'biotech.se', links: 98, quality: 93, growth: 35.7, domainAuthority: 81, uniqueDomains: 52, quadrant: 'niche' },
  { domain: 'lawfirm.se', links: 87, quality: 91, growth: 22.3, domainAuthority: 78, uniqueDomains: 48, quadrant: 'niche' },
  { domain: 'architecture-studio.com', links: 76, quality: 89, growth: 18.6, domainAuthority: 74, uniqueDomains: 43, quadrant: 'niche' },
  { domain: 'fintech-startup.se', links: 65, quality: 87, growth: -3.5, domainAuthority: 71, uniqueDomains: 38, quadrant: 'niche' },
  { domain: 'artgallery.com', links: 54, quality: 86, growth: 8.2, domainAuthority: 69, uniqueDomains: 32, quadrant: 'niche' },
];

const growthData: GrowthDataPoint[] = [
  { month: 'Jun', you: 280, competitor: 350, industry: 220 },
  { month: 'Jul', you: 295, competitor: 372, industry: 228 },
  { month: 'Aug', you: 308, competitor: 395, industry: 238 },
  { month: 'Sep', you: 318, competitor: 415, industry: 248 },
  { month: 'Oct', you: 330, competitor: 436, industry: 258 },
  { month: 'Nov', you: 342, competitor: 456, industry: 270 },
];

const getRadarData = (you: Customer, competitor: Customer): RadarDataPoint[] => {
  const industryAvg = {
    links: 221,
    quality: 78,
    growth: 18.9,
    domainAuthority: 67,
    uniqueDomains: 105,
  };

  return [
    {
      dimension: 'Volume',
      you: (you.links / 500) * 100,
      competitor: (competitor.links / 500) * 100,
      industry: (industryAvg.links / 500) * 100,
      fullMark: 100,
    },
    {
      dimension: 'Quality',
      you: you.quality,
      competitor: competitor.quality,
      industry: industryAvg.quality,
      fullMark: 100,
    },
    {
      dimension: 'Growth',
      you: you.growth * 2,
      competitor: competitor.growth * 2,
      industry: industryAvg.growth * 2,
      fullMark: 100,
    },
    {
      dimension: 'Authority',
      you: you.domainAuthority,
      competitor: competitor.domainAuthority,
      industry: industryAvg.domainAuthority,
      fullMark: 100,
    },
    {
      dimension: 'Diversity',
      you: (you.uniqueDomains / 250) * 100,
      competitor: (competitor.uniqueDomains / 250) * 100,
      industry: (industryAvg.uniqueDomains / 250) * 100,
      fullMark: 100,
    },
  ];
};

// Quadrant colors
const quadrantColors: Record<Quadrant, string> = {
  leaders: '#10B981',
  challengers: '#3B82F6',
  followers: '#F59E0B',
  niche: '#8B5CF6',
};

const quadrantLabels: Record<Quadrant, string> = {
  leaders: 'Leaders',
  challengers: 'Challengers',
  followers: 'Followers',
  niche: 'Niche Players',
};

export default function CompetitiveBenchmarking({ selectedProject }: CompetitiveBenchmarkingProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('quadrants');
  const [selectedCompetitor, setSelectedCompetitor] = useState<Customer>(customers[0]);
  
  const yourData = customers.find(c => c.isYou) || customers[2];
  const industryAvg = {
    totalCustomers: 15,
    avgLinks: 221,
    medianLinks: 182,
    avgQuality: 78,
    avgGrowth: 18.9,
    topGrowth: 45.2,
  };

  // Calculate ranks
  const sortedByLinks = [...customers].sort((a, b) => b.links - a.links);
  const sortedByQuality = [...customers].sort((a, b) => b.quality - a.quality);
  const sortedByGrowth = [...customers].sort((a, b) => b.growth - a.growth);
  const sortedByDA = [...customers].sort((a, b) => b.domainAuthority - a.domainAuthority);

  const yourRanks = {
    volume: sortedByLinks.findIndex(c => c.isYou) + 1,
    quality: sortedByQuality.findIndex(c => c.isYou) + 1,
    growth: sortedByGrowth.findIndex(c => c.isYou) + 1,
    domainAuthority: sortedByDA.findIndex(c => c.isYou) + 1,
  };

  // Calculate gaps
  const gaps = [
    {
      label: 'Total Links',
      you: yourData.links,
      them: selectedCompetitor.links,
      industry: industryAvg.avgLinks,
      gap: yourData.links - selectedCompetitor.links,
    },
    {
      label: 'Quality Score',
      you: yourData.quality,
      them: selectedCompetitor.quality,
      industry: industryAvg.avgQuality,
      gap: yourData.quality - selectedCompetitor.quality,
    },
    {
      label: 'Growth Rate',
      you: yourData.growth,
      them: selectedCompetitor.growth,
      industry: industryAvg.avgGrowth,
      gap: yourData.growth - selectedCompetitor.growth,
      suffix: '%',
    },
    {
      label: 'Domain Authority',
      you: yourData.domainAuthority,
      them: selectedCompetitor.domainAuthority,
      industry: 67,
      gap: yourData.domainAuthority - selectedCompetitor.domainAuthority,
    },
    {
      label: 'Unique Domains',
      you: yourData.uniqueDomains,
      them: selectedCompetitor.uniqueDomains,
      industry: 105,
      gap: yourData.uniqueDomains - selectedCompetitor.uniqueDomains,
    },
  ];

  // Top 5 leaderboards
  const top5Volume = sortedByLinks.slice(0, 5);
  const top5Quality = sortedByQuality.slice(0, 5);
  const top5Growth = sortedByGrowth.slice(0, 5);

  // AI Insights
  const insights = [
    {
      icon: Award,
      title: 'Quality Leader',
      message: `Your quality score (${yourData.quality}) is ${(yourData.quality - industryAvg.avgQuality).toFixed(1)} points above industry average`,
      variant: 'success' as const,
    },
    {
      icon: AlertTriangle,
      title: 'Volume Gap',
      message: `${selectedCompetitor.domain} has ${Math.abs(gaps[0].gap)} more links. Close the gap to reach Leader quadrant`,
      variant: 'warning' as const,
    },
    {
      icon: TrendingUp,
      title: 'Strong Growth',
      message: `Your ${yourData.growth}% growth rate is ${(yourData.growth - industryAvg.avgGrowth).toFixed(1)} points above industry average`,
      variant: 'info' as const,
    },
    {
      icon: Target,
      title: 'Domain Opportunity',
      message: `Increase unique domains by ${Math.abs(gaps[4].gap)} to match ${selectedCompetitor.domain}`,
      variant: 'purple' as const,
    },
  ];

  // Custom tooltip for scatter chart
  const CustomScatterTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-gray-900 text-white p-3 rounded-lg shadow-lg border border-gray-700">
          <div className="font-semibold mb-1">
            {data.domain}
            {data.isYou && (
              <Badge variant="danger" className="ml-2">You</Badge>
            )}
          </div>
          <div className="text-sm space-y-1">
            <div>Links: {data.links}</div>
            <div>Quality: {data.quality}</div>
            <div className={data.growth >= 0 ? 'text-green-400' : 'text-red-400'}>
              Growth: {data.growth > 0 ? '+' : ''}{data.growth}%
            </div>
            <div className="mt-2 text-xs" style={{ color: quadrantColors[data.quadrant] }}>
              {quadrantLabels[data.quadrant]}
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  // Export report handler
  const handleExport = () => {
    const report = {
      generatedAt: new Date().toISOString(),
      yourDomain: yourData.domain,
      quadrant: yourData.quadrant,
      ranks: yourRanks,
      metrics: {
        links: yourData.links,
        quality: yourData.quality,
        growth: yourData.growth,
        domainAuthority: yourData.domainAuthority,
        uniqueDomains: yourData.uniqueDomains,
      },
      gaps: gaps,
      selectedCompetitor: selectedCompetitor.domain,
      industryBenchmarks: industryAvg,
      insights: insights.map(i => ({ title: i.title, message: i.message })),
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `competitive-analysis-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="pb-8">
      {/* Page Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-gray-900 dark:text-gray-100">
          Competitive Benchmarking
        </h1>
        <Button
          variant="secondary"
          onClick={handleExport}
          className="flex items-center gap-2"
        >
          <Download className="w-4 h-4" />
          Export Report
        </Button>
      </div>

      {/* Your Position Dashboard */}
      <Card className="mb-6 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 border-blue-200 dark:border-blue-800">
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h2 className="text-2xl text-gray-900 dark:text-gray-100 mb-1">
                {yourData.domain}
              </h2>
              <div className="flex items-center gap-2">
                <Badge
                  variant="info"
                  style={{
                    backgroundColor: quadrantColors[yourData.quadrant] + '20',
                    color: quadrantColors[yourData.quadrant],
                    borderColor: quadrantColors[yourData.quadrant],
                  }}
                >
                  {quadrantLabels[yourData.quadrant]}
                </Badge>
                <span className="text-gray-600 dark:text-gray-400">
                  Overall Rank: #{yourRanks.volume} of {customers.length}
                </span>
              </div>
            </div>
          </div>

          {/* Rankings Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
              <div className="text-blue-600 dark:text-blue-400 text-2xl mb-1">
                #{yourRanks.volume}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Volume Rank</div>
              <div className="text-xs text-gray-500">{yourData.links} links</div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
              <div className="text-green-600 dark:text-green-400 text-2xl mb-1">
                #{yourRanks.quality}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Quality Rank</div>
              <div className="text-xs text-gray-500">Score: {yourData.quality}</div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
              <div className="text-purple-600 dark:text-purple-400 text-2xl mb-1">
                #{yourRanks.growth}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Growth Rank</div>
              <div className="text-xs text-gray-500">+{yourData.growth}%</div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
              <div className="text-orange-600 dark:text-orange-400 text-2xl mb-1">
                #{yourRanks.domainAuthority}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">DA Rank</div>
              <div className="text-xs text-gray-500">DA {yourData.domainAuthority}</div>
            </div>
          </div>
        </div>
      </Card>

      {/* Industry Benchmarks */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        <Card className="text-center">
          <div className="text-2xl text-blue-600 dark:text-blue-400 mb-1">
            {industryAvg.totalCustomers}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">Total Customers</div>
          <div className="text-xs text-gray-500 mt-1">in market</div>
        </Card>

        <Card className="text-center">
          <div className="text-2xl text-gray-900 dark:text-gray-100 mb-1">
            {industryAvg.avgLinks}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">Avg Links</div>
          <div className="text-xs text-gray-500 mt-1">industry avg</div>
        </Card>

        <Card className="text-center">
          <div className="text-2xl text-gray-900 dark:text-gray-100 mb-1">
            {industryAvg.medianLinks}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">Median</div>
          <div className="text-xs text-gray-500 mt-1">middle point</div>
        </Card>

        <Card className="text-center">
          <div className="text-2xl text-green-600 dark:text-green-400 mb-1">
            {industryAvg.avgQuality}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">Avg Quality</div>
          <div className="text-xs text-gray-500 mt-1">quality score</div>
        </Card>

        <Card className="text-center">
          <div className="text-2xl text-purple-600 dark:text-purple-400 mb-1">
            {industryAvg.avgGrowth}%
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">Avg Growth</div>
          <div className="text-xs text-gray-500 mt-1">3 months</div>
        </Card>

        <Card className="text-center">
          <div className="text-2xl text-orange-600 dark:text-orange-400 mb-1">
            {industryAvg.topGrowth}%
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">Top Growth</div>
          <div className="text-xs text-gray-500 mt-1">best performer</div>
        </Card>
      </div>

      {/* Main Chart Area */}
      <Card className="mb-6">
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <Button
              variant={viewMode === 'quadrants' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setViewMode('quadrants')}
            >
              Market Quadrants
            </Button>
            <Button
              variant={viewMode === 'growth' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setViewMode('growth')}
            >
              Growth Trajectory
            </Button>
            <Button
              variant={viewMode === 'radar' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setViewMode('radar')}
            >
              Multi-Dimensional
            </Button>
          </div>
        </div>

        {/* Scatter Chart - Market Quadrants */}
        {viewMode === 'quadrants' && (
          <div>
            <div className="w-full overflow-x-auto">
              <ResponsiveContainer width="100%" height={400} minWidth={300}>
                <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    type="number"
                    dataKey="links"
                    name="Links"
                    label={{ value: 'Number of Links (Volume)', position: 'insideBottom', offset: -10 }}
                    stroke="#6b7280"
                  />
                  <YAxis
                    type="number"
                    dataKey="quality"
                    name="Quality"
                    label={{ value: 'Quality Score', angle: -90, position: 'insideLeft' }}
                    stroke="#6b7280"
                  />
                  <Tooltip content={<CustomScatterTooltip />} />
                  <Scatter name="Customers" data={customers}>
                    {customers.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.isYou ? '#EF4444' : quadrantColors[entry.quadrant]}
                        r={entry.isYou ? 10 : 6}
                      />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </div>

            {/* Quadrant Legend */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
              {(['leaders', 'challengers', 'followers', 'niche'] as Quadrant[]).map((q) => {
                const count = customers.filter(c => c.quadrant === q).length;
                return (
                  <div
                    key={q}
                    className="p-3 rounded-lg border-2"
                    style={{ borderColor: quadrantColors[q] }}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: quadrantColors[q] }}
                      />
                      <span className="font-semibold text-gray-900 dark:text-gray-100">
                        {quadrantLabels[q]}
                      </span>
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {q === 'leaders' && 'High Vol + High Qual'}
                      {q === 'challengers' && 'High Vol + Med Qual'}
                      {q === 'followers' && 'Low Vol + Med Qual'}
                      {q === 'niche' && 'Low Vol + High Qual'}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">Count: {count}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Line Chart - Growth Trajectory */}
        {viewMode === 'growth' && (
          <div className="w-full overflow-x-auto">
            <ResponsiveContainer width="100%" height={400} minWidth={300}>
              <LineChart data={growthData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="month"
                  stroke="#6b7280"
                  label={{ value: 'Month', position: 'insideBottom', offset: -10 }}
                />
                <YAxis
                  stroke="#6b7280"
                  label={{ value: 'Number of Links', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1f2937',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="you"
                  name="You (techstartup.com)"
                  stroke="#EF4444"
                  strokeWidth={3}
                  dot={{ fill: '#EF4444', r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="competitor"
                  name={selectedCompetitor.domain}
                  stroke="#3B82F6"
                  strokeWidth={3}
                  dot={{ fill: '#3B82F6', r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="industry"
                  name="Industry Average"
                  stroke="#9CA3AF"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={{ fill: '#9CA3AF', r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Radar Chart - Multi-Dimensional */}
        {viewMode === 'radar' && (
          <div className="w-full overflow-x-auto">
            <ResponsiveContainer width="100%" height={400} minWidth={300}>
              <RadarChart data={getRadarData(yourData, selectedCompetitor)}>
                <PolarGrid stroke="#e5e7eb" />
                <PolarAngleAxis dataKey="dimension" stroke="#6b7280" />
                <PolarRadiusAxis angle={90} domain={[0, 100]} stroke="#6b7280" />
                <Radar
                  name="You"
                  dataKey="you"
                  stroke="#EF4444"
                  fill="#EF4444"
                  fillOpacity={0.3}
                  strokeWidth={2}
                />
                <Radar
                  name={selectedCompetitor.domain}
                  dataKey="competitor"
                  stroke="#3B82F6"
                  fill="#3B82F6"
                  fillOpacity={0.3}
                  strokeWidth={2}
                />
                <Radar
                  name="Industry Avg"
                  dataKey="industry"
                  stroke="#9CA3AF"
                  fill="#9CA3AF"
                  fillOpacity={0.1}
                  strokeWidth={1}
                />
                <Legend />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1f2937',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* Competitor Analysis Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Competitor Selector */}
        <Card title="Select Competitor">
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {customers
              .filter(c => !c.isYou)
              .slice(0, 8)
              .map((competitor) => (
                <button
                  key={competitor.domain}
                  onClick={() => setSelectedCompetitor(competitor)}
                  className={`w-full text-left p-3 rounded-lg border-2 transition-colors ${
                    selectedCompetitor.domain === competitor.domain
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      {competitor.domain}
                    </span>
                    <Badge variant="default">{competitor.links} links</Badge>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                    <span>Q{competitor.quality}</span>
                    <span className={competitor.growth >= 0 ? 'text-green-600' : 'text-red-600'}>
                      {competitor.growth > 0 ? '+' : ''}{competitor.growth}%
                    </span>
                  </div>
                </button>
              ))}
          </div>
        </Card>

        {/* Competitive Gaps */}
        <Card title="Competitive Gap Analysis">
          <div className="space-y-4">
            {gaps.map((gap, index) => {
              const percentage = gap.you === 0 ? 0 : (gap.gap / gap.them) * 100;
              const youWidth = (gap.you / (gap.you + gap.them)) * 100;
              
              return (
                <div key={index}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {gap.label}
                    </span>
                    <span
                      className={`text-sm font-semibold ${
                        gap.gap >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}
                    >
                      Gap: {gap.gap > 0 ? '+' : ''}{gap.gap}{gap.suffix || ''} (
                      {percentage.toFixed(1)}%)
                    </span>
                  </div>
                  
                  {/* Progress Bar */}
                  <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden flex">
                    <div
                      className="bg-red-500 flex items-center justify-center"
                      style={{ width: `${youWidth}%` }}
                    >
                      {youWidth > 15 && (
                        <span className="text-xs text-white font-semibold px-2">You</span>
                      )}
                    </div>
                    <div
                      className="bg-blue-500 flex items-center justify-center"
                      style={{ width: `${100 - youWidth}%` }}
                    >
                      {(100 - youWidth) > 15 && (
                        <span className="text-xs text-white font-semibold px-2">Them</span>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between text-xs text-gray-500 mt-1">
                    <span>You: {gap.you}{gap.suffix || ''}</span>
                    <span>Industry: {gap.industry}{gap.suffix || ''}</span>
                    <span>Them: {gap.them}{gap.suffix || ''}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* AI Insights */}
      <Card title="Actionable Insights" className="mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {insights.map((insight, index) => {
            const Icon = insight.icon;
            const bgColors = {
              success: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800',
              warning: 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800',
              info: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800',
              purple: 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800',
            };
            const iconColors = {
              success: 'text-green-600 dark:text-green-400',
              warning: 'text-yellow-600 dark:text-yellow-400',
              info: 'text-blue-600 dark:text-blue-400',
              purple: 'text-purple-600 dark:text-purple-400',
            };

            return (
              <div
                key={index}
                className={`p-4 rounded-lg border-2 ${bgColors[insight.variant]}`}
              >
                <div className="flex items-start gap-3">
                  <Icon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${iconColors[insight.variant]}`} />
                  <div>
                    <div className="font-semibold text-gray-900 dark:text-gray-100 mb-1">
                      {insight.title}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {insight.message}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Leaderboards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Top 5 by Volume */}
        <Card title="Top 5 by Volume">
          <div className="space-y-3">
            {top5Volume.map((customer, index) => (
              <div
                key={customer.domain}
                className={`flex items-center justify-between p-3 rounded-lg ${
                  customer.isYou
                    ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
                    : 'bg-gray-50 dark:bg-gray-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">
                    {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`}
                  </span>
                  <div>
                    <div className="font-semibold text-gray-900 dark:text-gray-100 text-sm">
                      {customer.domain}
                      {customer.isYou && (
                        <Badge variant="danger" className="ml-2 text-xs">You</Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-gray-900 dark:text-gray-100 font-semibold">
                  {customer.links}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Top 5 by Quality */}
        <Card title="Top 5 by Quality">
          <div className="space-y-3">
            {top5Quality.map((customer, index) => (
              <div
                key={customer.domain}
                className={`flex items-center justify-between p-3 rounded-lg ${
                  customer.isYou
                    ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
                    : 'bg-gray-50 dark:bg-gray-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">
                    {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`}
                  </span>
                  <div>
                    <div className="font-semibold text-gray-900 dark:text-gray-100 text-sm">
                      {customer.domain}
                      {customer.isYou && (
                        <Badge variant="danger" className="ml-2 text-xs">You</Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-gray-900 dark:text-gray-100 font-semibold">
                  {customer.quality}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Top 5 by Growth */}
        <Card title="Top 5 by Growth">
          <div className="space-y-3">
            {top5Growth.map((customer, index) => (
              <div
                key={customer.domain}
                className={`flex items-center justify-between p-3 rounded-lg ${
                  customer.isYou
                    ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
                    : 'bg-gray-50 dark:bg-gray-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">
                    {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`}
                  </span>
                  <div>
                    <div className="font-semibold text-gray-900 dark:text-gray-100 text-sm">
                      {customer.domain}
                      {customer.isYou && (
                        <Badge variant="danger" className="ml-2 text-xs">You</Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div
                  className={`font-semibold ${
                    customer.growth >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}
                >
                  {customer.growth > 0 ? '+' : ''}{customer.growth}%
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}