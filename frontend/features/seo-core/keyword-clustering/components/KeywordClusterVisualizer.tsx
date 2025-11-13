/**
 * Keyword Cluster Visualizer Component
 * Interactive D3.js force-directed graph for keyword clustering
 */

'use client';

import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Download,
  ZoomIn,
  ZoomOut,
  RefreshCw,
  Maximize2,
  GitMerge,
  Split,
  Search,
} from 'lucide-react';
import {
  useKeywordClusters,
  useNetworkGraph,
  useSimilarityMatrix,
  useMergeClusters,
  useSplitCluster,
  useExportClusters,
} from '../hooks';
import { KeywordCluster, NetworkNode, NetworkLink, ClusterFilter } from '../types';

interface KeywordClusterVisualizerProps {
  projectId: string;
  height?: number;
}

interface SimulationNode extends NetworkNode {
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
}

interface SimulationLink extends NetworkLink {
  source: SimulationNode | string;
  target: SimulationNode | string;
}

export function KeywordClusterVisualizer({
  projectId,
  height = 600,
}: KeywordClusterVisualizerProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [selectedNodes, setSelectedNodes] = useState<Set<string>>(new Set());
  const [hoveredNode, setHoveredNode] = useState<NetworkNode | null>(null);
  const [filters, setFilters] = useState<ClusterFilter>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [similarityThreshold, setSimilarityThreshold] = useState(0.5);
  const [zoomLevel, setZoomLevel] = useState(1);

  // Fetch data
  const { data: clustersData, isLoading: clustersLoading } = useKeywordClusters(
    projectId,
    filters
  );

  const { data: networkData, isLoading: networkLoading } = useNetworkGraph(
    projectId,
    filters
  );

  const { data: similarityData } = useSimilarityMatrix(projectId);

  const { mutate: mergeClusters } = useMergeClusters(projectId);
  const { mutate: exportClusters, isPending: exporting } = useExportClusters(projectId);

  // Filter network data
  const filteredNetworkData = useMemo(() => {
    if (!networkData) return null;

    let nodes = networkData.nodes;
    let links = networkData.links;

    // Filter by search term
    if (searchTerm) {
      const matchingNodes = nodes.filter((n) =>
        n.label.toLowerCase().includes(searchTerm.toLowerCase())
      );
      const matchingNodeIds = new Set(matchingNodes.map((n) => n.id));
      nodes = matchingNodes;
      links = links.filter(
        (l) =>
          matchingNodeIds.has(typeof l.source === 'string' ? l.source : l.source.id) &&
          matchingNodeIds.has(typeof l.target === 'string' ? l.target : l.target.id)
      );
    }

    // Filter by similarity threshold
    links = links.filter((l) => l.similarity >= similarityThreshold);

    return { nodes, links };
  }, [networkData, searchTerm, similarityThreshold]);

  // Initialize D3 visualization
  useEffect(() => {
    if (!svgRef.current || !filteredNetworkData || !containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const svg = d3.select(svgRef.current);

    // Clear previous content
    svg.selectAll('*').remove();

    const g = svg.append('g');

    // Create simulation
    const simulation = d3
      .forceSimulation<SimulationNode>(filteredNetworkData.nodes as SimulationNode[])
      .force(
        'link',
        d3
          .forceLink<SimulationNode, SimulationLink>(filteredNetworkData.links as SimulationLink[])
          .id((d) => d.id)
          .distance((d) => 100 * (1 - d.similarity))
      )
      .force('charge', d3.forceManyBody().strength(-300))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(30));

    // Create links
    const link = g
      .append('g')
      .selectAll('line')
      .data(filteredNetworkData.links)
      .join('line')
      .attr('stroke', '#999')
      .attr('stroke-opacity', 0.6)
      .attr('stroke-width', (d) => Math.sqrt(d.similarity) * 3);

    // Create nodes
    const node = g
      .append('g')
      .selectAll('g')
      .data(filteredNetworkData.nodes)
      .join('g')
      .call(
        d3
          .drag<any, SimulationNode>()
          .on('start', dragstarted)
          .on('drag', dragged)
          .on('end', dragended)
      );

    // Node circles
    node
      .append('circle')
      .attr('r', (d) => Math.sqrt(d.value) * 2 + 5)
      .attr('fill', (d) => {
        const cluster = clustersData?.data.find((c) => c.id === d.clusterId);
        return cluster?.color || '#3b82f6';
      })
      .attr('stroke', '#fff')
      .attr('stroke-width', 2)
      .on('click', (event, d) => {
        event.stopPropagation();
        setSelectedNodes((prev) => {
          const newSet = new Set(prev);
          if (newSet.has(d.id)) {
            newSet.delete(d.id);
          } else {
            newSet.add(d.id);
          }
          return newSet;
        });
      })
      .on('mouseenter', (event, d) => {
        setHoveredNode(d);
      })
      .on('mouseleave', () => {
        setHoveredNode(null);
      });

    // Node labels
    node
      .append('text')
      .text((d) => d.label)
      .attr('x', 0)
      .attr('y', 0)
      .attr('text-anchor', 'middle')
      .attr('dy', (d) => Math.sqrt(d.value) * 2 + 18)
      .attr('font-size', '10px')
      .attr('fill', '#374151')
      .attr('pointer-events', 'none');

    // Simulation tick
    simulation.on('tick', () => {
      link
        .attr('x1', (d: any) => d.source.x)
        .attr('y1', (d: any) => d.source.y)
        .attr('x2', (d: any) => d.target.x)
        .attr('y2', (d: any) => d.target.y);

      node.attr('transform', (d: any) => `translate(${d.x},${d.y})`);
    });

    // Zoom behavior
    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
        setZoomLevel(event.transform.k);
      });

    svg.call(zoom);

    // Drag functions
    function dragstarted(event: any, d: SimulationNode) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
    }

    function dragged(event: any, d: SimulationNode) {
      d.fx = event.x;
      d.fy = event.y;
    }

    function dragended(event: any, d: SimulationNode) {
      if (!event.active) simulation.alphaTarget(0);
      d.fx = null;
      d.fy = null;
    }

    // Cleanup
    return () => {
      simulation.stop();
    };
  }, [filteredNetworkData, clustersData, height]);

  const handleZoomIn = () => {
    if (svgRef.current) {
      const svg = d3.select(svgRef.current);
      svg.transition().call(d3.zoom<SVGSVGElement, unknown>().scaleBy as any, 1.3);
    }
  };

  const handleZoomOut = () => {
    if (svgRef.current) {
      const svg = d3.select(svgRef.current);
      svg.transition().call(d3.zoom<SVGSVGElement, unknown>().scaleBy as any, 0.7);
    }
  };

  const handleReset = () => {
    if (svgRef.current) {
      const svg = d3.select(svgRef.current);
      svg
        .transition()
        .duration(750)
        .call(
          d3.zoom<SVGSVGElement, unknown>().transform as any,
          d3.zoomIdentity
        );
    }
  };

  const handleMergeSelected = () => {
    if (selectedNodes.size < 2) {
      alert('Please select at least 2 nodes to merge');
      return;
    }

    const selectedClusters = Array.from(selectedNodes)
      .map((nodeId) => {
        const node = filteredNetworkData?.nodes.find((n) => n.id === nodeId);
        return node?.clusterId;
      })
      .filter((id) => id !== undefined) as string[];

    if (selectedClusters.length < 2) {
      alert('Selected nodes must belong to different clusters');
      return;
    }

    mergeClusters({
      sourceClusterId: selectedClusters[0],
      targetClusterId: selectedClusters[1],
    });

    setSelectedNodes(new Set());
  };

  const handleExport = () => {
    exportClusters({
      format: 'xlsx',
      includeSimilarity: true,
      includeAnalytics: true,
    });
  };

  if (clustersLoading || networkLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Keyword Cluster Map</h2>
          <p className="text-gray-600 mt-1">
            Interactive visualization of keyword relationships
          </p>
        </div>
        <Button onClick={handleExport} disabled={exporting}>
          <Download className="w-4 h-4 mr-2" />
          {exporting ? 'Exporting...' : 'Export'}
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Clusters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{clustersData?.total || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Keywords</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {clustersData?.analytics.totalKeywords || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Avg Cluster Size</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {clustersData?.analytics.averageClusterSize.toFixed(1) || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Quality Score</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {clustersData?.analytics.qualityScore || 0}%
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Controls */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search keywords..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">
                Similarity Threshold: {(similarityThreshold * 100).toFixed(0)}%
              </label>
              <Slider
                value={[similarityThreshold]}
                onValueChange={(value) => setSimilarityThreshold(value[0])}
                min={0}
                max={1}
                step={0.05}
              />
            </div>
            <div className="flex items-center gap-2">
              <Button onClick={handleZoomIn} variant="outline" size="sm">
                <ZoomIn className="w-4 h-4" />
              </Button>
              <Button onClick={handleZoomOut} variant="outline" size="sm">
                <ZoomOut className="w-4 h-4" />
              </Button>
              <Button onClick={handleReset} variant="outline" size="sm">
                <RefreshCw className="w-4 h-4" />
              </Button>
              <Button
                onClick={handleMergeSelected}
                variant="outline"
                size="sm"
                disabled={selectedNodes.size < 2}
              >
                <GitMerge className="w-4 h-4 mr-2" />
                Merge ({selectedNodes.size})
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Visualization */}
      <Card>
        <CardContent className="p-0">
          <div ref={containerRef} className="relative w-full">
            <svg
              ref={svgRef}
              width="100%"
              height={height}
              className="border rounded-lg bg-gray-50"
            />

            {/* Node Info Tooltip */}
            {hoveredNode && (
              <div
                className="absolute bg-white border border-gray-200 rounded-lg shadow-lg p-4 z-10"
                style={{
                  left: '50%',
                  top: 20,
                  transform: 'translateX(-50%)',
                }}
              >
                <h4 className="font-semibold text-lg mb-2">{hoveredNode.label}</h4>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-gray-600">Search Volume:</span>
                    <span className="font-medium">
                      {hoveredNode.searchVolume.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-gray-600">Difficulty:</span>
                    <Badge
                      variant={
                        hoveredNode.difficulty < 30
                          ? 'default'
                          : hoveredNode.difficulty < 60
                          ? 'secondary'
                          : 'destructive'
                      }
                    >
                      {hoveredNode.difficulty}
                    </Badge>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-gray-600">Group:</span>
                    <span className="font-medium">{hoveredNode.group}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Zoom Level Indicator */}
            <div className="absolute bottom-4 right-4 bg-white border border-gray-200 rounded-lg px-3 py-1 text-sm">
              Zoom: {(zoomLevel * 100).toFixed(0)}%
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cluster Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {clustersData?.data.map((cluster) => (
          <Card key={cluster.id} className="border-l-4" style={{ borderLeftColor: cluster.color }}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>{cluster.name}</span>
                <Badge>{cluster.keywordCount} keywords</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Volume:</span>
                  <span className="font-medium">
                    {cluster.totalSearchVolume.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Avg Difficulty:</span>
                  <Badge
                    variant={
                      cluster.averageDifficulty < 30
                        ? 'default'
                        : cluster.averageDifficulty < 60
                        ? 'secondary'
                        : 'destructive'
                    }
                  >
                    {cluster.averageDifficulty.toFixed(1)}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Intent:</span>
                  <Badge variant="outline">{cluster.dominantIntent}</Badge>
                </div>
                <div className="mt-3">
                  <span className="text-gray-600 text-xs">Pillar Keyword:</span>
                  <p className="font-medium mt-1">{cluster.pillarKeyword.keyword}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Legend */}
      <Card>
        <CardHeader>
          <CardTitle>Legend</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            {clustersData?.data.map((cluster) => (
              <div key={cluster.id} className="flex items-center gap-2">
                <div
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: cluster.color }}
                />
                <span className="text-sm">{cluster.name}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
