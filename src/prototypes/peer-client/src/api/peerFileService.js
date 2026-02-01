/**
 * Peer-First File Retrieval Service
 * Implements hybrid peer/server file download strategy
 */

/**
 * Get file with peer availability info
 * Returns list of peers holding file, prefers direct peer transfer
 */
export async function getFileWithPeerInfo(fileId) {
  try {
    // Get file details
    const fileDetails = await fetch(`/api/files/${fileId}/details`).then((r) =>
      r.json()
    );

    // Get peers holding this file
    const peersResponse = await fetch(`/api/files/${fileId}/peers`).then((r) =>
      r.json()
    );

    return {
      ...fileDetails,
      availablePeers: peersResponse.peers || [],
      fallbackAvailable: true,
    };
  } catch (error) {
    console.error('Error fetching file info:', error);
    throw error;
  }
}

/**
 * Download file with peer-first strategy
 * Attempts peer transfer first, falls back to server
 */
export async function downloadFileWithPeerStrategy(fileId, fileDetails) {
  const peers = fileDetails?.availablePeers || [];
  const onlinePeers = peers.filter((p) => p.online_status);

  // Try peer transfer first
  if (onlinePeers.length > 0) {
    for (const peer of onlinePeers) {
      try {
        console.log(
          `Attempting peer transfer from ${peer.peer_id} for file ${fileId}`
        );
        // Emit event to initiate WebRTC transfer
        window.dispatchEvent(
          new CustomEvent('peer-file-transfer', {
            detail: {
              fileId,
              peerId: peer.peer_id,
              fileName: fileDetails.filename,
            },
          })
        );

        // Wait for transfer (with timeout)
        const result = await waitForPeerTransfer(fileId, 30000);
        if (result) {
          console.log(`Successfully transferred file from peer`);
          return result;
        }
      } catch (error) {
        console.warn(`Peer transfer failed, trying next peer:`, error);
        continue;
      }
    }
  }

  // Fall back to server download
  console.log('No peers available, falling back to server download');
  return downloadFileFromServer(fileId);
}

/**
 * Download file directly from server
 */
export async function downloadFileFromServer(fileId) {
  try {
    const response = await fetch(`/api/files/${fileId}`);

    if (!response.ok) {
      throw new Error(`Server returned ${response.status}`);
    }

    const blob = await response.blob();
    return blob;
  } catch (error) {
    console.error('Server download failed:', error);
    throw error;
  }
}

/**
 * Wait for peer file transfer with timeout
 */
function waitForPeerTransfer(fileId, timeout = 30000) {
  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      reject(new Error(`Peer transfer timeout for file ${fileId}`));
    }, timeout);

    const handleTransferComplete = (event) => {
      if (event.detail?.fileId === fileId) {
        clearTimeout(timeoutId);
        window.removeEventListener('peer-file-transfer-complete', handleTransferComplete);
        resolve(event.detail.blob);
      }
    };

    window.addEventListener('peer-file-transfer-complete', handleTransferComplete);
  });
}

/**
 * Register peer with backend
 */
export async function registerPeer(peerId) {
  try {
    const response = await fetch('/api/peers/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ peerId }),
    });

    if (!response.ok) throw new Error('Failed to register peer');
    return await response.json();
  } catch (error) {
    console.error('Peer registration error:', error);
    throw error;
  }
}

/**
 * Send peer heartbeat
 */
export async function sendPeerHeartbeat(peerId) {
  try {
    const response = await fetch(`/api/peers/${peerId}/heartbeat`, {
      method: 'POST',
    });

    if (!response.ok) throw new Error('Failed to send heartbeat');
    return await response.json();
  } catch (error) {
    console.error('Heartbeat error:', error);
    // Don't throw - heartbeat failures shouldn't break the app
  }
}

/**
 * Announce file to peer registry
 */
export async function announceFileOnPeer(peerId, fileId) {
  try {
    const response = await fetch(`/api/peers/${peerId}/files/${fileId}`, {
      method: 'POST',
    });

    if (!response.ok) throw new Error('Failed to announce file');
    return await response.json();
  } catch (error) {
    console.error('File announcement error:', error);
    throw error;
  }
}

/**
 * Remove file from peer
 */
export async function removeFileFromPeer(peerId, fileId) {
  try {
    const response = await fetch(`/api/peers/${peerId}/files/${fileId}`, {
      method: 'DELETE',
    });

    if (!response.ok) throw new Error('Failed to remove file');
    return await response.json();
  } catch (error) {
    console.error('File removal error:', error);
    throw error;
  }
}

/**
 * Get online peers
 */
export async function getOnlinePeers() {
  try {
    const response = await fetch('/api/peers');
    if (!response.ok) throw new Error('Failed to fetch peers');
    return await response.json();
  } catch (error) {
    console.error('Fetch peers error:', error);
    throw error;
  }
}

/**
 * Get files from peer
 */
export async function getPeerFiles(peerId) {
  try {
    const response = await fetch(`/api/peers/${peerId}/files`);
    if (!response.ok) throw new Error('Failed to fetch peer files');
    return await response.json();
  } catch (error) {
    console.error('Fetch peer files error:', error);
    throw error;
  }
}

/**
 * Create active session
 */
export async function createSession(roomId, peerId = null) {
  try {
    const response = await fetch('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId, peerId }),
    });

    if (!response.ok) throw new Error('Failed to create session');
    return await response.json();
  } catch (error) {
    console.error('Session creation error:', error);
    throw error;
  }
}

/**
 * End active session
 */
export async function endSession(roomId) {
  try {
    const response = await fetch(`/api/sessions/${roomId}`, {
      method: 'DELETE',
    });

    if (!response.ok) throw new Error('Failed to end session');
    return await response.json();
  } catch (error) {
    console.error('Session end error:', error);
    throw error;
  }
}

/**
 * Get room participants
 */
export async function getRoomParticipants(roomId) {
  try {
    const response = await fetch(`/api/sessions/room/${roomId}`);
    if (!response.ok) throw new Error('Failed to fetch room');
    return await response.json();
  } catch (error) {
    console.error('Fetch room error:', error);
    throw error;
  }
}

/**
 * Update session activity
 */
export async function updateSessionActivity(roomId) {
  try {
    const response = await fetch(`/api/sessions/${roomId}/activity`, {
      method: 'POST',
    });

    if (!response.ok) throw new Error('Failed to update activity');
    return await response.json();
  } catch (error) {
    console.error('Update activity error:', error);
    // Don't throw - activity updates are non-critical
  }
}
