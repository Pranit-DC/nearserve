'use client';

import { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, QueryConstraint, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase-client';

interface UseRealtimeJobsOptions {
  userId: string | null; // This is the database user document ID (userProfile.id)
  role: 'worker' | 'customer';
  enabled?: boolean;
}

interface Job {
  id: string;
  description: string;
  details: string | null;
  date: any;
  time: any;
  location: string;
  charge: number;
  platformFee?: number | null;
  workerEarnings?: number | null;
  status: string;
  customerId?: string;
  workerId?: string;
  customer?: any;
  worker?: any;
  review?: any;
  [key: string]: any;
}

/**
 * Real-time Firestore listener for jobs
 * Automatically updates when database changes
 * NOTE: userId should be the database user document ID (userProfile.id), not Firebase UID
 */
export function useRealtimeJobs({ userId, role, enabled = true }: UseRealtimeJobsOptions) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Set up the real-time listener with the user document ID
  useEffect(() => {
    setJobs([]);
    if (!enabled || !userId) {
      setLoading(false);
      return;
    }

    console.log(`[Realtime] Setting up listener for ${role} with user ID: ${userId}`);
    setLoading(true);
    setError(null);

    try {
      // Build query based on role using user document ID
      const jobsRef = collection(db, 'jobs');
      const constraints: QueryConstraint[] = [
        role === 'worker' 
          ? where('workerId', '==', userId)
          : where('customerId', '==', userId),
        orderBy('createdAt', 'desc')
      ];

      const q = query(jobsRef, ...constraints);

      let pending: AbortController | null = null;
      // Set up real-time listener
      const unsubscribe = onSnapshot(
        q,
        async () => {
          const controller = new AbortController();
          pending?.abort();
          pending = controller;
          try {
            const response = await fetch(`/api/${role}/jobs`, { signal: controller.signal });
            if (!response.ok) throw new Error('Unable to load your jobs. Please try again.');
            const data = await response.json();
            if (controller.signal.aborted) return;
            setJobs(data.jobs ?? []);
            setLoading(false);
            setError(null);
          } catch (error) {
            if (controller.signal.aborted) return;
            setError(error instanceof Error ? error.message : 'Unable to load jobs');
            setLoading(false);
          }
        },
        (err) => {
          console.error('[Realtime] Listener error:', err);
          setError(err.message);
          setLoading(false);
        }
      );

      // Cleanup listener on unmount
      return () => {
        console.log(`[Realtime] Cleaning up listener for ${role}`);
        pending?.abort();
        unsubscribe();
      };
    } catch (err: any) {
      console.error('[Realtime] Setup error:', err);
      setError(err.message);
      setLoading(false);
    }
  }, [userId, role, enabled]);

  return { jobs, loading, error };
}
