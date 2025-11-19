/**
 * DataMapper Component
 * Interactive column mapping interface with drag-and-drop
 */

'use client';

import React, { useState, useEffect } from 'react';
import { DndContext, DragEndEvent, DragOverlay, useDraggable, useDroppable } from '@dnd-kit/core';
import { ArrowRight, Sparkles, RefreshCw, Eye, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { autoDetectMapping, validateMappingConfiguration, previewMappedData } from '../../utils/data-mapper';
import type {
  BulkEntityType,
  ColumnMapping,
  MappingConfiguration,
  EntityField,
  TransformationType,
} from '../../types';

interface DataMapperProps {
  sourceColumns: string[];
  targetFields: EntityField[];
  entityType: BulkEntityType;
  previewData?: Record<string, any>[];
  onMappingComplete: (mapping: MappingConfiguration) => void;
}

// Draggable source column
const DraggableColumn: React.FC<{ column: string; isMapped: boolean }> = ({
  column,
  isMapped,
}) => {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `source-${column}`,
    data: { column },
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`p-3 border rounded-lg cursor-move transition-all ${
        isDragging
          ? 'opacity-50 scale-95'
          : isMapped
          ? 'bg-primary/10 border-primary'
          : 'bg-background hover:bg-muted'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">{column}</span>
        {isMapped && <Badge variant="secondary" className="text-xs">Mapped</Badge>}
      </div>
    </div>
  );
};

// Droppable target field
const DroppableField: React.FC<{
  field: EntityField;
  mapping?: ColumnMapping;
  onRemove: () => void;
}> = ({ field, mapping, onRemove }) => {
  const { setNodeRef, isOver } = useDroppable({
    id: `target-${field.name}`,
    data: { field },
  });

  return (
    <div
      ref={setNodeRef}
      className={`p-3 border-2 border-dashed rounded-lg transition-all ${
        isOver
          ? 'border-primary bg-primary/5'
          : mapping
          ? 'border-primary bg-primary/10'
          : 'border-muted-foreground/25'
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">{field.label}</span>
            {field.required && (
              <Badge variant="destructive" className="text-xs">Required</Badge>
            )}
          </div>
          <span className="text-xs text-muted-foreground">{field.type}</span>
        </div>
      </div>

      {mapping ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between p-2 bg-background rounded border">
            <span className="text-sm">{mapping.sourceColumn}</span>
            <Button variant="ghost" size="sm" onClick={onRemove}>
              <span className="text-xs">Remove</span>
            </Button>
          </div>

          <Select
            value={mapping.transformation}
            onValueChange={(value) => {
              mapping.transformation = value as TransformationType;
            }}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="Transformation" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={TransformationType.NONE}>None</SelectItem>
              <SelectItem value={TransformationType.TRIM}>Trim</SelectItem>
              <SelectItem value={TransformationType.LOWERCASE}>Lowercase</SelectItem>
              <SelectItem value={TransformationType.UPPERCASE}>Uppercase</SelectItem>
              <SelectItem value={TransformationType.REMOVE_HTML}>Remove HTML</SelectItem>
            </SelectContent>
          </Select>
        </div>
      ) : (
        <div className="text-xs text-muted-foreground text-center py-2">
          Drop column here or select below
        </div>
      )}
    </div>
  );
};

