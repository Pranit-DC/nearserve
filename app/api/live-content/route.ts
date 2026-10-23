import { NextRequest, NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebase-admin';
import { protectAdminApi } from '@/lib/api-auth';
import { serializeFirestoreData } from '@/lib/firestore-serialization';

const content = () => adminDb.collection('refresh_data');

export async function GET(request: NextRequest) {
  try {
    const requested = Number(request.nextUrl.searchParams.get('limit') || 10);
    if (!Number.isInteger(requested) || requested < 1 || requested > 100) {
      return NextResponse.json({ error: 'Limit must be between 1 and 100' }, { status: 400 });
    }
    const snapshot = await content().orderBy('timestamp', 'desc').limit(requested).get();
    const items = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
    return NextResponse.json({ success: true, count: items.length, content: serializeFirestoreData(items) });
  } catch (error) {
    console.error('Failed to read live content:', error);
    return NextResponse.json({ error: 'Unable to load updates' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const denied = await protectAdminApi(request);
  if (denied) return denied;
  try {
    const { title, message } = await request.json();
    if (typeof title !== 'string' || !title.trim() || title.length > 200 ||
        typeof message !== 'string' || !message.trim() || message.length > 1000) {
      return NextResponse.json({ error: 'A title (up to 200 characters) and message (up to 1000 characters) are required' }, { status: 400 });
    }
    const doc = await content().add({ title: title.trim(), message: message.trim(), timestamp: FieldValue.serverTimestamp() });
    return NextResponse.json({ success: true, id: doc.id }, { status: 201 });
  } catch (error) {
    console.error('Failed to create live content:', error);
    return NextResponse.json({ error: 'Unable to save update' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const denied = await protectAdminApi(request);
  if (denied) return denied;
  try {
    const { id, title, message } = await request.json();
    if (typeof id !== 'string' || !id || id.includes('/') ||
        typeof title !== 'string' || !title.trim() || title.length > 200 ||
        typeof message !== 'string' || !message.trim() || message.length > 1000) {
      return NextResponse.json({ error: 'A valid id, title and message are required' }, { status: 400 });
    }
    const doc = content().doc(id);
    if (!(await doc.get()).exists) return NextResponse.json({ error: 'Update not found' }, { status: 404 });
    await doc.update({ title: title.trim(), message: message.trim(), timestamp: FieldValue.serverTimestamp() });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to edit live content:', error);
    return NextResponse.json({ error: 'Unable to save update' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const denied = await protectAdminApi(request);
  if (denied) return denied;
  const id = request.nextUrl.searchParams.get('id');
  if (!id || id.includes('/')) return NextResponse.json({ error: 'A valid id is required' }, { status: 400 });
  try {
    await content().doc(id).delete();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete live content:', error);
    return NextResponse.json({ error: 'Unable to delete update' }, { status: 500 });
  }
}
