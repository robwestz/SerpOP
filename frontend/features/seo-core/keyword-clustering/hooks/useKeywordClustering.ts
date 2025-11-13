/**
 * Keyword Clustering Hooks
 * React Query hooks for keyword clustering and topic management
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { clusteringAPIService } from '../services/clustering-api.service';
import {
  KeywordCluster,
  Topic,
  ClusterFilter,
  TopicFilter,
  ClusteringConfig,
  ClusterMergeRequest,
  ClusterSplitRequest,
  KeywordMoveRequest,
  ClusterExport,
} from '../types';
import { toast } from 'sonner';

// Query keys
export const clusteringKeys = {
  all: ['keyword-clustering'] as const,
  clusters: () => [...clusteringKeys.all, 'clusters'] as const,
  cluster: (projectId: string, clusterId: string) =>
    [...clusteringKeys.clusters(), projectId, clusterId] as const,
  clusterList: (projectId: string, filters?: ClusterFilter) =>
    [...clusteringKeys.clusters(), projectId, 'list', filters] as const,
  topics: () => [...clusteringKeys.all, 'topics'] as const,
  topic: (projectId: string, topicId: string) =>
    [...clusteringKeys.topics(), projectId, topicId] as const,
  topicList: (projectId: string, filters?: TopicFilter) =>
    [...clusteringKeys.topics(), projectId, 'list', filters] as const,
  similarity: (projectId: string, keywordIds?: string[]) =>
    [...clusteringKeys.all, 'similarity', projectId, keywordIds] as const,
  network: (projectId: string, filters?: ClusterFilter) =>
    [...clusteringKeys.all, 'network', projectId, filters] as const,
  mapping: (projectId: string, topicId: string) =>
    [...clusteringKeys.all, 'mapping', projectId, topicId] as const,
  gaps: (projectId: string, topicId?: string) =>
    [...clusteringKeys.all, 'gaps', projectId, topicId] as const,
  authority: (projectId: string, topicId: string) =>
    [...clusteringKeys.all, 'authority', projectId, topicId] as const,
};

/**
 * Fetch keyword clusters
 */
export function useKeywordClusters(
  projectId: string,
  filters?: ClusterFilter,
  page: number = 1,
  pageSize: number = 50,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: clusteringKeys.clusterList(projectId, filters),
    queryFn: () => clusteringAPIService.getClusters(projectId, filters, page, pageSize),
    enabled: enabled && !!projectId,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Fetch single cluster
 */
export function useCluster(
  projectId: string,
  clusterId: string,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: clusteringKeys.cluster(projectId, clusterId),
    queryFn: () => clusteringAPIService.getCluster(projectId, clusterId),
    enabled: enabled && !!projectId && !!clusterId,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Fetch network graph
 */
export function useNetworkGraph(
  projectId: string,
  filters?: ClusterFilter,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: clusteringKeys.network(projectId, filters),
    queryFn: () => clusteringAPIService.getNetworkGraph(projectId, filters),
    enabled: enabled && !!projectId,
    staleTime: 10 * 60 * 1000,
  });
}

/**
 * Fetch similarity matrix
 */
export function useSimilarityMatrix(
  projectId: string,
  keywordIds?: string[],
  enabled: boolean = true
) {
  return useQuery({
    queryKey: clusteringKeys.similarity(projectId, keywordIds),
    queryFn: () => clusteringAPIService.getSimilarityMatrix(projectId, keywordIds),
    enabled: enabled && !!projectId,
    staleTime: 10 * 60 * 1000,
  });
}

/**
 * Fetch topics
 */
export function useTopics(
  projectId: string,
  filters?: TopicFilter,
  page: number = 1,
  pageSize: number = 50,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: clusteringKeys.topicList(projectId, filters),
    queryFn: () => clusteringAPIService.getTopics(projectId, filters, page, pageSize),
    enabled: enabled && !!projectId,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Fetch single topic
 */
export function useTopic(
  projectId: string,
  topicId: string,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: clusteringKeys.topic(projectId, topicId),
    queryFn: () => clusteringAPIService.getTopic(projectId, topicId),
    enabled: enabled && !!projectId && !!topicId,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Fetch topic mapping
 */
export function useTopicMapping(
  projectId: string,
  topicId: string,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: clusteringKeys.mapping(projectId, topicId),
    queryFn: () => clusteringAPIService.getTopicMapping(projectId, topicId),
    enabled: enabled && !!projectId && !!topicId,
    staleTime: 10 * 60 * 1000,
  });
}

