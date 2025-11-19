/**
 * SDK Downloads Component
 * Browse and download SDK libraries with installation instructions
 */

'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Download,
  Code,
  Star,
  GitBranch,
  ExternalLink,
  Copy,
  CheckCircle,
  Book,
  Terminal,
  Package,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { developerAPIService } from '../../services/developer-api.service';
import type { SDK, SDKLanguage } from '../../types';

// ============================================================================
// Language Icons Component
// ============================================================================

const LanguageIcon: React.FC<{ language: SDKLanguage }> = ({ language }) => {
  const icons = {
    javascript: '🟨',
    typescript: '🔵',
    python: '🐍',
    php: '🐘',
    ruby: '💎',
    go: '🐹',
    java: '☕',
    dotnet: '🔷',
  };

  return <span className="text-2xl">{icons[language]}</span>;
};

// ============================================================================
// SDK Card Component
// ============================================================================

const SDKCard: React.FC<{
  sdk: SDK;
  onSelect: () => void;
}> = ({ sdk, onSelect }) => {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      const blob = await developerAPIService.downloadSDK(sdk.language, sdk.version);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${sdk.name}-${sdk.version}.zip`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast.success('SDK Downloaded', {
        description: `${sdk.name} ${sdk.version} has been downloaded.`,
      });
    } catch (error) {
      toast.error('Download Failed', {
        description: (error as Error).message,
      });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <Card className="hover:border-primary transition-colors cursor-pointer group">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <LanguageIcon language={sdk.language} />
            <div>
              <CardTitle>{sdk.name}</CardTitle>
              <CardDescription className="mt-1">{sdk.description}</CardDescription>
            </div>
          </div>
          <Badge variant="secondary">{sdk.version}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Stats */}
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Star className="h-4 w-4" />
            <span>{sdk.repository.stars.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1">
            <GitBranch className="h-4 w-4" />
            <span>{sdk.repository.issues} issues</span>
          </div>
          {sdk.size && (
            <div className="flex items-center gap-1">
              <Package className="h-4 w-4" />
              <span>{sdk.size}</span>
            </div>
          )}
        </div>

        {/* Features */}
        <div className="flex flex-wrap gap-2">
          {sdk.features.slice(0, 3).map((feature) => (
            <Badge key={feature} variant="outline">
              {feature}
            </Badge>
          ))}
          {sdk.features.length > 3 && (
            <Badge variant="outline">+{sdk.features.length - 3} more</Badge>
          )}
        </div>

        <Separator />

        {/* Actions */}
        <div className="flex gap-2">
          <Button
            onClick={handleDownload}
            disabled={isDownloading}
            className="flex-1"
          >
            <Download className="h-4 w-4 mr-2" />
            {isDownloading ? 'Downloading...' : 'Download'}
          </Button>
          <Button variant="outline" onClick={onSelect} className="flex-1">
            <Book className="h-4 w-4 mr-2" />
            View Docs
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => window.open(sdk.repository.url, '_blank')}
          >
            <ExternalLink className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

// ============================================================================
// SDK Details Component
// ============================================================================

const SDKDetails: React.FC<{ sdk: SDK }> = ({ sdk }) => {
  const [copied, setCopied] = useState(false);

  const copyInstallCommand = async () => {
    try {
      await navigator.clipboard.writeText(sdk.installCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success('Copied to clipboard');
    } catch (error) {
      toast.error('Failed to copy');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <LanguageIcon language={sdk.language} />
          <h2 className="text-2xl font-bold">{sdk.name}</h2>
          <Badge>{sdk.version}</Badge>
        </div>
        <p className="text-muted-foreground">{sdk.description}</p>
      </div>

      <Separator />

      {/* Installation */}
      <div>
        <h3 className="font-semibold mb-3 flex items-center gap-2">
          <Terminal className="h-5 w-5" />
          Installation
        </h3>
        <div className="relative group">
          <Button
            size="sm"
            variant="ghost"
            className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={copyInstallCommand}
          >
            {copied ? (
              <CheckCircle className="h-4 w-4 text-green-500" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </Button>
          <div className="bg-muted rounded-lg p-4 font-mono text-sm">
            {sdk.installCommand}
          </div>
        </div>
        <p className="text-sm text-muted-foreground mt-2">
          Package Manager: {sdk.packageManager}
        </p>
      </div>

      {/* Requirements */}
      {sdk.requirements.length > 0 && (
        <div>
          <h3 className="font-semibold mb-3">Requirements</h3>
          <ul className="space-y-1">
            {sdk.requirements.map((req) => (
              <li key={req} className="text-sm text-muted-foreground flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                {req}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Features */}
      <div>
        <h3 className="font-semibold mb-3">Features</h3>
        <div className="grid grid-cols-2 gap-2">
          {sdk.features.map((feature) => (
            <div key={feature} className="flex items-center gap-2 text-sm">
              <CheckCircle className="h-4 w-4 text-green-500" />
              {feature}
            </div>
          ))}
        </div>
      </div>

      {/* Examples */}
      <div>
        <h3 className="font-semibold mb-3">Quick Start Examples</h3>
        <Tabs defaultValue="0">
          <TabsList>
            {sdk.examples.map((example, index) => (
              <TabsTrigger key={index} value={index.toString()}>
                {example.title}
              </TabsTrigger>
            ))}
          </TabsList>
          {sdk.examples.map((example, index) => (
            <TabsContent key={index} value={index.toString()}>
              <p className="text-sm text-muted-foreground mb-3">{example.description}</p>
              <SyntaxHighlighter
                language={example.language}
                style={vscDarkPlus}
                customStyle={{
                  margin: 0,
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                }}
              >
                {example.code}
              </SyntaxHighlighter>
            </TabsContent>
          ))}
        </Tabs>
      </div>

      {/* Links */}
      <div className="flex gap-2">
        <Button
          variant="outline"
          onClick={() => window.open(sdk.documentation.url, '_blank')}
          className="flex-1"
        >
          <Book className="h-4 w-4 mr-2" />
          Documentation
        </Button>
        <Button
          variant="outline"
          onClick={() => window.open(sdk.repository.url, '_blank')}
          className="flex-1"
        >
          <GitBranch className="h-4 w-4 mr-2" />
          Repository
        </Button>
      </div>
    </div>
  );
};

// ============================================================================
// Main Component
// ============================================================================

export default function SDKDownloads() {
  const [selectedSDK, setSelectedSDK] = useState<SDK | null>(null);

  // Fetch SDKs
  const { data: sdks, isLoading } = useQuery({
    queryKey: ['sdks'],
    queryFn: () => developerAPIService.getSDKs(),
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Code className="h-6 w-6" />
          <h1 className="text-3xl font-bold">SDK Downloads</h1>
        </div>
        <p className="text-muted-foreground">
          Official SDKs for easy integration with our API in your favorite language
        </p>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">Loading SDKs...</p>
        </div>
      ) : selectedSDK ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Back Button */}
          <div className="lg:col-span-3">
            <Button variant="outline" onClick={() => setSelectedSDK(null)}>
              ← Back to SDKs
            </Button>
          </div>

          {/* SDK Details */}
          <div className="lg:col-span-2">
            <Card>
              <CardContent className="pt-6">
                <SDKDetails sdk={selectedSDK} />
              </CardContent>
            </Card>
          </div>

          {/* Quick Links Sidebar */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Resources</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => window.open(selectedSDK.documentation.url, '_blank')}
                >
                  <Book className="h-4 w-4 mr-2" />
                  Documentation
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => window.open(selectedSDK.repository.url, '_blank')}
                >
                  <GitBranch className="h-4 w-4 mr-2" />
                  Source Code
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => window.open(`${selectedSDK.repository.url}/issues`, '_blank')}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Report Issue
                </Button>
              </CardContent>
            </Card>

            {/* Stats */}
            <Card className="mt-4">
              <CardHeader>
                <CardTitle>Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">GitHub Stars</span>
                  <span className="font-medium">{selectedSDK.repository.stars.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Open Issues</span>
                  <span className="font-medium">{selectedSDK.repository.issues}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Version</span>
                  <span className="font-medium">{selectedSDK.version}</span>
                </div>
                {selectedSDK.size && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Size</span>
                    <span className="font-medium">{selectedSDK.size}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <>
          {/* SDK Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sdks?.map((sdk) => (
              <SDKCard
                key={sdk.language}
                sdk={sdk}
                onSelect={() => setSelectedSDK(sdk)}
              />
            ))}
          </div>

          {/* Info Card */}
          <Card>
            <CardHeader>
              <CardTitle>Need Help?</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                All our SDKs are open source and actively maintained. If you encounter any issues or
                have feature requests, please open an issue on GitHub.
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => window.open('https://docs.example.com', '_blank')}
                >
                  <Book className="h-4 w-4 mr-2" />
                  View Documentation
                </Button>
                <Button
                  variant="outline"
                  onClick={() => window.open('https://github.com/example', '_blank')}
                >
                  <GitBranch className="h-4 w-4 mr-2" />
                  Visit GitHub
                </Button>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
