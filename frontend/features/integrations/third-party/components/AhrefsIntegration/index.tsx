/**
 * Ahrefs Integration Component - Ahrefs-specific dashboard with domain metrics, backlinks, and keyword analysis
 */
'use client';
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAhrefsDomainMetrics, useAhrefsBacklinks } from '../../hooks/use-ahrefs';
import type { AhrefsIntegrationProps } from '../../types';

export default function AhrefsIntegration({ connectionId }: AhrefsIntegrationProps) {
  const [domain, setDomain] = useState('');
  const [searchDomain, setSearchDomain] = useState('');
  const { data: metrics, isLoading: metricsLoading } = useAhrefsDomainMetrics(searchDomain);
  const { data: backlinks, isLoading: backlinksLoading } = useAhrefsBacklinks(searchDomain, 20);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>🔗 Ahrefs Integration</CardTitle>
          <CardDescription>Analyze domain authority, backlinks, and keyword data</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input placeholder="Enter domain (e.g., example.com)" value={domain} onChange={(e) => setDomain(e.target.value)} />
            <Button onClick={() => setSearchDomain(domain)}>Analyze</Button>
          </div>
        </CardContent>
      </Card>

      {metricsLoading ? (
        <Card><CardContent className="p-12 text-center">Loading...</CardContent></Card>
      ) : metrics && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card><CardHeader className="pb-3"><CardDescription>Domain Rating</CardDescription></CardHeader><CardContent><div className="text-3xl font-bold">{metrics.domainRating}</div></CardContent></Card>
            <Card><CardHeader className="pb-3"><CardDescription>Backlinks</CardDescription></CardHeader><CardContent><div className="text-3xl font-bold">{metrics.backlinks.toLocaleString()}</div></CardContent></Card>
            <Card><CardHeader className="pb-3"><CardDescription>Referring Domains</CardDescription></CardHeader><CardContent><div className="text-3xl font-bold">{metrics.referringDomains.toLocaleString()}</div></CardContent></Card>
            <Card><CardHeader className="pb-3"><CardDescription>Organic Traffic</CardDescription></CardHeader><CardContent><div className="text-3xl font-bold">{metrics.organicTraffic.toLocaleString()}</div></CardContent></Card>
          </div>

          <Card>
            <CardHeader><CardTitle>Top Backlinks</CardTitle></CardHeader>
            <CardContent>
              {backlinksLoading ? <p>Loading backlinks...</p> : (
                <Table>
                  <TableHeader><TableRow><TableHead>Source URL</TableHead><TableHead>Anchor Text</TableHead><TableHead>DR</TableHead><TableHead>Type</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {backlinks?.slice(0, 10).map((link, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-mono text-xs">{link.urlFrom.substring(0, 50)}...</TableCell>
                        <TableCell>{link.anchorText || '(no anchor)'}</TableCell>
                        <TableCell><Badge variant="outline">{link.domainRating}</Badge></TableCell>
                        <TableCell><Badge variant={link.isDofollow ? 'default' : 'secondary'}>{link.isDofollow ? 'Dofollow' : 'Nofollow'}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
