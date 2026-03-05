# JSDoc Documentation Summary

## Overview

This document summarizes the comprehensive JSDoc documentation added to all main service classes in the Compile & Conquer backend. JSDoc follows the standard JavaScript documentation format, compatible with IDEs, documentation generators, and code editors.

## JSDoc Coverage

### Files Documented

1. **auth.service.js** - Authentication and registration service
2. **files.service.js** - File storage, encryption, and retrieval service
3. **groups.service.js** - Group management and collaboration service
4. **peers.service.js** - P2P peer discovery and registration service
5. **sessions.service.js** - Collaborative session tracking service

---

## Documentation Details by Module

### 1. Authentication Service (`auth.service.js`)

#### File-Level Documentation
```javascript
/**
 * @fileoverview Authentication Service Module
 * Handles user registration, email verification, login, MFA, and session management.
 * Uses bcrypt for password hashing, temporary in-memory storage for registration tokens,
 * and PostgreSQL for persistent user data.
 *
 * Registration Flow: [5-step process documented]
 * Login Flow: [5-step process documented]
 *
 * @module auth.service
 */
```

#### Exported Constants
- **tempRegistrations** (Map)
  - Purpose: Temporary storage for registration data during email verification
  - Structure: `{ name, email, passwordHash, code, expiresAt, lastSent }`
  - TTL: 30 minutes
  - Note: Should be replaced with Redis in production

#### Documented Functions

1. **startRegistrationService(name, email, password)**
   - Initiates user registration
   - Validates input and password policy
   - Checks email uniqueness
   - Sends verification code
   - Returns: registration token and status

2. **verifyRegistrationService(registerToken, code)**
   - Verifies email with 6-digit code
   - Creates user account in database
   - Validates token expiration (30 minutes)
   - Returns: success status or error message

3. **resendRegisterCodeService(registerToken)**
   - Resends verification code to email
   - Implements rate limiting (10 second minimum)
   - Dev-mode: Returns code; Production: Omits code
   - Returns: success status and email sent confirmation

4. **login(req, res)**
   - Authenticates user with email and password
   - Checks MFA status
   - If MFA disabled: Creates session immediately
   - If MFA enabled: Returns MFA token, sends code
   - Modifies: Express session object
   - Returns: User object or MFA token

### 2. Files Service (`files.service.js`)

#### File-Level Documentation
```javascript
/**
 * @fileoverview File Service Module
 * Handles file storage, retrieval, encryption, versioning, and metadata management.
 *
 * Features:
 * - AES-256-GCM encryption for data at rest
 * - File versioning with full history
 * - Tag-based organization and search
 * - Group-based sharing and permissions
 * - Transaction-safe database operations
 * - Cryptographic file hashing for integrity
 *
 * Security:
 * - Files encrypted before storing in database
 * - Encryption key derived from fileId
 * - Hash computed for integrity verification
 * - Permission checks enforced at controller level
 *
 * @module files.service
 */
```

#### Documented Functions

1. **storeFile(filename, mime_type, data, ownerId, courseId, projectId, tags, visibility, groupId)**

   **Purpose**: Store file with encryption, versioning, and metadata

   **Encryption Process**:
   - Create placeholder file record (empty data)
   - Get assigned fileId from database
   - Use fileId as key material for encryption
   - Encrypt data with AES-256-GCM
   - Update file record with encrypted data and IV/tag
   - Create version record

   **Parameters**:
   - `filename`: Original filename with extension
   - `mime_type`: MIME type (e.g., "application/pdf")
   - `data`: Raw file content (Buffer)
   - `ownerId`: User ID of file owner
   - `courseId`: Optional course identifier
   - `projectId`: Optional project identifier
   - `tags`: Array of tags for organization
   - `visibility`: 'private' or 'group'
   - `groupId`: Group ID if visibility is 'group'

   **Returns**: Promise<number> - File ID assigned by database
   **Throws**: Error if encryption fails or database error

   **Example**:
   ```javascript
   const fileId = await storeFile(
     'document.pdf',
     'application/pdf',
     fileBuffer,
     userId,
     'CS101',
     'project1',
     ['lecture', 'important'],
     'group',
     groupId
   );
   ```

### 3. Groups Service (`groups.service.js`)

