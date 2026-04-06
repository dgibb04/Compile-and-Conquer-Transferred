/**
 * Tests for auth.validators.js
 * Tests input validation for registration and login
 */

import { validateRegisterInput, validateLoginInput } from '../src/modules/auth/auth.validators.js';

describe('Auth Validators', () => {
  // ============================================================
  // REGISTER INPUT VALIDATION TESTS
  // ============================================================

  describe('validateRegisterInput', () => {
    describe('Happy Path', () => {
      test('should return null for valid input', () => {
        const result = validateRegisterInput({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'SomePassword123!',
        });
        expect(result).toBeNull();
      });

      test('should accept name with exactly 2 characters (minimum)', () => {
        const result = validateRegisterInput({
          name: 'Jo',
          email: 'john@example.com',
          password: 'password',
        });
        expect(result).toBeNull();
      });

      test('should accept very long names', () => {
        const longName = 'A'.repeat(100);
        const result = validateRegisterInput({
          name: longName,
          email: 'john@example.com',
          password: 'password',
        });
        expect(result).toBeNull();
      });
    });

    describe('Name Validation Edge Cases', () => {
      test('should reject name with less than 2 characters', () => {
        const result = validateRegisterInput({
          name: 'J',
          email: 'john@example.com',
          password: 'password',
        });
        expect(result).toBeTruthy();
        expect(result).toMatch(/at least 2 characters/i);
      });

      test('should reject empty name', () => {
        const result = validateRegisterInput({
          name: '',
          email: 'john@example.com',
          password: 'password',
        });
        expect(result).toBeTruthy();
      });

      test('should reject name with only whitespace', () => {
        const result = validateRegisterInput({
          name: '   ',
          email: 'john@example.com',
          password: 'password',
        });
        expect(result).toBeTruthy();
      });

      test('should reject null name', () => {
        const result = validateRegisterInput({
          name: null,
          email: 'john@example.com',
          password: 'password',
        });
        expect(result).toBeTruthy();
      });

      test('should reject undefined name', () => {
        const result = validateRegisterInput({
          name: undefined,
          email: 'john@example.com',
          password: 'password',
        });
        expect(result).toBeTruthy();
      });

      test('should accept name with unicode characters', () => {
        const result = validateRegisterInput({
          name: 'José García',
          email: 'jose@example.com',
          password: 'password',
        });
        expect(result).toBeNull();
      });

      test('should accept name with numbers', () => {
        const result = validateRegisterInput({
          name: 'John Doe 123',
          email: 'john@example.com',
          password: 'password',
        });
        expect(result).toBeNull();
      });

      test('should accept name with special characters', () => {
        const result = validateRegisterInput({
          name: "O'Brien-Smith",
          email: 'john@example.com',
          password: 'password',
        });
        expect(result).toBeNull();
      });

      test('should trim leading/trailing whitespace from name check', () => {
        // Current implementation uses trim().length, so this should pass
        const result = validateRegisterInput({
          name: '  Jo  ',
          email: 'john@example.com',
          password: 'password',
        });
        expect(result).toBeNull(); // "Jo" after trim is 2 chars
      });
    });

    describe('Email Validation Edge Cases', () => {
      test('should reject email without @', () => {
        const result = validateRegisterInput({
          name: 'John Doe',
          email: 'johnexample.com',
          password: 'password',
        });
        expect(result).toBeTruthy();
        expect(result).toMatch(/valid email/i);
      });

      test('should reject empty email', () => {
        const result = validateRegisterInput({
          name: 'John Doe',
          email: '',
          password: 'password',
        });
        expect(result).toBeTruthy();
      });

      test('should reject null email', () => {
        const result = validateRegisterInput({
          name: 'John Doe',
          email: null,
          password: 'password',
        });
        expect(result).toBeTruthy();
      });

      test('should reject undefined email', () => {
        const result = validateRegisterInput({
          name: 'John Doe',
          email: undefined,
          password: 'password',
        });
        expect(result).toBeTruthy();
      });

      test('should accept email with + (plus addressing)', () => {
        const result = validateRegisterInput({
          name: 'John Doe',
          email: 'john+tag@example.com',
          password: 'password',
        });
        expect(result).toBeNull();
      });

      test('should accept email with subdomain', () => {
        const result = validateRegisterInput({
          name: 'John Doe',
          email: 'john@mail.example.co.uk',
          password: 'password',
        });
        expect(result).toBeNull();
      });

      test('should accept email with numbers', () => {
        const result = validateRegisterInput({
          name: 'John Doe',
          email: 'john123@example456.com',
          password: 'password',
        });
        expect(result).toBeNull();
      });

      test('should accept email with uppercase letters', () => {
        const result = validateRegisterInput({
          name: 'John Doe',
          email: 'John.Doe@Example.COM',
          password: 'password',
        });
        expect(result).toBeNull();
      });

      test('should accept very long email (250+ chars)', () => {
        const longLocal = 'a'.repeat(200);
        const result = validateRegisterInput({
          name: 'John Doe',
          email: `${longLocal}@example.com`,
          password: 'password',
        });
        expect(result).toBeNull();
      });

      test('should reject email with spaces', () => {
        const result = validateRegisterInput({
          name: 'John Doe',
          email: 'john doe@example.com',
          password: 'password',
        });
        expect(result).toBeTruthy();
      });

      test('should reject email with multiple @ symbols', () => {
        const result = validateRegisterInput({
          name: 'John Doe',
          email: 'john@@example.com',
          password: 'password',
        });
        expect(result).toBeTruthy(); // RFC 5322 rejects multiple @
      });

      test('should reject email with @ at start or end', () => {
        const result1 = validateRegisterInput({
          name: 'John Doe',
          email: '@example.com',
          password: 'password',
        });
        const result2 = validateRegisterInput({
          name: 'John Doe',
          email: 'john@',
          password: 'password',
        });
        expect(result1).toBeTruthy(); // RFC 5322 rejects - missing local part
        expect(result2).toBeTruthy(); // RFC 5322 rejects - missing domain with TLD
      });
    });

    describe('Password Validation (Basic)', () => {
      test('should reject missing password', () => {
        const result = validateRegisterInput({
          name: 'John Doe',
          email: 'john@example.com',
          password: '',
        });
        expect(result).toBeTruthy();
        expect(result).toMatch(/password is required/i);
      });

      test('should reject null password', () => {
        const result = validateRegisterInput({
          name: 'John Doe',
          email: 'john@example.com',
          password: null,
        });
        expect(result).toBeTruthy();
      });

      test('should reject undefined password', () => {
        const result = validateRegisterInput({
          name: 'John Doe',
          email: 'john@example.com',
          password: undefined,
        });
        expect(result).toBeTruthy();
      });

      test('should accept any password at this validation level', () => {
        const result = validateRegisterInput({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'x', // Will fail passwordPolicy check, not validateRegisterInput
        });
        expect(result).toBeNull();
      });
    });

    describe('All Fields Missing', () => {
      test('should reject when all fields are empty', () => {
        const result = validateRegisterInput({
          name: '',
          email: '',
          password: '',
        });
        expect(result).toBeTruthy(); // Will catch name first
      });

      test('should reject when all fields are null', () => {
        const result = validateRegisterInput({
          name: null,
          email: null,
          password: null,
        });
        expect(result).toBeTruthy();
      });
    });
  });

  // ============================================================
  // LOGIN INPUT VALIDATION TESTS
  // ============================================================

  describe('validateLoginInput', () => {
    describe('Happy Path', () => {
      test('should return null for valid login input', () => {
        const result = validateLoginInput({
          email: 'john@example.com',
          password: 'SomePassword123!',
        });
        expect(result).toBeNull();
      });
    });

    describe('Email Validation', () => {
      test('should reject email without @', () => {
        const result = validateLoginInput({
          email: 'johnexample.com',
          password: 'password',
        });
        expect(result).toBeTruthy();
        expect(result).toMatch(/valid email/i);
      });

      test('should reject empty email', () => {
        const result = validateLoginInput({
          email: '',
          password: 'password',
        });
        expect(result).toBeTruthy();
      });

      test('should reject null email', () => {
        const result = validateLoginInput({
          email: null,
          password: 'password',
        });
        expect(result).toBeTruthy();
      });

      test('should reject undefined email', () => {
        const result = validateLoginInput({
          email: undefined,
          password: 'password',
        });
        expect(result).toBeTruthy();
      });

      test('should accept email with plus addressing', () => {
        const result = validateLoginInput({
          email: 'john+tag@example.com',
          password: 'password',
        });
        expect(result).toBeNull();
      });
    });

    describe('Password Validation (Basic)', () => {
      test('should reject missing password', () => {
        const result = validateLoginInput({
          email: 'john@example.com',
          password: '',
        });
        expect(result).toBeTruthy();
        expect(result).toMatch(/password is required/i);
      });

      test('should reject null password', () => {
        const result = validateLoginInput({
          email: 'john@example.com',
          password: null,
        });
        expect(result).toBeTruthy();
      });

      test('should reject undefined password', () => {
        const result = validateLoginInput({
          email: 'john@example.com',
          password: undefined,
        });
        expect(result).toBeTruthy();
      });
    });

    describe('Both Fields Missing', () => {
      test('should reject when both fields are empty', () => {
        const result = validateLoginInput({
          email: '',
          password: '',
        });
        expect(result).toBeTruthy();
      });
    });
  });
});
