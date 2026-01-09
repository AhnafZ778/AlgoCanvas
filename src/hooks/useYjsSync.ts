'use client';

/**
 * useYjsSync - Hook for Yjs synchronization
 * 
 * Connects the Zustand canvas store to Yjs for real-time collaboration.
 */

import { useEffect, useRef, useCallback } from 'react';
import { useCanvasStore } from '@/store/useCanvasStore';
import {
  initSync,
  disconnectSync,
  yElements,
  setYjsElement,
  deleteYjsElement,
  setLocalPresence,
  getAllPresence,
  getProvider,
  generateRandomUser,
  getLocalClientId,
  type UserPresence,
} from '@/lib/sync/yjs';
import type { CanvasElement } from '@/types/canvas';

// =============================================================================
// TYPES
// =============================================================================

interface UseYjsSyncOptions {
  roomId: string;
  enabled?: boolean;
}

interface UseYjsSyncReturn {
  isConnected: boolean;
  users: UserPresence[];
  localUser: UserPresence | null;
  updateCursor: (x: number, y: number) => void;
}

// =============================================================================
// HOOK
// =============================================================================

export function useYjsSync({ 
  roomId, 
  enabled = true 
}: UseYjsSyncOptions): UseYjsSyncReturn {
  const isConnectedRef = useRef(false);
  const localUserRef = useRef<UserPresence | null>(null);
  const isSyncingRef = useRef(false);
  
  // Store actions
  const elements = useCanvasStore((state) => state.elements);
  const setElements = useCanvasStore((state) => state.setElements);
  const addElement = useCanvasStore((state) => state.addElement);
  const updateElement = useCanvasStore((state) => state.updateElement);
  const removeElement = useCanvasStore((state) => state.removeElement);
  
  // Initialize sync
  useEffect(() => {
    if (!enabled) return;
    
    const provider = initSync(roomId);
    
    // Generate local user identity
    const { name, color } = generateRandomUser();
    localUserRef.current = {
      id: String(getLocalClientId()),
      name,
      color,
      cursor: null,
      selectedIds: [],
    };
    
    // Set initial presence
    setLocalPresence(localUserRef.current);
    
    // Handle connection status
    const handleStatus = (event: { status: string }) => {
      isConnectedRef.current = event.status === 'connected';
      
      if (event.status === 'connected') {
        // On first connect, sync existing local elements to Yjs
        // Only if Yjs is empty (we're the first user)
        if (yElements.size === 0 && elements.size > 0) {
          isSyncingRef.current = true;
          elements.forEach((element) => {
            setYjsElement(element);
          });
          isSyncingRef.current = false;
        }
      }
    };
    
    provider.on('status', handleStatus);
    
    // Observe Yjs changes → update local Zustand store
    const handleYjsChange = () => {
      if (isSyncingRef.current) return;
      
      isSyncingRef.current = true;
      
      // Build new elements map from Yjs
      const newElements = new Map<string, CanvasElement>();
      yElements.forEach((value, key) => {
        newElements.set(key, value);
      });
      
      // Update Zustand store directly
      setElements(newElements);
      
      isSyncingRef.current = false;
    };
    
    yElements.observe(handleYjsChange);
    
    // Initial load from Yjs if it has data
    if (yElements.size > 0) {
      handleYjsChange();
    }
    
    return () => {
      yElements.unobserve(handleYjsChange);
      provider.off('status', handleStatus);
      disconnectSync();
    };
  }, [roomId, enabled, setElements]);
  
  // Sync local changes to Yjs
  // This uses a custom subscription to avoid re-renders
  useEffect(() => {
    if (!enabled) return;
    
    // Subscribe to store changes
    const unsubscribe = useCanvasStore.subscribe((state, prevState) => {
      if (isSyncingRef.current) return;
      
      // Detect added/updated elements
      state.elements.forEach((element, id) => {
        const prevElement = prevState.elements.get(id);
        if (!prevElement || JSON.stringify(element) !== JSON.stringify(prevElement)) {
          setYjsElement(element);
        }
      });
      
      // Detect removed elements
      prevState.elements.forEach((_, id) => {
        if (!state.elements.has(id)) {
          deleteYjsElement(id);
        }
      });
    });
    
    return unsubscribe;
  }, [enabled]);
  
  // Throttled cursor update
  const updateCursor = useCallback((x: number, y: number) => {
    if (!localUserRef.current) return;
    
    setLocalPresence({
      cursor: { x, y },
    });
  }, []);
  
  // Get connected users (placeholder - would need awareness subscription)
  const users = Array.from(getAllPresence().values());
  
  return {
    isConnected: isConnectedRef.current,
    users,
    localUser: localUserRef.current,
    updateCursor,
  };
}

export default useYjsSync;