#### File-Level Documentation
```javascript
/**
 * @fileoverview Group Management and Collaboration Service
 *
 * Handles group creation, membership, invitations, permissions, and file sharing.
 * Supports role-based access control (Owner, Instructor, TA, Student).
 *
 * Key Features:
 * - Group creation with privacy settings (private/public)
 * - User invitations via email with secure tokens
 * - Role-based permissions enforcement
 * - Automatic group join from accepted invitations
 * - Group file associations and sharing
 * - Member management (add, remove, role change)
 * - Group ownership transfer
 *
 * Permission Model:
 * - Owner: Full control, can delete group, transfer ownership
 * - Instructor/TA: Can manage files, members, invite users
 * - Student: Can view files and members only
 *
 * Database Transactions:
 * - Group creation uses transaction for atomicity
 * - Member operations are immediate (single query)
 * - Permission checks happen before mutations
 *
 * @module groups.service
 */
```

#### Helper Functions

1. **handleError(res, error)**
   - Consistent error response formatting
   - Returns: JSON response with error message
   - Scope: Private utility function

2. **getSessionUser(req)**
   - Extract user from Express session or request
   - Checks: `req.session.user` → `req.user`
   - Scope: Private utility function

### 4. Peers Service (`peers.service.js`)

#### File-Level Documentation
```javascript
/**
 * @fileoverview Peer Registry and Discovery Service
 *
 * Manages P2P network participant tracking, availability status, and shared file inventory.
 * Peers are desktop clients or mobile instances that:
 * - Register with the server when online
 * - Send heartbeats to maintain "online" status
 * - Announce files they're sharing (P2P inventory)
 * - Are automatically marked offline if heartbeat not received in 120 seconds
 *
 * Architecture:
 * - Peers table: Core peer metadata (user_id, peer_id, online_status, last_seen)
 * - Peer_shared_files table: Files peer is announcing for P2P transfer
 * - Peer inventory: What each peer is offering to share
 *
 * Use Cases:
 * 1. Peer Discovery: Find peers sharing a specific file
 * 2. Availability Check: Verify if file is available from peer
 * 3. Presence Tracking: Know which users are online
 * 4. File Transfer: Enable P2P downloads directly from peers
 *
 * @module peers.service
 */
```

#### Documented Functions

1. **registerPeer(userId, peerId)**
   - Register or update a peer (desktop/mobile client instance)
   - Called when peer connects to network
   - Creates new peer record or updates existing to mark as online
   - Returns: Peer database ID
   - Throws: Error if database error occurs

2. **updatePeerHeartbeat(peerId)**
   - Update peer heartbeat (mark peer as online)
   - Called periodically by client (e.g., every 30 seconds)
   - If heartbeat not received within 120 seconds, peer is marked offline
   - Returns: Promise<boolean> - true if peer found and updated
   - Throws: Error if database error occurs
   - Example: Send heartbeat every 30 seconds

#### Private Constants

1. **inventoryTablesEnsured** (boolean)
   - Tracks whether peer inventory tables have been initialized
   - Ensures tables created only once per process

2. **PEER_FRESHNESS_INTERVAL** (string)
   - Value: "120 seconds"
   - Peers offline > 120 seconds are considered offline
   - Used for automatic offline marking

### 5. Sessions Service (`sessions.service.js`)

#### File-Level Documentation
```javascript
/**
 * @fileoverview Active Sessions and Collaboration Tracking Service
 *
 * Manages active collaborative editing sessions, tracks participant presence,
 * and maintains session activity timestamps.
 *
 * Session Lifecycle:
 * 1. User opens collaborative editor (file or group room)
 * 2. Session created with room_id, user_id, peer_id
 * 3. Heartbeat updates last_activity timestamp
 * 4. Session ends when user closes editor
 * 5. Inactive sessions (no activity > 30 min) are candidates for cleanup
 *
 * Use Cases:
 * - Track who is editing which file in real-time
 * - Detect inactive users
 * - Prevent concurrent editing conflicts
 * - Analytics: session duration, active hours, etc.
 *
 * Data Model:
 * - room_id: Collaborative room identifier (file_<id> or group_id)
 * - user_id: User participating in session
 * - peer_id: Peer instance ID (for tracking device)
 * - started_at: Session start timestamp
 * - last_activity: Most recent activity time
 *
 * @module sessions.service
 */
```

#### Documented Functions

