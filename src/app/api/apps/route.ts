import { NextResponse } from 'next/server';
import { appDatabase } from '@/lib/database';
import { statusService } from '@/lib/statusService';
import { CreateAppRequest } from '@/lib/types';

export async function GET() {
  const apps = await statusService.getAllAppsWithStatus();
  return NextResponse.json(apps);
}

export async function POST(request: Request) {
  const body: CreateAppRequest = await request.json();

  if (!body.name || !body.url || !body.icon || !body.healthCheck) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  const app = appDatabase.create(body);
  const status = await statusService.refreshAppStatus(app.id);

  return NextResponse.json({ ...app, status }, { status: 201 });
}
