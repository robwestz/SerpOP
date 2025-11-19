'use client'

import { ArrowDown, ArrowUp, Minus, CheckCircle } from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TableSkeleton } from '@/components/ui/skeleton'
import type { Keyword } from '@/types'
import { formatNumber } from '@/lib/utils'

interface KeywordTableProps {
  keywords: Keyword[]
  isLoading?: boolean
}

export function KeywordTable({ keywords, isLoading = false }: KeywordTableProps) {
  const getRankChange = (current?: number, previous?: number) => {
    if (!current || !previous) return null

    const change = previous - current // Positive means rank improved
    if (change > 0) {
      return (
        <div className="flex items-center text-green-600" role="status" aria-label={`Rank improved by ${change} positions`}>
          <ArrowUp className="mr-1 h-4 w-4" aria-hidden="true" />
          <span>{change}</span>
        </div>
      )
    } else if (change < 0) {
      return (
        <div className="flex items-center text-red-600" role="status" aria-label={`Rank decreased by ${Math.abs(change)} positions`}>
          <ArrowDown className="mr-1 h-4 w-4" aria-hidden="true" />
          <span>{Math.abs(change)}</span>
        </div>
      )
    }
    return <Minus className="h-4 w-4 text-muted-foreground" aria-label="No rank change" />
  }

  const getDifficultyBadge = (difficulty: number) => {
    const level = difficulty < 30 ? 'Easy' : difficulty < 60 ? 'Medium' : 'Hard';
    const color = difficulty < 30 ? 'bg-green-500' : difficulty < 60 ? 'bg-yellow-500' : 'bg-red-500';
    const icon = difficulty < 30 ? CheckCircle : difficulty < 60 ? Minus : ArrowUp;
    const Icon = icon;

    return (
      <Badge className={`${color} inline-flex items-center gap-1`} role="status" aria-label={`Difficulty: ${level}`}>
        <Icon className="h-3 w-3" aria-hidden="true" />
        <span>{level}</span>
      </Badge>
    );
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Keyword Rankings</CardTitle>
        </CardHeader>
        <CardContent>
          <TableSkeleton rows={10} columns={6} showHeader={true} />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Keyword Rankings</CardTitle>
      </CardHeader>
      <CardContent>
        <Table role="table" aria-label="Keyword rankings">
          <TableHeader role="rowgroup">
            <TableRow role="row">
              <TableHead role="columnheader">Keyword</TableHead>
              <TableHead role="columnheader">Current Rank</TableHead>
              <TableHead role="columnheader">Change</TableHead>
              <TableHead role="columnheader">Search Volume</TableHead>
              <TableHead role="columnheader">Difficulty</TableHead>
              <TableHead role="columnheader">CPC</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody role="rowgroup">
            {keywords.map((keyword) => (
              <TableRow key={keyword.id} role="row">
                <TableCell role="cell" className="font-medium">{keyword.keyword}</TableCell>
                <TableCell role="cell">
                  {keyword.currentRank ? (
                    <span className="font-semibold">#{keyword.currentRank}</span>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell role="cell">
                  {getRankChange(keyword.currentRank, keyword.previousRank)}
                </TableCell>
                <TableCell role="cell">{formatNumber(keyword.searchVolume)}</TableCell>
                <TableCell role="cell">{getDifficultyBadge(keyword.difficulty)}</TableCell>
                <TableCell role="cell">${keyword.cpc.toFixed(2)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