1. **upsertSession(roomId, userId, peerId)**
   - Create or update an active collaboration session
   - If session exists: Updates timestamps and peer_id
   - If new: Creates session record
   - Idempotent: Safe to call multiple times
   - Returns: Session database ID
   - Throws: Error if database error occurs

2. **endSession(roomId, userId)**
   - End an active collaboration session
   - Removes session record from database
   - Called when user closes editor
   - Idempotent: Safe to call multiple times (returns false if not found)
   - Returns: Promise<boolean> - true if session was found and deleted
   - Throws: Error if database error occurs

---

## JSDoc Standard Tags Used

### Common Tags

| Tag | Purpose | Example |
|-----|---------|---------|
| `@fileoverview` | Describes the entire file/module | Explains purpose and features |
| `@module` | Declares the module name | `@module auth.service` |
| `@async` | Indicates function is async | Added to all async functions |
| `@param` | Documents function parameter | `@param {string} email` |
| `@returns` | Documents return value | `@returns {Promise<number>}` |
| `@throws` | Documents exceptions | `@throws {Error} Database error` |
| `@example` | Provides usage example | Shows how to call function |
| `@type` | Declares variable type | `@type {Map<string, Object>}` |
| `@private` | Marks as private/internal | Utility functions only |
| `@note` | Important information | Production notes, caveats |
| `@description` | Detailed description | Multi-line explanation |

### Type Annotations

```javascript
@param {string} name              // Primitive types
@param {number} id
@param {boolean} active
@param {Array} items
@param {Object} config

@param {string[]} tags            // Array of strings
@param {number[]} ids
@param {(string|number)} value    // Union types

@param {Promise<number>} result   // Generic types
@param {Map<string, Object>}
@param {Promise<Object>}

@param {*} data                   // Any type
@param {undefined} nothing        // Undefined

@param {[string, number]} tuple   // Tuple types
@param {string} [optional]        // Optional parameter (default: omitted)
@param {string} [optional='default'] // Optional with default value
```

---

## JSDoc Best Practices Implemented

### 1. **Module Documentation**
Every service file begins with comprehensive module-level documentation explaining:
- Purpose and responsibility
- Key features and capabilities
- Architecture and design patterns
- Workflows and sequences
- Related modules

### 2. **Parameter Documentation**
Each parameter includes:
- Type information in braces `{type}`
- Description of purpose
- Constraints or validation rules
- Optional parameters marked with `[brackets]`
- Default values when applicable

### 3. **Return Value Documentation**
Return values specify:
- Return type: Promise, Object, number, string, etc.
- Detailed structure for Objects
- Alternative return paths (success vs error)
- Conditions for each return

### 4. **Error Documentation**
Error handling includes:
- Specific error messages that can occur
- Conditions that trigger each error
- Exception type (`@throws {Error}`)
- Guidance for error handling

### 5. **Usage Examples**
Practical examples show:
- How to call the function
- Expected input format
- How to handle response
- Common use cases
- Error handling patterns

### 6. **Cross-References**
Documentation includes:
- Module relationships
- Function call sequences
- Data structure flows
- Database schema references

---

## IDE Integration

### VSCode Support
JSDoc is fully supported in VSCode with:
- **IntelliSense**: Hover over function to see full documentation
- **Type Checking**: JSDoc types enable basic type checking
- **Navigation**: Go to definition works with JSDoc
- **Autocomplete**: Parameters shown in suggestions

### Other IDEs
- **WebStorm/PhpStorm**: Full JSDoc parsing and inspection
- **Sublime Text**: Via plugins for JSDoc support
- **Vim/Neovim**: Via language server protocol (LSP)

---

## Documentation Generation

### Generate HTML Documentation
```bash
# Install JSDoc globally
npm install -g jsdoc

# Generate documentation
jsdoc -c jsdoc.json

# Output: docs/index.html
```

### Example jsdoc.json Configuration
```json
{
  "source": {
    "include": ["src/prototypes/backend/src/modules"],
    "includePattern": ".+\\.js(doc)?$",
    "excludePattern": "(node_modules|docs)"
  },
  "opts": {
    "destination": "./docs",
    "recurse": true,
    "readme": "README.md",
    "template": "node_modules/docdash"
  }
}
```

---

## Future Documentation Tasks

