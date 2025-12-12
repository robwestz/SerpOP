/**
 * @fileoverview Pipeline Node Executor
 * 
 * Handles execution of individual pipeline nodes.
 * Each node type has specialized handling:
 * - Trigger nodes (manual, schedule, webhook)
 * - Action nodes (BACOWR, SIE-X, API calls)
 * - Transform nodes (data manipulation)
 * - Condition nodes (branching logic)
 * - Output nodes (results, notifications)
 */

import { Injectable, Logger } from '@nestjs/common';
import { PipelineNode, NodeType } from '../entities/pipeline.entity';
import { BacowrClientService } from '../../integrations/bacowr/bacowr-client.service';
import { SieXClientService } from '../../integrations/sie-x/sie-x-client.service';
import { SerpClientService } from '../../integrations/serp/serp-client.service';
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';

// ═══════════════════════════════════════════════════════════════════════════
// INTERFACES
// ═══════════════════════════════════════════════════════════════════════════

export interface ExecutionContext {
  runId: string;
  tenantId: string;
  userId: string;
  variables: Record<string, any>;
  secrets: Record<string, string>;
  getNodeOutput: (nodeId: string) => any;
  setNodeOutput: (nodeId: string, output: any) => void;
  getOutputs: () => Record<string, any>;
  log: (message: string, level?: 'info' | 'warn' | 'error') => void;
}

// ═══════════════════════════════════════════════════════════════════════════
// SERVICE
// ═══════════════════════════════════════════════════════════════════════════

@Injectable()
export class PipelineNodeExecutor {
  private readonly logger = new Logger(PipelineNodeExecutor.name);

  constructor(
    private readonly bacowr: BacowrClientService,
    private readonly sieX: SieXClientService,
    private readonly serp: SerpClientService,
    private readonly http: HttpService,
  ) {}

