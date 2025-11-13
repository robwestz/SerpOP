/**
 * BulkImporter Component
 * Multi-step wizard for bulk data import
 */

'use client';

import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Download, Upload, FileText, Check, AlertCircle, X, Play, Pause } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useBulkImport } from '../../hooks/use-bulk-import';
import { DataMapper } from '../DataMapper';
import type { BulkEntityType, FileFormat, ImportStep, ImportOptions } from '../../types';

interface BulkImporterProps {
  onComplete?: () => void;
  onCancel?: () => void;
  defaultEntityType?: BulkEntityType;
}

export const BulkImporter: React.FC<BulkImporterProps> = ({
  onComplete,
  onCancel,
  defaultEntityType,
}) => {
  const {
    session,
    createSession,
    clearSession,
    uploadFile,
    uploadProgress,
    isUploading,
    parseFile,
    isParsing,
    entityFields,
    autoDetectMapping,
    isDetectingMapping,
    validateData,
    isValidating,
    startImport,
    isStartingImport,
    cancelImport,
    pauseImport,
    resumeImport,
    importProgress,
    importResult,
    downloadErrorReport,
    goToStep,
    getCurrentStepNumber,
  } = useBulkImport({
    autoStartPolling: true,
    onSuccess: () => {
      onComplete?.();
    },
  });

  const [selectedEntityType, setSelectedEntityType] = useState<BulkEntityType | null>(
    defaultEntityType || null
  );

  // Step 1: Select Entity Type
  const renderSelectType = () => {
    const entityTypes = [
      {
        type: BulkEntityType.KEYWORDS,
        label: 'Keywords',
        description: 'Import keyword data with search volume and metrics',
        icon: FileText,
      },
      {
        type: BulkEntityType.RANKINGS,
        label: 'Rankings',
        description: 'Import ranking positions and SERP data',
        icon: FileText,
      },
      {
        type: BulkEntityType.DOMAINS,
        label: 'Domains',
        description: 'Import domain information and metrics',
        icon: FileText,
      },
      {
        type: BulkEntityType.BACKLINKS,
        label: 'Backlinks',
        description: 'Import backlink data and anchor text',
        icon: FileText,
      },
    ];

    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold mb-2">Select Data Type</h3>
          <p className="text-sm text-muted-foreground">
            Choose the type of data you want to import
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {entityTypes.map((entity) => (
            <Card
              key={entity.type}
              className={`cursor-pointer transition-all hover:border-primary ${
                selectedEntityType === entity.type ? 'border-primary bg-primary/5' : ''
              }`}
              onClick={() => {
                setSelectedEntityType(entity.type);
                createSession(entity.type);
              }}
            >
              <CardHeader>
                <div className="flex items-center gap-3">
                  <entity.icon className="h-6 w-6 text-primary" />
                  <div>
                    <CardTitle className="text-base">{entity.label}</CardTitle>
                    <CardDescription className="text-sm">
                      {entity.description}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>

        <div className="flex justify-end">
          <Button
            onClick={() => goToStep(ImportStep.UPLOAD_FILE)}
            disabled={!selectedEntityType}
          >
            Continue
          </Button>
        </div>
      </div>
    );
  };

  // Step 2: Upload File
  const renderUploadFile = () => {
    const onDrop = useCallback(
      (acceptedFiles: File[]) => {
        if (acceptedFiles.length > 0) {
          uploadFile(acceptedFiles[0]);
        }
      },
      [uploadFile]
    );

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
      onDrop,
      accept: {
        'text/csv': ['.csv'],
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
        'application/json': ['.json'],
      },
      maxFiles: 1,
      maxSize: 50 * 1024 * 1024, // 50MB
    });

    const handleDownloadTemplate = async () => {
      if (!session?.entityType) return;
      // Download template logic here
      console.log('Downloading template for', session.entityType);
    };

    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold mb-2">Upload File</h3>
          <p className="text-sm text-muted-foreground">
            Upload a CSV, XLSX, or JSON file containing your data
          </p>
        </div>

        {!session?.file && (
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors ${
              isDragActive
                ? 'border-primary bg-primary/5'
                : 'border-muted-foreground/25 hover:border-primary/50'
            }`}
          >
            <input {...getInputProps()} />
            <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            {isDragActive ? (
              <p className="text-lg font-medium">Drop the file here</p>
            ) : (
              <>
                <p className="text-lg font-medium mb-2">
                  Drag and drop your file here, or click to browse
                </p>
                <p className="text-sm text-muted-foreground">
                  Supported formats: CSV, XLSX, JSON (Max 50MB)
                </p>
              </>
            )}
          </div>
        )}

        {isUploading && uploadProgress && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Uploading...</span>
              <span>{uploadProgress.percentage}%</span>
            </div>
            <Progress value={uploadProgress.percentage} />
          </div>
        )}

        {session?.file && (
          <Alert>
            <FileText className="h-4 w-4" />
            <AlertDescription>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{session.file.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {(session.file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    clearSession();
                    createSession(selectedEntityType!);
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        )}

        <div className="flex items-center justify-between">
          <Button variant="outline" onClick={handleDownloadTemplate}>
            <Download className="h-4 w-4 mr-2" />
            Download Template
          </Button>

          <div className="flex gap-2">
            <Button variant="outline" onClick={() => goToStep(ImportStep.SELECT_TYPE)}>
              Back
            </Button>
            <Button
              onClick={() => {
                if (session?.file) {
                  parseFile({ fileId: session.file.id, format: FileFormat.CSV });
                }
              }}
              disabled={!session?.file || isParsing}
            >
              {isParsing ? 'Parsing...' : 'Continue'}
            </Button>
          </div>
        </div>
      </div>
    );
  };

  // Step 3: Map Columns
  const renderMapColumns = () => {
    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold mb-2">Map Columns</h3>
          <p className="text-sm text-muted-foreground">
            Map your file columns to the required fields
          </p>
        </div>

        {session?.parsedData && entityFields && (
          <DataMapper
            sourceColumns={session.parsedData.headers}
            targetFields={entityFields}
            entityType={session.entityType}
            previewData={session.parsedData.preview}
            onMappingComplete={(mapping) => {
              session.mapping = mapping;
              goToStep(ImportStep.VALIDATE_DATA);
            }}
          />
        )}

        <div className="flex justify-between">
          <Button variant="outline" onClick={() => goToStep(ImportStep.UPLOAD_FILE)}>
            Back
          </Button>
          <Button
            onClick={() => {
              if (session?.mapping) {
                validateData(session.mapping);
              }
            }}
            disabled={!session?.mapping || isValidating}
          >
            {isValidating ? 'Validating...' : 'Validate Data'}
          </Button>
        </div>
      </div>
    );
  };

  // Step 4: Validate Data
  const renderValidateData = () => {
    const validation = session?.validation;

    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold mb-2">Validation Results</h3>
          <p className="text-sm text-muted-foreground">
            Review validation results before importing
          </p>
        </div>

        {validation && (
          <>
            <div className="grid grid-cols-3 gap-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Total Rows</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{validation.totalRows}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Valid Rows</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">
                    {validation.validRows}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Invalid Rows</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">
                    {validation.invalidRows}
                  </div>
                </CardContent>
              </Card>
            </div>

            {validation.errors.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Validation Errors</CardTitle>
                  <CardDescription>
                    Found {validation.errors.length} errors in your data
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="max-h-64 overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Row</TableHead>
                          <TableHead>Field</TableHead>
                          <TableHead>Error</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {validation.errors.slice(0, 10).map((error, idx) => (
                          <TableRow key={idx}>
                            <TableCell>{error.row + 1}</TableCell>
                            <TableCell>{error.field}</TableCell>
                            <TableCell className="text-sm text-red-600">
                              {error.message}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  {validation.errors.length > 10 && (
                    <p className="text-sm text-muted-foreground mt-2">
                      Showing 10 of {validation.errors.length} errors
                    </p>
                  )}
                </CardContent>
              </Card>
            )}

            {validation.isValid ? (
              <Alert>
                <Check className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-600">
                  All data passed validation. Ready to import!
                </AlertDescription>
              </Alert>
            ) : (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {validation.invalidRows} rows have errors. You can skip invalid rows or
                  fix the errors and try again.
                </AlertDescription>
              </Alert>
            )}
          </>
        )}

        <div className="flex justify-between">
          <Button variant="outline" onClick={() => goToStep(ImportStep.MAP_COLUMNS)}>
            Back
          </Button>
          <Button
            onClick={() => {
              if (session?.file && session?.mapping) {
                const importOptions: ImportOptions = {
                  mode: 'create',
                  skipInvalidRows: true,
                  updateExisting: false,
                };

                startImport({
                  entityType: session.entityType,
                  file: session.file,
                  mapping: session.mapping,
                  options: importOptions,
                  validation: {},
                  batch: {
                    batchSize: 1000,
                    concurrency: 2,
                  },
                });
              }
            }}
            disabled={!validation || isStartingImport}
          >
            {isStartingImport ? 'Starting...' : 'Start Import'}
          </Button>
        </div>
      </div>
    );
  };

  // Step 5: Import Progress
  const renderImport = () => {
    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold mb-2">Import Progress</h3>
          <p className="text-sm text-muted-foreground">
            Importing your data, please wait...
          </p>
        </div>

        {importProgress && (
          <>
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">
                    {importProgress.status === 'completed'
                      ? 'Import Completed'
                      : 'Importing Data...'}
                  </CardTitle>
                  <Badge
                    variant={
                      importProgress.status === 'completed'
                        ? 'default'
                        : importProgress.status === 'failed'
                        ? 'destructive'
                        : 'secondary'
                    }
                  >
                    {importProgress.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span>Progress</span>
                    <span>{importProgress.percentage}%</span>
                  </div>
                  <Progress value={importProgress.percentage} />
                  <p className="text-xs text-muted-foreground mt-1">
                    {importProgress.processedRows} of {importProgress.totalRows} rows
                    processed
                  </p>
                </div>

                {importProgress.speed && (
                  <div className="text-sm text-muted-foreground">
                    Speed: {importProgress.speed.toFixed(0)} rows/second
                  </div>
                )}

                {importProgress.estimatedTimeRemaining && (
                  <div className="text-sm text-muted-foreground">
                    Estimated time remaining:{' '}
                    {Math.ceil(importProgress.estimatedTimeRemaining / 60)} minutes
                  </div>
                )}
              </CardContent>
            </Card>

            {importProgress.status !== 'completed' &&
              importProgress.status !== 'failed' && (
                <div className="flex gap-2">
                  {importProgress.status === 'importing' ? (
                    <Button variant="outline" onClick={() => pauseImport()}>
                      <Pause className="h-4 w-4 mr-2" />
                      Pause
                    </Button>
                  ) : importProgress.status === 'paused' ? (
                    <Button variant="outline" onClick={() => resumeImport()}>
                      <Play className="h-4 w-4 mr-2" />
                      Resume
                    </Button>
                  ) : null}
                  <Button variant="destructive" onClick={() => cancelImport()}>
                    Cancel Import
                  </Button>
                </div>
              )}
          </>
        )}

        {importResult && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Import Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm">Total Rows:</span>
                <span className="text-sm font-medium">{importResult.totalRows}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Successfully Imported:</span>
                <span className="text-sm font-medium text-green-600">
                  {importResult.successCount}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Failed:</span>
                <span className="text-sm font-medium text-red-600">
                  {importResult.failureCount}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Duration:</span>
                <span className="text-sm font-medium">
                  {importResult.duration.toFixed(1)}s
                </span>
              </div>

              {importResult.failureCount > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full mt-4"
                  onClick={downloadErrorReport}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download Error Report
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {importResult && (
          <div className="flex justify-end">
            <Button onClick={() => {
              clearSession();
              onComplete?.();
            }}>
              Done
            </Button>
          </div>
        )}
      </div>
    );
  };

  // Render current step
  const renderCurrentStep = () => {
    switch (session?.currentStep) {
      case ImportStep.SELECT_TYPE:
        return renderSelectType();
      case ImportStep.UPLOAD_FILE:
        return renderUploadFile();
      case ImportStep.MAP_COLUMNS:
        return renderMapColumns();
      case ImportStep.VALIDATE_DATA:
        return renderValidateData();
      case ImportStep.IMPORT:
        return renderImport();
      default:
        return renderSelectType();
    }
  };

  // Step indicator
  const steps = [
    { key: ImportStep.SELECT_TYPE, label: 'Select Type' },
    { key: ImportStep.UPLOAD_FILE, label: 'Upload File' },
    { key: ImportStep.MAP_COLUMNS, label: 'Map Columns' },
    { key: ImportStep.VALIDATE_DATA, label: 'Validate' },
    { key: ImportStep.IMPORT, label: 'Import' },
  ];

  const currentStepNumber = getCurrentStepNumber();

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>Bulk Import</CardTitle>
        <CardDescription>Import data in bulk using CSV, XLSX, or JSON files</CardDescription>
      </CardHeader>
      <CardContent>
        {/* Step Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <React.Fragment key={step.key}>
                <div className="flex flex-col items-center">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      index + 1 < currentStepNumber
                        ? 'bg-primary text-primary-foreground'
                        : index + 1 === currentStepNumber
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {index + 1 < currentStepNumber ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      <span>{index + 1}</span>
                    )}
                  </div>
                  <span className="text-xs mt-2">{step.label}</span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`flex-1 h-0.5 mx-2 ${
                      index + 1 < currentStepNumber ? 'bg-primary' : 'bg-muted'
                    }`}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Current Step Content */}
        {renderCurrentStep()}
      </CardContent>
    </Card>
  );
};

export default BulkImporter;
