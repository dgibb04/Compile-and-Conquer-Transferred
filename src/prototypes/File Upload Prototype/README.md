# File Upload Prototype

## Purpose:
- To test file uploading on browsers

## Error states:
- File transfer fails to peer or to server
- The app simulates this behaviour by adding a random chance of either error condition

## To Run:
- Open file_transfer.html in a browser
- A test text file is provided (test_data.txt) to use as a sample file to upload in the app

## Features:
- Peer discovery simulation (60% chance of success)
- Fallback to server if no peers found
- Error state for failed upload to server (15% chance)