'use client';

/**
 * LiveContentDisplay Component
 * 
 * Purpose: Display real-time content from Firestore without page reloads
 * Data Source: Firestore collection 'refresh_data'
 * Update Method: WebSocket-based real-time listener
 * 
 * Features:
 * - Instant updates when Firestore data changes
 * - Smooth transitions without flicker
 * - Loading and error states
 * - Connection status indicator
 * - Responsive design
 * - Production-ready with proper error handling
 */

import React from 'react';
import { useLiveContent } from '@/hooks/use-live-content';

interface LiveContentDisplayProps {
  className?: string;
  showConnectionStatus?: boolean;
  maxItems?: number;
}

/**
 * Main component for displaying live Firestore content
 */
export function LiveContentDisplay({ 
  className = '',
  showConnectionStatus = true,
  maxItems = 10
}: LiveContentDisplayProps) {
  // Use the custom hook to get real-time data
  const { content, loading, error, isConnected } = useLiveContent();

  return (
    <div id="liveContent" className={`live-content-container ${className}`}>
      {showConnectionStatus && (
        <p role="status" className="mb-4 text-sm text-muted-foreground">
          {isConnected ? "Connected to the live feed" : "Disconnected from the live feed"}
        </p>
      )}

      {/* Loading State */}
      {loading && (
        <div
          className="flex items-center justify-center py-12"
        >
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-muted-foreground">
              Connecting to live content...
            </p>
          </div>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div
          className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4"
        >
          <div className="flex items-start gap-3">
            <svg aria-hidden="true"
              className="w-5 h-5 text-red-500 mt-0.5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <h3 className="font-semibold text-red-800 dark:text-red-200">
                Connection Error
              </h3>
              <p className="text-sm text-destructive mt-1">
                {error}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Content Display */}
      {!loading && !error && content.length === 0 && (
        <div
          className="text-center py-12 px-4 bg-muted/30 rounded-lg border-2 border-dashed border-muted-foreground/20"
        >
          <svg aria-hidden="true"
            className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p className="text-muted-foreground">
            No content available yet
          </p>
          <p className="text-sm text-muted-foreground/70 mt-1">
            Add data to the 'refresh_data' collection in Firestore
          </p>
        </div>
      )}

      {/* Live content items */}
      {!loading && !error && content.length > 0 && (
        <div className="space-y-4">
          <>
            {content.slice(0, maxItems).map((item) => (
              <div
                key={item.id}
                className="bg-card border border-border rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                {/* Title */}
                <h2
                  className="text-xl font-semibold text-foreground mb-2"
                >
                  {item.title}
                </h2>

                {/* Message */}
                <p
                  className="text-muted-foreground leading-relaxed"
                >
                  {item.message}
                </p>

                {/* Timestamp (if available) */}
                {item.timestamp && (
                  <div
                    className="mt-3 pt-3 border-t border-border"
                  >
                    <p className="text-xs text-muted-foreground/70">
                      Updated: {formatTimestamp(item.timestamp)}
                    </p>
                  </div>
                )}

              </div>
            ))}
          </>
        </div>
      )}

      {/* Debug Info (only in development) */}
      {process.env.NODE_ENV === 'development' && (
        <div className="mt-6 p-4 bg-muted/50 rounded-lg border border-border">
          <p className="text-xs font-mono text-muted-foreground">
            🔍 Debug Info: {content.length} items | 
            {isConnected ? 'Connected' : 'Disconnected'}.
            {loading ? ' ⏳ Loading' : ' ✓ Ready'}
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * Format Firestore timestamp for display
 */
function formatTimestamp(timestamp: any): string {
  try {
    if (!timestamp) return 'Unknown';
    
    // Handle Firestore Timestamp
    if (timestamp.toDate && typeof timestamp.toDate === 'function') {
      return timestamp.toDate().toLocaleString();
    }
    
    // Handle Date object
    if (timestamp instanceof Date) {
      return timestamp.toLocaleString();
    }
    
    // Handle timestamp in milliseconds
    if (typeof timestamp === 'number') {
      return new Date(timestamp).toLocaleString();
    }
    
    return 'Unknown';
  } catch (err) {
    console.error('Error formatting timestamp:', err);
    return 'Unknown';
  }
}

/**
 * Lightweight version without animations (for better performance)
 */
export function LiveContentDisplaySimple({ 
  className = '',
  maxItems = 10
}: LiveContentDisplayProps) {
  const { content, loading, error, isConnected } = useLiveContent();

  return (
    <div id="liveContent" className={`live-content-container ${className}`}>
      {loading && <div>Loading live content...</div>}
      {error && <div className="text-red-500">Error: {error}</div>}
      {!loading && !error && content.length === 0 && (
        <div>No content available</div>
      )}
      {!loading && !error && content.length > 0 && (
        <div className="space-y-4">
          {content.slice(0, maxItems).map((item) => (
            <div key={item.id} className="border rounded p-4">
              <h2 className="text-xl font-semibold">{item.title}</h2>
              <p className="text-gray-600">{item.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default LiveContentDisplay;