export const DataMapper: React.FC<DataMapperProps> = ({
  sourceColumns,
  targetFields,
  entityType,
  previewData = [],
  onMappingComplete,
}) => {
  const [mappings, setMappings] = useState<ColumnMapping[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [validationResult, setValidationResult] = useState<{
    valid: boolean;
    errors: string[];
    warnings: string[];
  } | null>(null);

  // Auto-detect mappings on mount
  useEffect(() => {
    const result = autoDetectMapping(sourceColumns, targetFields, entityType);
    setMappings(result.mapping.mappings);
  }, [sourceColumns, targetFields, entityType]);

  // Validate mappings whenever they change
  useEffect(() => {
    const config: MappingConfiguration = {
      entityType,
      mappings,
      autoDetected: false,
    };
    const validation = validateMappingConfiguration(config, targetFields);
    setValidationResult(validation);
  }, [mappings, entityType, targetFields]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const sourceColumn = active.data.current?.column;
    const targetField = over.data.current?.field;

    if (!sourceColumn || !targetField) return;

    // Check if source column is already mapped
    const existingMapping = mappings.find((m) => m.sourceColumn === sourceColumn);
    if (existingMapping) {
      // Update existing mapping
      setMappings((prev) =>
        prev.map((m) =>
          m.sourceColumn === sourceColumn
            ? { ...m, targetField: targetField.name }
            : m
        )
      );
    } else {
      // Create new mapping
      setMappings((prev) => [
        ...prev,
        {
          sourceColumn,
          targetField: targetField.name,
          transformation: TransformationType.NONE,
          skipIfEmpty: !targetField.required,
        },
      ]);
    }
  };

  const handleRemoveMapping = (targetField: string) => {
    setMappings((prev) => prev.filter((m) => m.targetField !== targetField));
  };

  const handleAutoDetect = () => {
    const result = autoDetectMapping(sourceColumns, targetFields, entityType);
    setMappings(result.mapping.mappings);
  };

  const handleClearAll = () => {
    setMappings([]);
  };

  const handleComplete = () => {
    const config: MappingConfiguration = {
      entityType,
      mappings,
      autoDetected: false,
    };
    onMappingComplete(config);
  };

  const getMappedColumns = () => {
    return mappings.map((m) => m.sourceColumn);
  };

  const getUnmappedRequiredFields = () => {
    const mappedFields = mappings.map((m) => m.targetField);
    return targetFields.filter((f) => f.required && !mappedFields.includes(f.name));
  };

  const mappedColumns = getMappedColumns();
  const unmappedRequired = getUnmappedRequiredFields();

  // Preview mapped data
  const preview = previewData.length > 0
    ? previewMappedData(previewData, { entityType, mappings, autoDetected: false }, 3)
    : null;

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Column Mapping</h3>
          <p className="text-sm text-muted-foreground">
            Map your file columns to the required fields
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleAutoDetect}>
            <Sparkles className="h-4 w-4 mr-2" />
            Auto-Detect
          </Button>
          <Button variant="outline" size="sm" onClick={handleClearAll}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Clear All
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowPreview(!showPreview)}
          >
            <Eye className="h-4 w-4 mr-2" />
            {showPreview ? 'Hide' : 'Show'} Preview
          </Button>
        </div>
      </div>

      {/* Validation Alerts */}
      {validationResult && !validationResult.valid && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <ul className="list-disc list-inside">
              {validationResult.errors.map((error, idx) => (
                <li key={idx}>{error}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {unmappedRequired.length > 0 && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {unmappedRequired.length} required field(s) not mapped:{' '}
            {unmappedRequired.map((f) => f.label).join(', ')}
          </AlertDescription>
        </Alert>
      )}

      {/* Mapping Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Source Columns</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{sourceColumns.length}</div>
            <p className="text-xs text-muted-foreground">
              {mappedColumns.length} mapped
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Target Fields</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{targetFields.length}</div>
            <p className="text-xs text-muted-foreground">
              {mappings.length} mapped
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Required Fields</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {targetFields.filter((f) => f.required).length}
            </div>
            <p className="text-xs text-muted-foreground">
              {unmappedRequired.length} unmapped
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Drag and Drop Interface */}
      <DndContext onDragStart={(e) => setActiveId(e.active.id as string)} onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-2 gap-6">
          {/* Source Columns */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold">Source Columns</h4>
            <div className="space-y-2 max-h-[500px] overflow-y-auto p-2">
              {sourceColumns.map((column) => (
                <DraggableColumn
                  key={column}
                  column={column}
                  isMapped={mappedColumns.includes(column)}
                />
              ))}
            </div>
          </div>

          {/* Target Fields */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold">Target Fields</h4>
            <div className="space-y-2 max-h-[500px] overflow-y-auto p-2">
              {targetFields.map((field) => {
                const mapping = mappings.find((m) => m.targetField === field.name);
                return (
                  <DroppableField
                    key={field.name}
                    field={field}
                    mapping={mapping}
                    onRemove={() => handleRemoveMapping(field.name)}
                  />
                );
              })}
            </div>
          </div>
        </div>

        <DragOverlay>
          {activeId ? (
            <div className="p-3 border rounded-lg bg-background shadow-lg">
              <span className="text-sm font-medium">
                {activeId.replace('source-', '')}
              </span>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Preview */}
      {showPreview && preview && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Mapping Preview</CardTitle>
            <CardDescription>
              Preview of how your data will be mapped (first 3 rows)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <h5 className="text-sm font-semibold mb-2">Original Data</h5>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {sourceColumns.slice(0, 5).map((col) => (
                          <TableHead key={col}>{col}</TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {preview.original.map((row, idx) => (
                        <TableRow key={idx}>
                          {sourceColumns.slice(0, 5).map((col) => (
                            <TableCell key={col} className="text-sm">
                              {row[col]}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              <div className="flex justify-center">
                <ArrowRight className="h-6 w-6 text-muted-foreground" />
              </div>

              <div>
                <h5 className="text-sm font-semibold mb-2">Mapped Data</h5>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {mappings.slice(0, 5).map((m) => (
                          <TableHead key={m.targetField}>{m.targetField}</TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {preview.mapped.map((row, idx) => (
                        <TableRow key={idx}>
                          {mappings.slice(0, 5).map((m) => (
                            <TableCell key={m.targetField} className="text-sm">
                              {row[m.targetField]}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Complete Button */}
      <div className="flex justify-end">
        <Button
          onClick={handleComplete}
          disabled={!validationResult?.valid}
          size="lg"
        >
          Complete Mapping
        </Button>
      </div>
    </div>
  );
};

export default DataMapper;
