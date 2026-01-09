/**
 * AlgoCanvas - Yjs Sync Provider
 * 
 * Real-time collaboration using Yjs CRDTs.
 * Uses y-websocket for WebSocket transport.
 */

import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import type { CanvasElement } from '@/types/canvas';

// =============================================================================
// TYPES
// =============================================================================

export interface UserPresence {
  id: string;
  name: string;
  color: string;
  cursor: { x: number; y: number } | null;
  selectedIds: string[];
}

// =============================================================================
// YJS DOCUMENT
// =============================================================================

/** 
 * The shared Yjs document. 
 * All changes to this doc are automatically synced to other clients.
 */
export const doc = new Y.Doc();

/**
 * Shared elements map - stores all canvas elements.
 * Key: element.id, Value: serialized CanvasElement
 */
export const yElements = doc.getMap<CanvasElement>('elements');

/**
 * Shared stage state (zoom, pan)
 * We don't sync this by default - each user controls their own viewport
 */
// export const yStage = doc.getMap<number>('stage');

// =============================================================================
// WEBSOCKET PROVIDER
// =============================================================================

let provider: WebsocketProvider | null = null;

/**
 * Initialize the WebSocket provider and connect to a room.
 * Uses public yjs demo server for development.
 */
export function initSync(roomId: string): WebsocketProvider {
  if (provider) {
    // Already connected
    return provider;
  }
  
  // Use public demo server for development
  // In production, use your own Hocuspocus server
  const wsUrl = process.env.NEXT_PUBLIC_YJS_WS_URL || 'wss://demos.yjs.dev';
  
  provider = new WebsocketProvider(
    wsUrl,
    `algocanvas-${roomId}`,
    doc,
    { connect: true }
  );
  
  // Log connection status
  provider.on('status', (event: { status: string }) => {
    console.log('[Yjs] Connection status:', event.status);
  });
  
  return provider;
}

/**
 * Disconnect from the WebSocket server
 */
export function disconnectSync(): void {
  if (provider) {
    provider.disconnect();
    provider = null;
  }
}

/**
 * Get the current provider (if connected)
 */
export function getProvider(): WebsocketProvider | null {
  return provider;
}

/**
 * Check if currently connected
 */
export function isConnected(): boolean {
  return provider?.wsconnected ?? false;
}

// =============================================================================
// AWARENESS (Presence)
// =============================================================================

/**
 * Set local user presence (cursor, selection, etc.)
 */
export function setLocalPresence(presence: Partial<UserPresence>): void {
  if (!provider) return;
  
  const current = provider.awareness.getLocalState() as UserPresence | null;
  provider.awareness.setLocalState({
    ...current,
    ...presence,
  });
}

/**
 * Get all connected users' presence
 */
export function getAllPresence(): Map<number, UserPresence> {
  if (!provider) return new Map();
  
  const states = provider.awareness.getStates();
  const result = new Map<number, UserPresence>();
  
  states.forEach((state, clientId) => {
    if (state && typeof state === 'object') {
      result.set(clientId, state as UserPresence);
    }
  });
  
  return result;
}

/**
 * Get the local client ID
 */
export function getLocalClientId(): number {
  return doc.clientID;
}

// =============================================================================
// ELEMENT SYNC HELPERS
// =============================================================================

/**
 * Convert local elements Map to Y.Map
 */
export function syncElementsToYjs(elements: Map<string, CanvasElement>): void {
  doc.transact(() => {
    // Clear and repopulate (for initial sync)
    yElements.clear();
    elements.forEach((element, id) => {
      yElements.set(id, element);
    });
  });
}

/**
 * Add or update a single element
 */
export function setYjsElement(element: CanvasElement): void {
  yElements.set(element.id, element);
}

/**
 * Remove an element
 */
export function deleteYjsElement(id: string): void {
  yElements.delete(id);
}

/**
 * Get all elements from Yjs
 */
export function getYjsElements(): Map<string, CanvasElement> {
  const result = new Map<string, CanvasElement>();
  yElements.forEach((value, key) => {
    result.set(key, value);
  });
  return result;
}

// =============================================================================
// RANDOM USER HELPERS
// =============================================================================

const COLORS = [
  '#f87171', // red
  '#fb923c', // orange  
  '#fbbf24', // yellow
  '#4ade80', // green
  '#22d3ee', // cyan
  '#60a5fa', // blue
  '#a78bfa', // violet
  '#f472b6', // pink
];

const NAMES = [
  'Owl', 'Fox', 'Bear', 'Wolf', 'Hawk', 
  'Lynx', 'Deer', 'Crow', 'Seal', 'Hare',
];

/**
 * Generate a random user identity
 */
export function generateRandomUser(): { name: string; color: string } {
  const name = NAMES[Math.floor(Math.random() * NAMES.length)];
  const color = COLORS[Math.floor(Math.random() * COLORS.length)];
  return { name: `${name} ${Math.floor(Math.random() * 100)}`, color };
}
