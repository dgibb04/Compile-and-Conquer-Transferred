# Text Editor Prototype

## Purpose:
- To test 2 peers making live edits on the same file
- Test conflict resolution
- Test connection loss and reconnection behaviour

## Error states:
- Either peer disconnects

## To Run:
- Open text_editor.html in a browser

## Features:
- Peer sync (mocked WebRTC)
- Offline mode -> Edits made while offline are buffered and merged on reconnect
- Conflict resolution -> Edits merge on reconnect
- Peer B edits are simulated periodically 