import * as Y from 'yjs'

// global map of rooms to Y.Docs
const yDocs = new Map();

export function getYDoc(roomName) {
  if (!yDocs.has(roomName)) {
    yDocs.set(roomName, new Y.Doc());
  }
  return yDocs.get(roomName);
}