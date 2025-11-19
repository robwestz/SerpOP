/**
 * SEMrush Integration Component - SEMrush-specific dashboard with authority score, organic traffic, and competitor analysis
 */
'use client';
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useSEMrushDomainMetrics, useSEMrushBacklinks } from '../../hooks/use-semrush';
import type { SEMrushIntegrationProps } from '../../types';

export default function SEMrushIntegration({ connectionId }: SEMrushIntegrationProps) {
  const [domain, setDomain] = useState('');
  const [searchDomain, setSearchDomain] = useState('');
  const { data: metrics, isLoading: metricsLoading } = useSEMrushDomainMetrics(searchDomain);
  const { data: backlinks, isLoading: backlinksLoading } = useSEMrushBacklinks(searchDomain, 20);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>📊 SEMrush Integration</CardTitle>
          <CardDescription>Analyze authority score, traffic, and competitor data</CardDescription>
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
            <Card><CardHeader className="pb-3"><CardDescription>Authority Score</CardDescription></CardHeader><CardContent><div className="text-3xl font-bold">{metrics.authorityScore}</div></CardContent></Card>
            <Card><CardHeader className="pb-3"><CardDescription>Organic Traffic</CardDescription></CardHeader><CardContent><div className="text-3xl font-bold">{metrics.organicTraffic.toLocaleString()}</div></CardContent></Card>
            <Card><CardHeader className="pb-3"><CardDescription>Organic Keywords</CardDescription></CardHeader><CardContent><div className="text-3xl font-bold">{metrics.organicKeywords.toLocaleString()}</div></CardContent></Card>
            <Card><CardHeader className="pb-3"><CardDescription>Backlinks</CardDescription></CardHeader><CardContent><div className="text-3xl font-bold">{metrics.backlinks.toLocaleString()}</div></CardContent></Card>
          </div>

          <Card>
            <CardHeader><CardTitle>Recent Backlinks</CardTitle></CardHeader>
            <CardContent>
              {backlinksLoading ? <p>Loading backlinks...</p> : (
                <Table>
                  <TableHeader><TableRow><TableHead>Source URL</TableHead><TableHead>Anchor Text</TableHead><TableHead>Authority</TableHead><TableHead>Type</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {backlinks?.slice(0, 10).map((link, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-mono text-xs">{link.sourceUrl.substring(0, 50)}...</TableCell>
                        <TableCell>{link.anchorText || '(no anchor)'}</TableCell>
                        <TableCell><Badge variant="outline">{link.authorityScore}</Badge></TableCell>
                        <TableCell><Badge variant={link.isNofollow ? 'secondary' : 'default'}>{link.isNofollow ? 'Nofollow' : 'Dofollow'}</Badge></TableCell>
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