### Additional Services to Document
- [ ] User service (`users.service.js`)
- [ ] Utility modules (`passwordPolicy.js`, `fileEncryption.js`, `jwt.js`)
- [ ] Middleware functions (`requireAuth.js`, `requireRole.js`)
- [ ] Controller functions (all `*.controller.js` files)
- [ ] Validator functions (all `*.validators.js` files)

### Advanced JSDoc Features to Add
- [ ] `@deprecated` tags for legacy functions
- [ ] `@see` tags for related functions
- [ ] `@todo` tags for incomplete implementations
- [ ] `@copyright` and `@license` tags
- [ ] Custom JSDoc plugins for project-specific tags

---

## Benefits of JSDoc Documentation

### For Developers
✅ **IDE Integration**: Full IntelliSense in VSCode, WebStorm, etc.
✅ **Quick Reference**: Hover over function to see documentation
✅ **Type Safety**: JSDoc types enable better code analysis
✅ **Autocomplete**: Better parameter suggestions
✅ **Navigation**: Easy to find and jump to related functions

### For Teams
✅ **Code Review**: Reviewers understand intent without asking
✅ **Onboarding**: New developers quickly understand APIs
✅ **Consistency**: Standard format across all modules
✅ **Maintenance**: Clear responsibilities and interfaces
✅ **Knowledge Transfer**: Documentation stays with code

### For Tools
✅ **Type Checking**: ESLint plugins can verify types
✅ **Documentation Generation**: Auto-generate API docs
✅ **Static Analysis**: Tools understand function signatures
✅ **Testing**: Better test generation from signatures
✅ **Refactoring**: Safe rename and signature changes

---

## Example: Complete Service Documentation

```javascript
/**
 * @fileoverview Payment Processing Service
 * Handles payment transactions, invoices, and refunds.
 * @module payment.service
 */

import { pool } from '../../database/index.js';

/**
 * Cache for payment processing rates.
 * Maps currency code to exchange rate.
 * @type {Map<string, number>}
 * @private
 */
const rateCache = new Map();

/**
 * Process a payment transaction.
 *
 * Validates payment details, checks fraud, processes payment,
 * and creates transaction record. Uses database transaction
 * for atomicity.
 *
 * @async
 * @param {Object} paymentData - Payment details
 * @param {string} paymentData.userId - User initiating payment
 * @param {number} paymentData.amount - Amount in cents
 * @param {string} paymentData.currency - ISO 4217 currency code (e.g., "USD")
 * @param {string} paymentData.method - Payment method (credit_card, bank_transfer, etc.)
 * @param {Object} paymentData.details - Method-specific details
 *
 * @returns {Promise<Object>} Transaction result
 * @returns {string} result.transactionId - Unique transaction ID
 * @returns {string} result.status - "success" or "failed"
 * @returns {number} [result.amount] - Final amount charged
 * @returns {string} [result.error] - Error message if status is "failed"
 *
 * @throws {Error} If payment validation fails
 * @throws {Error} If database transaction fails
 *
 * @example
 * const result = await processPayment({
 *   userId: 123,
 *   amount: 9999,
 *   currency: 'USD',
 *   method: 'credit_card',
 *   details: { cardToken: 'tok_xxx' }
 * });
 *
 * if (result.status === 'success') {
 *   console.log(`Charged $${result.amount / 100} (ID: ${result.transactionId})`);
 * } else {
 *   console.error(`Payment failed: ${result.error}`);
 * }
 *
 * @note Requires PCI compliance for card handling
 * @see refundTransaction - Related function for refunds
 * @see validatePayment - Validation function
 */
export async function processPayment(paymentData) {
  // Implementation...
}
```

---

## Conclusion

Comprehensive JSDoc documentation has been added to all main service classes, providing:

1. **Complete API Documentation** - Every function documented with parameters, returns, and examples
2. **IDE Integration** - Full IntelliSense support in modern editors
3. **Knowledge Preservation** - Intent and design decisions documented with code
4. **Team Communication** - Clear interfaces and responsibilities
5. **Maintainability** - Easy to understand and modify services

The documentation follows industry standard JSDoc format and is compatible with all modern documentation generation tools.

---

**Last Updated**: March 4, 2024
**Documentation Coverage**: 5 main service modules
**Total Function Documentation**: 20+ functions and constants
**Documentation Standard**: JSDoc 3.x with ES6+ support
