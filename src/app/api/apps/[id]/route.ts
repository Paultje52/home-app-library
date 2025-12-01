import { NextResponse } from 'next/server';
import { appDatabase } from '@/lib/database';
import { statusService } from '@/lib/statusService';
import { UpdateAppRequest } from '@/lib/types';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const app = appDatabase.getById(id);

  if (!app) {
    return NextResponse.json({ error: 'App not found' }, { status: 404 });
  }

  const status = await statusService.getAppStatus(app);
  return NextResponse.json({ ...app, status });
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body: UpdateAppRequest = await request.json();

  const app = appDatabase.update(id, body);
  if (!app) {
    return NextResponse.json({ error: 'App not found' }, { status: 404 });
  }

  statusService.clearCache(app.id);
  const status = await statusService.refreshAppStatus(app.id);

  return NextResponse.json({ ...app, status });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const deleted = appDatabase.delete(id);

  if (!deleted) {
    return NextResponse.json({ error: 'App not found' }, { status: 404 });
  }

  statusService.clearCache(id);
  return new NextResponse(null, { status: 204 });
}
