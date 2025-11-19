/**
 * Moz Integration Component - Moz-specific dashboard with domain authority, page authority, and spam score
 */
'use client';
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useMozDomainMetrics, useMozBacklinks } from '../../hooks/use-moz';
import type { MozIntegrationProps } from '../../types';

export default function MozIntegration({ connectionId }: MozIntegrationProps) {
  const [domain, setDomain] = useState('');
  const [searchDomain, setSearchDomain] = useState('');
  const { data: metrics, isLoading: metricsLoading } = useMozDomainMetrics(searchDomain);
  const { data: backlinks, isLoading: backlinksLoading } = useMozBacklinks(searchDomain, 20);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>🦎 Moz Integration</CardTitle>
          <CardDescription>Analyze domain authority, page authority, and link metrics</CardDescription>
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
            <Card><CardHeader className="pb-3"><CardDescription>Domain Authority</CardDescription></CardHeader><CardContent><div className="text-3xl font-bold">{metrics.domainAuthority}</div></CardContent></Card>
            <Card><CardHeader className="pb-3"><CardDescription>Page Authority</CardDescription></CardHeader><CardContent><div className="text-3xl font-bold">{metrics.pageAuthority}</div></CardContent></Card>
            <Card><CardHeader className="pb-3"><CardDescription>Spam Score</CardDescription></CardHeader><CardContent><div className="text-3xl font-bold text-red-600">{metrics.spamScore}</div></CardContent></Card>
            <Card><CardHeader className="pb-3"><CardDescription>Linking Domains</CardDescription></CardHeader><CardContent><div className="text-3xl font-bold">{metrics.linkingRootDomains.toLocaleString()}</div></CardContent></Card>
          </div>

          <Card>
            <CardHeader><CardTitle>Top Links</CardTitle></CardHeader>
            <CardContent>
              {backlinksLoading ? <p>Loading links...</p> : (
                <Table>
                  <TableHeader><TableRow><TableHead>Source URL</TableHead><TableHead>Anchor Text</TableHead><TableHead>DA</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {backlinks?.slice(0, 10).map((link, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-mono text-xs">{link.sourceUrl.substring(0, 50)}...</TableCell>
                        <TableCell>{link.anchorText || '(no anchor)'}</TableCell>
                        <TableCell><Badge variant="outline">{link.domainAuthority}</Badge></TableCell>
                        <TableCell><Badge variant={link.linkStatus === 'live' ? 'default' : 'secondary'}>{link.linkStatus}</Badge></TableCell>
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
