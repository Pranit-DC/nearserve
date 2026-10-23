import { NextRequest, NextResponse } from 'next/server';
import { markNotificationAsRead } from '@/lib/notification-service';
import { protectApiRoute } from '@/lib/api-auth';
import { adminDb } from '@/lib/firebase-admin';

export async function POST(req: NextRequest) {
  try {
    const { user, response } = await protectApiRoute(req);
    if (response) return response;

    const { notificationId } = await req.json();

    if (!notificationId) {
      return NextResponse.json(
        { error: 'Notification ID is required' },
        { status: 400 }
      );
    }

    const notification = await adminDb.collection("notifications").doc(notificationId).get();
    if (!notification.exists || notification.data()?.userId !== user.id) {
      return NextResponse.json({ error: "Notification not found" }, { status: 404 });
    }
    const result = await markNotificationAsRead(notificationId);

    if (result.success) {
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json(
        { error: 'Failed to mark notification as read' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Error in mark-read API:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
