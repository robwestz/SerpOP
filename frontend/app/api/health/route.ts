import { NextResponse } from 'next/server';

/**
 * Health check endpoint for Docker healthcheck
 * GET /api/health
 */
export async function GET() {
  return NextResponse.json(
    {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'seo-platform-frontend',
      uptime: process.uptime(),
    },
    { status: 200 }
  );
}
