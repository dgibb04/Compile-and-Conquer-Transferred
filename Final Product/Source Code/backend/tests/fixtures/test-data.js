/**
 * Test Data Fixtures - Comprehensive test data for all domain objects
 */

export const userFixtures = {
  standardUser: {
    id: 1,
    full_name: "John Doe",
    email: "john.doe@example.com",
    password_hash: "$2b$12$hashed_password123",
    role: "student",
    mfa_enabled: false,
    created_at: "2024-01-15T10:00:00Z",
  },
  instructorUser: {
    id: 2,
    full_name: "Prof. Jane Smith",
    email: "jane.smith@example.com",
    password_hash: "$2b$12$hashed_password456",
    role: "instructor",
    mfa_enabled: true,
  },
  adminUser: {
    id: 3,
    full_name: "Admin User",
    email: "admin@example.com",
    password_hash: "$2b$12$hashed_password789",
    role: "admin",
    mfa_enabled: true,
  },
};

export const sessionFixtures = {
  activeFileSession: {
    id: 1,
    user_id: 1,
    room_id: "file_123",
    peer_id: "peer-abc-xyz",
    created_at: "2024-03-04T10:00:00Z",
    last_activity: "2024-03-04T10:15:00Z",
  },
  groupSession: {
    id: 2,
    user_id: 2,
    room_id: "group_456",
    peer_id: null,
    created_at: "2024-03-04T09:00:00Z",
    last_activity: "2024-03-04T10:30:00Z",
  },
};

export const groupFixtures = {
  publicGroup: {
    id: 1,
    name: "Public Group",
    visibility: "public",
    owner_id: 2,
    created_at: "2024-01-20T10:00:00Z",
  },
  privateGroup: {
    id: 2,
    name: "Private Project",
    visibility: "private",
    owner_id: 2,
  },
};

export const fileFixtures = {
  lecturePDF: {
    id: 1,
    name: "Lecture_Week_1.pdf",
    owner_id: 2,
    group_id: 3,
    file_type: "application/pdf",
    size: 2457600,
  },
};

export const authFixtures = {
  validRegistration: {
    full_name: "Test User",
    email: "test@example.com",
    password: "SecurePass123!",
    password_confirm: "SecurePass123!",
  },
  validLogin: {
    email: "john.doe@example.com",
    password: "password123",
  },
};

export const mfaFixtures = {
  mfaCodeRecord: {
    id: 1,
    user_id: 4,
    code: "123456",
    code_hash: "$2b$12$hashed_code",
    expires_at: "2024-03-04T10:10:00Z",
    consumed: false,
  },
};

export const peerFixtures = {
  onlinePeer: {
    id: "peer-online-123",
    room_id: "file_123",
    user_id: 1,
    full_name: "John Doe",
    is_active: true,
  },
};

export const emailFixtures = {
  registrationEmail: {
    to: "newuser@example.com",
    from: "noreply@compileandconquer.com",
    subject: "Welcome to Compile & Conquer!",
  },
};

export const errorFixtures = {
  unauthorized: { status: 401, body: { error: "Unauthorized" } },
  forbidden: { status: 403, body: { error: "Insufficient permissions" } },
  badRequest: { status: 400, body: { error: "Invalid request body" } },
};

export const apiResponseFixtures = {
  sessionCreated: { success: true, sessionId: 1 },
  sessionsListed: { sessions: [sessionFixtures.activeFileSession], count: 1 },
};

export function createUserWithSessions(userId = 1, sessionCount = 3) {
  const sessions = [];
  for (let i = 0; i < sessionCount; i++) {
    sessions.push({
      id: i + 1,
      user_id: userId,
      room_id: "room_" + i,
      peer_id: "peer_" + i,
      created_at: new Date(Date.now() - i * 3600000).toISOString(),
    });
  }
  return { user: userFixtures.standardUser, sessions };
}

export function createGroupWithMembers(groupId = 1, memberCount = 3) {
  const members = [];
  for (let i = 0; i < memberCount; i++) {
    members.push({
      id: i + 1,
      group_id: groupId,
      user_id: i + 1,
      full_name: "Member " + (i + 1),
    });
  }
  return { group: groupFixtures.publicGroup, members };
}

export function createRegistrationFlow(userData = {}) {
  return {
    user: Object.assign({}, authFixtures.validRegistration, userData),
    token: "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx",
    code: "123456",
  };
}

export function createLoginFlow(userId = 1) {
  return {
    user: userFixtures.userWithMFA,
    credentials: authFixtures.validLogin,
    mfaToken: "mfa-token-xyz",
    mfaCode: mfaFixtures.mfaCodeRecord,
  };
}

export function createCompleteWorkflow() {
  return {
    user: userFixtures.standardUser,
    group: groupFixtures.publicGroup,
    sessions: [sessionFixtures.activeFileSession],
    peers: [peerFixtures.onlinePeer],
  };
}
