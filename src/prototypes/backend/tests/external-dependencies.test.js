/**
 * External Dependencies Tests
 * Demonstrates proper mocking of all external dependencies
 */

import { describe, test, expect, beforeEach, afterEach } from '@jest/globals';
import {
  setupAllMocks,
  setupBcryptMocks,
  setupJWTMocks,
  setupPoolQueryMock,
  resetAllExternalMocks,
} from "./mocks/external-dependencies.js";

import {
  userFixtures,
  authFixtures,
  createRegistrationFlow,
  createLoginFlow,
} from "./fixtures/test-data.js";

describe("External Dependencies Mocking", () => {
  let mocks;

  beforeEach(() => {
    mocks = setupAllMocks();
  });

  afterEach(() => {
    resetAllExternalMocks(mocks);
  });

  describe("Bcrypt Mocking", () => {
    test("should hash password", async () => {
      const password = "SecurePass123!";
      const hash = await mocks.bcrypt.hash(password, 12);
      expect(hash).toContain("hashed_");
    });

    test("should compare password", async () => {
      const password = "SecurePass123!";
      const hash = await mocks.bcrypt.hash(password, 12);
      const matches = await mocks.bcrypt.compare(password, hash);
      expect(matches).toBe(true);
    });

    test("should fail with wrong password", async () => {
      const password = "SecurePass123!";
      const hash = await mocks.bcrypt.hash(password, 12);
      const matches = await mocks.bcrypt.compare("WrongPassword", hash);
      expect(matches).toBe(false);
    });
  });

  describe("JWT Mocking", () => {
    test("should sign and verify token", () => {
      const payload = { userId: 1 };
      const token = mocks.jwt.sign(payload, "secret");
      const decoded = mocks.jwt.verify(token, "secret");
      expect(decoded.userId).toBe(1);
    });

    test("should reject invalid token", () => {
      expect(() => {
        mocks.jwt.verify("invalid-token", "secret");
      }).toThrow();
    });
  });

  describe("Crypto Mocking", () => {
    test("should generate UUID", () => {
      const uuid = mocks.crypto.randomUUID();
      expect(uuid).toBeDefined();
    });

    test("should create hash", () => {
      const hash = mocks.crypto.createHash("sha256");
      hash.update("test");
      const digest = hash.digest("hex");
      expect(digest).toBeDefined();
    });

    test("should encrypt and decrypt", () => {
      const cipher = mocks.crypto.createCipheriv("aes-256-gcm", "key", "iv");
      const encrypted = cipher.update("secret");
      cipher.final();
      expect(encrypted).toBeInstanceOf(Buffer);
    });
  });

  describe("Email Services", () => {
    test("should send email via Nodemailer", async () => {
      const transporter = mocks.nodemailer.createTransport();
      const result = await transporter.sendMail({
        to: "user@example.com",
        subject: "Test",
      });
      expect(result.messageId).toBeDefined();
    });

    test("should send email via Resend", async () => {
      const result = await mocks.resend.emails.send({
        from: "test@example.com",
        to: "user@example.com",
      });
      expect(result).toBeDefined();
      expect(result.data).toBeDefined();
      if (result.data) {
        expect(result.data.id).toBeDefined();
      }
    });
  });

  describe("Database Mocking", () => {
    test("should execute query", async () => {
      setupPoolQueryMock(mocks.pool, [
        { rows: [{ id: 1 }], rowCount: 1 },
      ]);
      const result = await mocks.pool.query("SELECT * FROM users");
      expect(result.rowCount).toBe(1);
    });

    test("should handle error", async () => {
      setupPoolQueryMock(mocks.pool, [
        { error: new Error("Connection timeout") },
      ]);
      await expect(mocks.pool.query("SELECT *")).rejects.toThrow();
    });
  });

  describe("Registration Workflow", () => {
    test("should complete full registration", async () => {
      const flow = createRegistrationFlow();

      const hash = await mocks.bcrypt.hash(flow.user.password, 12);
      expect(hash).toBeDefined();

      setupPoolQueryMock(mocks.pool, [
        { rows: [{ id: 1 }], rowCount: 1 },
      ]);
      const dbResult = await mocks.pool.query("INSERT INTO users");
      expect(dbResult.rowCount).toBe(1);

      const token = mocks.crypto.randomUUID();
      expect(token).toBeDefined();

      const transporter = mocks.nodemailer.createTransport();
      const emailResult = await transporter.sendMail({
        to: flow.user.email,
        subject: "Verify",
      });
      expect(emailResult.messageId).toBeDefined();
    });
  });

  describe("Login with MFA Workflow", () => {
    test("should complete login and MFA", async () => {
      const flow = createLoginFlow();
      const password = "TestPassword123!";
      const passwordHash = await mocks.bcrypt.hash(password, 12);

      setupPoolQueryMock(mocks.pool, [
        { rows: [{ id: 1, password_hash: passwordHash }], rowCount: 1 },
      ]);
      const user = await mocks.pool.query("SELECT * FROM users");
      expect(user.rowCount).toBe(1);

      const passwordMatch = await mocks.bcrypt.compare(
        password,
        user.rows[0].password_hash
      );
      expect(passwordMatch).toBe(true);

      const mfaCode = "123456";
      const codeHash = await mocks.bcrypt.hash(mfaCode, 12);
      expect(codeHash).toBeDefined();

      setupPoolQueryMock(mocks.pool, [
        { rows: [{ id: 1 }], rowCount: 1 },
      ]);
      const insertResult = await mocks.pool.query("INSERT INTO mfa_codes");
      expect(insertResult.rowCount).toBe(1);
    });
  });

  describe("HTTP Client (Axios)", () => {
    test("should make requests", async () => {
      const response = await mocks.axios.get("/api/test");
      expect(response.status).toBe(200);
    });

    test("should handle POST", async () => {
      const response = await mocks.axios.post("/api/data", {});
      expect(response.status).toBe(200);
    });
  });
});