/**
 * Fetch content gaps
 */
export function useContentGaps(
  projectId: string,
  topicId?: string,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: clusteringKeys.gaps(projectId, topicId),
    queryFn: () => clusteringAPIService.getContentGaps(projectId, topicId),
    enabled: enabled && !!projectId,
    staleTime: 10 * 60 * 1000,
  });
}

/**
 * Fetch topical authority
 */
export function useTopicalAuthority(
  projectId: string,
  topicId: string,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: clusteringKeys.authority(projectId, topicId),
    queryFn: () => clusteringAPIService.calculateTopicalAuthority(projectId, topicId),
    enabled: enabled && !!projectId && !!topicId,
    staleTime: 10 * 60 * 1000,
  });
}

/**
 * Create cluster
 */
export function useCreateCluster(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { name: string; keywordIds: string[]; method: string; color?: string }) =>
      clusteringAPIService.createCluster(projectId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: clusteringKeys.clusters() });
      toast.success('Cluster created successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to create cluster');
    },
  });
}

/**
 * Update cluster
 */
export function useUpdateCluster(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { clusterId: string; updates: Partial<KeywordCluster> }) =>
      clusteringAPIService.updateCluster(projectId, data.clusterId, data.updates),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: clusteringKeys.clusters() });
      queryClient.setQueryData(
        clusteringKeys.cluster(projectId, data.id),
        data
      );
      toast.success('Cluster updated successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to update cluster');
    },
  });
}

/**
 * Delete cluster
 */
export function useDeleteCluster(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (clusterId: string) =>
      clusteringAPIService.deleteCluster(projectId, clusterId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: clusteringKeys.clusters() });
      toast.success('Cluster deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to delete cluster');
    },
  });
}

/**
 * Auto-cluster keywords
 */
export function useAutoCluster(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (config: ClusteringConfig) =>
      clusteringAPIService.autoCluster(projectId, config),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: clusteringKeys.clusters() });
      toast.success('Auto-clustering started');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to start auto-clustering');
    },
  });
}

/**
 * Merge clusters
 */
export function useMergeClusters(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: ClusterMergeRequest) =>
      clusteringAPIService.mergeClusters(projectId, request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: clusteringKeys.clusters() });
      toast.success('Clusters merged successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to merge clusters');
    },
  });
}

/**
 * Split cluster
 */
export function useSplitCluster(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: ClusterSplitRequest) =>
      clusteringAPIService.splitCluster(projectId, request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: clusteringKeys.clusters() });
      toast.success('Cluster split successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to split cluster');
    },
  });
}

/**
 * Move keyword
 */
export function useMoveKeyword(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: KeywordMoveRequest) =>
      clusteringAPIService.moveKeyword(projectId, request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: clusteringKeys.clusters() });
      toast.success('Keyword moved successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to move keyword');
    },
  });
}

/**
 * Create topic
 */
export function useCreateTopic(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { name: string; description?: string; clusterIds?: string[] }) =>
      clusteringAPIService.createTopic(projectId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: clusteringKeys.topics() });
      toast.success('Topic created successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to create topic');
    },
  });
}

/**
 * Update topic
 */
export function useUpdateTopic(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { topicId: string; updates: Partial<Topic> }) =>
      clusteringAPIService.updateTopic(projectId, data.topicId, data.updates),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: clusteringKeys.topics() });
      queryClient.setQueryData(
        clusteringKeys.topic(projectId, data.id),
        data
      );
      toast.success('Topic updated successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to update topic');
    },
  });
}

/**
 * Delete topic
 */
export function useDeleteTopic(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (topicId: string) =>
      clusteringAPIService.deleteTopic(projectId, topicId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: clusteringKeys.topics() });
      toast.success('Topic deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to delete topic');
    },
  });
}

/**
 * Export clusters
 */
export function useExportClusters(projectId: string) {
  return useMutation({
    mutationFn: (exportConfig: ClusterExport) =>
      clusteringAPIService.exportClusters(projectId, exportConfig),
    onSuccess: (blob, variables) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `keyword-clusters.${variables.format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Clusters exported successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to export clusters');
    },
  });
}