  /**
   * Execute a node based on its type
   */
  async execute(
    node: PipelineNode,
    inputs: Record<string, any>,
    context: ExecutionContext,
  ): Promise<any> {
    this.logger.debug(`Executing node ${node.id} (${node.type}: ${node.name})`);
    context.log(`Starting: ${node.name}`);

    const config = this.interpolateConfig(node.config || {}, inputs, context);

    switch (node.type) {
      // ═════════════════════════════════════════════════════════════════════
      // TRIGGER NODES
      // ═════════════════════════════════════════════════════════════════════
      case NodeType.TRIGGER_MANUAL:
        return this.executeTriggerManual(config, inputs);

      case NodeType.TRIGGER_SCHEDULE:
        return this.executeTriggerSchedule(config, inputs);

      case NodeType.TRIGGER_WEBHOOK:
        return this.executeTriggerWebhook(config, inputs);

      // ═════════════════════════════════════════════════════════════════════
      // AI/ML ACTION NODES
      // ═════════════════════════════════════════════════════════════════════
      case NodeType.ACTION_CONTENT_GENERATE:
        return this.executeContentGenerate(config, inputs, context);

      case NodeType.ACTION_CONTENT_REWRITE:
        return this.executeContentRewrite(config, inputs, context);

      case NodeType.ACTION_ANALYZE_ENTITIES:
        return this.executeAnalyzeEntities(config, inputs, context);

      case NodeType.ACTION_GAP_ANALYSIS:
        return this.executeGapAnalysis(config, inputs, context);

      case NodeType.ACTION_GENERATE_PATCH:
        return this.executeGeneratePatch(config, inputs, context);

      case NodeType.ACTION_CLUSTER_KEYWORDS:
        return this.executeClusterKeywords(config, inputs, context);

      case NodeType.ACTION_CLASSIFY_INTENT:
        return this.executeClassifyIntent(config, inputs, context);

      // ═════════════════════════════════════════════════════════════════════
      // SEO ACTION NODES
      // ═════════════════════════════════════════════════════════════════════
      case NodeType.ACTION_SERP_CHECK:
        return this.executeSerpCheck(config, inputs, context);

      case NodeType.ACTION_RANK_TRACK:
        return this.executeRankTrack(config, inputs, context);

      case NodeType.ACTION_BACKLINK_CHECK:
        return this.executeBacklinkCheck(config, inputs, context);

      case NodeType.ACTION_ANALYZE_PUBLISHER:
        return this.executeAnalyzePublisher(config, inputs, context);

      // ═════════════════════════════════════════════════════════════════════
      // INTEGRATION ACTION NODES
      // ═════════════════════════════════════════════════════════════════════
      case NodeType.ACTION_HTTP_REQUEST:
        return this.executeHttpRequest(config, inputs, context);

      case NodeType.ACTION_WEBHOOK_CALL:
        return this.executeWebhookCall(config, inputs, context);

      // ═════════════════════════════════════════════════════════════════════
      // TRANSFORM NODES
      // ═════════════════════════════════════════════════════════════════════
      case NodeType.TRANSFORM_MAP:
        return this.executeTransformMap(config, inputs);

      case NodeType.TRANSFORM_FILTER:
        return this.executeTransformFilter(config, inputs);

      case NodeType.TRANSFORM_AGGREGATE:
        return this.executeTransformAggregate(config, inputs);

      case NodeType.TRANSFORM_MERGE:
        return this.executeTransformMerge(config, inputs);

      case NodeType.TRANSFORM_SPLIT:
        return this.executeTransformSplit(config, inputs);

      case NodeType.TRANSFORM_TEMPLATE:
        return this.executeTransformTemplate(config, inputs, context);

      // ═════════════════════════════════════════════════════════════════════
      // CONDITION NODES
      // ═════════════════════════════════════════════════════════════════════
      case NodeType.CONDITION_IF:
        return this.executeConditionIf(config, inputs);

      case NodeType.CONDITION_SWITCH:
        return this.executeConditionSwitch(config, inputs);

      case NodeType.CONDITION_LOOP:
        return this.executeConditionLoop(config, inputs, node, context);

      // ═════════════════════════════════════════════════════════════════════
      // OUTPUT NODES
      // ═════════════════════════════════════════════════════════════════════
      case NodeType.OUTPUT_RESULT:
        return this.executeOutputResult(config, inputs, context);

      case NodeType.OUTPUT_NOTIFY:
        return this.executeOutputNotify(config, inputs, context);

      case NodeType.OUTPUT_STORE:
        return this.executeOutputStore(config, inputs, context);

      default:
        throw new Error(`Unknown node type: ${node.type}`);
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TRIGGER IMPLEMENTATIONS
  // ═══════════════════════════════════════════════════════════════════════════

  private async executeTriggerManual(config: any, inputs: any): Promise<any> {
    return {
      triggered: true,
      triggeredAt: new Date().toISOString(),
      triggerType: 'manual',
      inputData: inputs,
    };
  }

  private async executeTriggerSchedule(config: any, inputs: any): Promise<any> {
    return {
      triggered: true,
      triggeredAt: new Date().toISOString(),
      triggerType: 'schedule',
      schedule: config.schedule,
      inputData: inputs,
    };
  }

  private async executeTriggerWebhook(config: any, inputs: any): Promise<any> {
    return {
      triggered: true,
      triggeredAt: new Date().toISOString(),
      triggerType: 'webhook',
      payload: inputs,
    };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // AI/ML ACTION IMPLEMENTATIONS
  // ═══════════════════════════════════════════════════════════════════════════

  private async executeContentGenerate(
    config: any,
    inputs: any,
    context: ExecutionContext,
  ): Promise<any> {
    context.log('Generating content via BACOWR');

    const result = await this.bacowr.generateContent({
      topic: config.topic || inputs.topic,
      keyword: config.keyword || inputs.keyword,
      targetUrl: config.targetUrl || inputs.targetUrl,
      tone: config.tone || 'Professional',
      wordCount: config.wordCount || 1200,
      requiredEntities: config.requiredEntities || inputs.requiredEntities || [],
      publisherProfile: config.publisherProfile || inputs.publisherProfile,
    });

    context.log(`Generated: "${result.title}" (${result.totalWordCount} words, score: ${result.qualityScore})`);

    return result;
  }

  private async executeContentRewrite(
    config: any,
    inputs: any,
    context: ExecutionContext,
  ): Promise<any> {
    context.log('Rewriting content via BACOWR');

    const result = await this.bacowr.rewriteContent({
      content: config.content || inputs.content || inputs.default?.content,
      instructions: config.instructions || inputs.instructions,
      preserveLength: config.preserveLength,
      preserveTone: config.preserveTone,
    });

    return result;
  }

  private async executeAnalyzeEntities(
    config: any,
    inputs: any,
    context: ExecutionContext,
  ): Promise<any> {
    context.log('Analyzing entities via SIE-X');

    const content = config.content || inputs.content || inputs.default?.content;
    const result = await this.sieX.analyzeContent({
      content,
      language: config.language,
      extractEntities: true,
      includeTopics: config.includeTopics !== false,
    });

    context.log(`Found ${result.entities.length} entities, ${result.topics.length} topics`);

    return result;
  }

  private async executeGapAnalysis(
    config: any,
    inputs: any,
    context: ExecutionContext,
  ): Promise<any> {
    context.log('Running content gap analysis');

    const result = await this.sieX.analyzeContentGap({
      targetContent: config.targetContent || inputs.content,
      targetUrl: config.targetUrl || inputs.targetUrl,
      keyword: config.keyword || inputs.keyword,
      competitorUrls: config.competitorUrls || inputs.competitorUrls,
      competitorContents: config.competitorContents || inputs.competitorContents,
    });

    context.log(`Gap analysis: ${result.missingEntities.length} missing entities, coverage: ${(result.coverageScore * 100).toFixed(1)}%`);

    return result;
  }

  private async executeGeneratePatch(
    config: any,
    inputs: any,
    context: ExecutionContext,
  ): Promise<any> {
    context.log('Generating content patch via BACOWR');

    const result = await this.bacowr.patchContent({
      existingContent: config.existingContent || inputs.content,
      missingEntities: config.missingEntities || inputs.missingEntities || inputs.default?.missingEntities?.map((e: any) => e.text),
      keyword: config.keyword || inputs.keyword,
      insertionPoint: config.insertionPoint || 'auto',
    });

    return result;
  }

  private async executeClusterKeywords(
    config: any,
    inputs: any,
    context: ExecutionContext,
  ): Promise<any> {
    context.log('Clustering keywords via SIE-X');

    const keywords = config.keywords || inputs.keywords || inputs.default;
    const documents = keywords.map((kw: string, i: number) => ({
      id: `kw-${i}`,
      content: kw,
    }));

    const result = await this.sieX.clusterDocuments({
      documents,
      numClusters: config.numClusters,
      method: config.method || 'kmeans',
    });

    return result;
  }

  private async executeClassifyIntent(
    config: any,
    inputs: any,
    context: ExecutionContext,
  ): Promise<any> {
    context.log('Classifying search intent');

    const keywords = config.keywords || inputs.keywords || [inputs.keyword];
    
    // Use SIE-X for semantic analysis
    const results = await Promise.all(
      keywords.map(async (keyword: string) => {
        const analysis = await this.sieX.analyzeContent({
          content: keyword,
          extractEntities: false,
          includeTopics: true,
        });

        // Simple intent classification based on topics
        const intent = this.classifyIntentFromTopics(keyword, analysis.topics);

        return {
          keyword,
          intent,
          confidence: 0.85,
        };
      })
    );

    return results;
  }

  private classifyIntentFromTopics(keyword: string, topics: any[]): string {
    const lower = keyword.toLowerCase();

    if (lower.includes('buy') || lower.includes('price') || lower.includes('discount')) {
      return 'transactional';
    }
    if (lower.includes('how') || lower.includes('what') || lower.includes('why')) {
      return 'informational';
    }
    if (lower.includes('best') || lower.includes('top') || lower.includes('review')) {
      return 'commercial';
    }

    return 'informational';
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // SEO ACTION IMPLEMENTATIONS
  // ═══════════════════════════════════════════════════════════════════════════

  private async executeSerpCheck(
    config: any,
    inputs: any,
    context: ExecutionContext,
  ): Promise<any> {
    context.log('Checking SERP');

    const keyword = config.keyword || inputs.keyword;
    const result = await this.serp.getFullSerpData(keyword, {
      location: config.location,
      device: config.device,
      limit: config.limit || 10,
    });

    context.log(`SERP for "${keyword}": ${result.results.length} results`);

    return result;
  }

  private async executeRankTrack(
    config: any,
    inputs: any,
    context: ExecutionContext,
  ): Promise<any> {
    context.log('Tracking ranking position');

    const keyword = config.keyword || inputs.keyword;
    const targetUrl = config.targetUrl || inputs.targetUrl;

    const result = await this.serp.getRankingPosition(keyword, targetUrl, {
      location: config.location,
      device: config.device,
    });

    context.log(`Ranking for "${keyword}": position ${result.position || 'not found'}`);

    return result;
  }

  private async executeBacklinkCheck(
    config: any,
    inputs: any,
    context: ExecutionContext,
  ): Promise<any> {
    context.log('Checking backlinks');

    // This would integrate with Ahrefs/Moz API
    // For now, return placeholder
    return {
      domain: config.domain || inputs.domain,
      totalBacklinks: 0,
      referringDomains: 0,
      domainRating: 0,
      note: 'Integrate with Ahrefs/Moz API for real data',
    };
  }

  private async executeAnalyzePublisher(
    config: any,
    inputs: any,
    context: ExecutionContext,
  ): Promise<any> {
    context.log('Analyzing publisher profile');

    const publisherUrl = config.publisherUrl || inputs.publisherUrl;
    const result = await this.bacowr.analyzePublisher(publisherUrl);

    context.log(`Publisher: ${result.name} (${result.category})`);

    return result;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // INTEGRATION ACTION IMPLEMENTATIONS
  // ═══════════════════════════════════════════════════════════════════════════

  private async executeHttpRequest(
    config: any,
    inputs: any,
    context: ExecutionContext,
  ): Promise<any> {
    context.log(`HTTP ${config.method || 'GET'} ${config.url}`);

    const response = await lastValueFrom(
      this.http.request({
        method: config.method || 'GET',
        url: this.interpolateString(config.url, inputs, context),
        headers: config.headers,
        data: config.body,
        timeout: config.timeout || 30000,
      })
    );

    return {
      status: response.status,
      data: response.data,
      headers: response.headers,
    };
  }

  private async executeWebhookCall(
    config: any,
    inputs: any,
    context: ExecutionContext,
  ): Promise<any> {
    context.log(`Calling webhook: ${config.url}`);

    const response = await lastValueFrom(
      this.http.post(config.url, inputs, {
        headers: {
          'Content-Type': 'application/json',
          ...config.headers,
        },
        timeout: config.timeout || 30000,
      })
    );

    return {
      status: response.status,
      data: response.data,
    };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TRANSFORM IMPLEMENTATIONS
  // ═══════════════════════════════════════════════════════════════════════════

  private async executeTransformMap(config: any, inputs: any): Promise<any> {
    const data = inputs.default || inputs.data || inputs;
    const mapping = config.mapping || {};

    if (Array.isArray(data)) {
      return data.map(item => this.applyMapping(item, mapping));
    }

    return this.applyMapping(data, mapping);
  }

  private applyMapping(item: any, mapping: Record<string, string>): any {
    const result: Record<string, any> = {};

    for (const [target, source] of Object.entries(mapping)) {
      const value = this.getNestedValue(item, source);
      this.setNestedValue(result, target, value);
    }

    return result;
  }

  private async executeTransformFilter(config: any, inputs: any): Promise<any> {
    const data = inputs.default || inputs.data || inputs;

    if (!Array.isArray(data)) {
      return data;
    }

    const condition = config.condition;

    return data.filter(item => {
      return this.evaluateCondition(condition, item);
    });
  }

  private async executeTransformAggregate(config: any, inputs: any): Promise<any> {
    const data = inputs.default || inputs.data || inputs;

    if (!Array.isArray(data)) {
      return data;
    }

    const operation = config.operation || 'count';
    const field = config.field;

    switch (operation) {
      case 'count':
        return { count: data.length };
      case 'sum':
        return { sum: data.reduce((acc, item) => acc + (Number(item[field]) || 0), 0) };
      case 'avg':
        const sum = data.reduce((acc, item) => acc + (Number(item[field]) || 0), 0);
        return { avg: sum / data.length };
      case 'min':
        return { min: Math.min(...data.map(item => Number(item[field]) || 0)) };
      case 'max':
        return { max: Math.max(...data.map(item => Number(item[field]) || 0)) };
      case 'group':
        const groups: Record<string, any[]> = {};
        for (const item of data) {
          const key = item[field];
          if (!groups[key]) groups[key] = [];
          groups[key].push(item);
        }
        return groups;
      default:
        return data;
    }
  }

  private async executeTransformMerge(config: any, inputs: any): Promise<any> {
    // Merge all inputs into single object/array
    const keys = Object.keys(inputs);
    
    if (keys.every(k => Array.isArray(inputs[k]))) {
      // Merge arrays
      return keys.flatMap(k => inputs[k]);
    }

    // Merge objects
    return keys.reduce((acc, k) => ({ ...acc, ...inputs[k] }), {});
  }

  private async executeTransformSplit(config: any, inputs: any): Promise<any> {
    const data = inputs.default || inputs.data || inputs;
    const by = config.by || config.field;

    if (Array.isArray(data)) {
      const chunks = [];
      const chunkSize = config.chunkSize || 10;
      for (let i = 0; i < data.length; i += chunkSize) {
        chunks.push(data.slice(i, i + chunkSize));
      }
      return { chunks };
    }

    return data;
  }

  private async executeTransformTemplate(
    config: any,
    inputs: any,
    context: ExecutionContext,
  ): Promise<any> {
    const template = config.template;
    return this.interpolateString(template, inputs, context);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // CONDITION IMPLEMENTATIONS
  // ═══════════════════════════════════════════════════════════════════════════

  private async executeConditionIf(config: any, inputs: any): Promise<any> {
    const condition = config.condition;
    const result = this.evaluateCondition(condition, inputs);

    return {
      condition: result,
      branch: result ? 'true' : 'false',
      data: inputs,
    };
  }

  private async executeConditionSwitch(config: any, inputs: any): Promise<any> {
    const value = this.getNestedValue(inputs, config.field);
    const cases = config.cases || {};

    const matchedCase = Object.keys(cases).find(k => k === String(value));

    return {
      value,
      branch: matchedCase || 'default',
      data: inputs,
    };
  }

  private async executeConditionLoop(
    config: any,
    inputs: any,
    node: PipelineNode,
    context: ExecutionContext,
  ): Promise<any> {
    const items = inputs.default || inputs.items || inputs;

    if (!Array.isArray(items)) {
      return items;
    }

    context.log(`Looping over ${items.length} items`);

    const results = [];
    for (const item of items) {
      results.push(item);
    }

    return results;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // OUTPUT IMPLEMENTATIONS
  // ═══════════════════════════════════════════════════════════════════════════

  private async executeOutputResult(
    config: any,
    inputs: any,
    context: ExecutionContext,
  ): Promise<any> {
    context.log('Collecting results');

    return {
      success: true,
      data: inputs,
      timestamp: new Date().toISOString(),
    };
  }

  private async executeOutputNotify(
    config: any,
    inputs: any,
    context: ExecutionContext,
  ): Promise<any> {
    context.log(`Sending notification: ${config.channel || 'default'}`);

    // Would integrate with notification service
    return {
      sent: true,
      channel: config.channel,
      message: config.message,
      data: inputs,
    };
  }

  private async executeOutputStore(
    config: any,
    inputs: any,
    context: ExecutionContext,
  ): Promise<any> {
    context.log(`Storing data: ${config.destination || 'database'}`);

    // Would integrate with storage service
    return {
      stored: true,
      destination: config.destination,
      recordCount: Array.isArray(inputs) ? inputs.length : 1,
    };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // UTILITY METHODS
  // ═══════════════════════════════════════════════════════════════════════════

  private interpolateConfig(
    config: any,
    inputs: any,
    context: ExecutionContext,
  ): any {
    if (typeof config === 'string') {
      return this.interpolateString(config, inputs, context);
    }

    if (Array.isArray(config)) {
      return config.map(item => this.interpolateConfig(item, inputs, context));
    }

    if (typeof config === 'object' && config !== null) {
      const result: Record<string, any> = {};
      for (const [key, value] of Object.entries(config)) {
        result[key] = this.interpolateConfig(value, inputs, context);
      }
      return result;
    }

    return config;
  }

  private interpolateString(
    template: string,
    inputs: any,
    context: ExecutionContext,
  ): string {
    return template.replace(/\{\{([^}]+)\}\}/g, (match, path) => {
      const trimmed = path.trim();

      // Check inputs first
      let value = this.getNestedValue(inputs, trimmed);
      if (value !== undefined) {
        return String(value);
      }

      // Check context variables
      value = this.getNestedValue(context.variables, trimmed);
      if (value !== undefined) {
        return String(value);
      }

      // Check secrets
      if (trimmed.startsWith('secrets.')) {
        const secretKey = trimmed.replace('secrets.', '');
        return context.secrets[secretKey] || '';
      }

      return match;
    });
  }

  private getNestedValue(obj: any, path: string): any {
    if (!obj || !path) return undefined;

    const parts = path.split('.');
    let current = obj;

    for (const part of parts) {
      if (current === undefined || current === null) return undefined;

      // Handle array access like "items[0]"
      const arrayMatch = part.match(/^(\w+)\[(\d+)\]$/);
      if (arrayMatch) {
        current = current[arrayMatch[1]]?.[parseInt(arrayMatch[2])];
      } else {
        current = current[part];
      }
    }

    return current;
  }

  private setNestedValue(obj: any, path: string, value: any): void {
    const parts = path.split('.');
    let current = obj;

    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!current[part]) current[part] = {};
      current = current[part];
    }

    current[parts[parts.length - 1]] = value;
  }

  private evaluateCondition(condition: any, data: any): boolean {
    if (typeof condition === 'boolean') return condition;
    if (typeof condition === 'string') {
      // Simple expression evaluation
      const value = this.getNestedValue(data, condition);
      return Boolean(value);
    }

    if (typeof condition === 'object') {
      const { field, operator, value } = condition;
      const fieldValue = this.getNestedValue(data, field);

      switch (operator) {
        case 'eq':
        case '==':
          return fieldValue == value;
        case 'ne':
        case '!=':
          return fieldValue != value;
        case 'gt':
        case '>':
          return fieldValue > value;
        case 'gte':
        case '>=':
          return fieldValue >= value;
        case 'lt':
        case '<':
          return fieldValue < value;
        case 'lte':
        case '<=':
          return fieldValue <= value;
        case 'contains':
          return String(fieldValue).includes(value);
        case 'startsWith':
          return String(fieldValue).startsWith(value);
        case 'endsWith':
          return String(fieldValue).endsWith(value);
        case 'in':
          return Array.isArray(value) && value.includes(fieldValue);
        case 'exists':
          return fieldValue !== undefined && fieldValue !== null;
        default:
          return Boolean(fieldValue);
      }
    }

    return false;
  }
}
