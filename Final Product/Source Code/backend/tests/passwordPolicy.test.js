/**
 * Tests for passwordPolicy.js
 * Tests password policy validation
 */

import { validatePasswordPolicy } from '../src/utils/passwordPolicy.js';

describe('Password Policy Validation', () => {
  describe('Happy Path', () => {
    test('should accept valid password with all requirements', () => {
      const result = validatePasswordPolicy('SecurePass123!');
      expect(result).toBeNull();
    });

    test('should accept password with exactly 12 characters (minimum)', () => {
      const result = validatePasswordPolicy('Pass1234@abc');
      expect(result).toBeNull();
    });

    test('should accept very long password (100+ chars)', () => {
      const longPass = 'P' + 'a'.repeat(50) + '1' + '@'.repeat(50);
      const result = validatePasswordPolicy(longPass);
      expect(result).toBeNull();
    });

    test('should accept password with multiple uppercase letters', () => {
      const result = validatePasswordPolicy('PaSsWoRd1@abc');
      expect(result).toBeNull();
    });

    test('should accept password with multiple lowercase letters', () => {
      const result = validatePasswordPolicy('Password1@ABC');
      expect(result).toBeNull();
    });

    test('should accept password with multiple numbers', () => {
      const result = validatePasswordPolicy('Password123@');
      expect(result).toBeNull();
    });

    test('should accept password with multiple special characters', () => {
      const result = validatePasswordPolicy('Password1@!#$');
      expect(result).toBeNull();
    });

    test('should accept password with spaces (if other requirements met)', () => {
      const result = validatePasswordPolicy('Pass word 1@ab');
      expect(result).toBeNull();
    });
  });

  describe('Length Validation', () => {
    test('should reject password shorter than 12 characters', () => {
      const result = validatePasswordPolicy('Short1@');
      expect(result).toBeTruthy();
      expect(result).toMatch(/at least 12 characters/i);
    });

    test('should reject password with exactly 11 characters', () => {
      const result = validatePasswordPolicy('Pass1234@ab');
      expect(result).toBeTruthy();
    });

    test('should reject empty password', () => {
      const result = validatePasswordPolicy('');
      expect(result).toBeTruthy();
    });

    test('should reject single character password', () => {
      const result = validatePasswordPolicy('P');
      expect(result).toBeTruthy();
    });
  });

  describe('Uppercase Requirement', () => {
    test('should reject password without uppercase letter', () => {
      const result = validatePasswordPolicy('password1@abc');
      expect(result).toBeTruthy();
      expect(result).toMatch(/uppercase letter/i);
    });

    test('should accept password with single uppercase letter', () => {
      const result = validatePasswordPolicy('Password1@abc');
      expect(result).toBeNull();
    });

    test('should accept password with uppercase letter at any position', () => {
      const result1 = validatePasswordPolicy('Password1@abc'); // Start
      const result2 = validatePasswordPolicy('passWord1@abc'); // Middle
      const result3 = validatePasswordPolicy('password1@abC'); // End

      expect(result1).toBeNull();
      expect(result2).toBeNull();
      expect(result3).toBeNull();
    });
  });

  describe('Lowercase Requirement', () => {
    test('should reject password without lowercase letter', () => {
      const result = validatePasswordPolicy('PASSWORD1@ABC');
      expect(result).toBeTruthy();
      expect(result).toMatch(/lowercase letter/i);
    });

    test('should accept password with single lowercase letter', () => {
      const result = validatePasswordPolicy('Password1@ABC');
      expect(result).toBeNull();
    });

    test('should accept password with lowercase letter at any position', () => {
      const result1 = validatePasswordPolicy('aPassword1@BC'); // Start
      const result2 = validatePasswordPolicy('PassWord1@ABC'); // Middle
      const result3 = validatePasswordPolicy('PASSWORD1@aBc'); // End

      expect(result1).toBeNull();
      expect(result2).toBeNull();
      expect(result3).toBeNull();
    });
  });

  describe('Number Requirement', () => {
    test('should reject password without number', () => {
      const result = validatePasswordPolicy('Password@abc');
      expect(result).toBeTruthy();
      expect(result).toMatch(/number/i);
    });

    test('should accept password with single number', () => {
      const result = validatePasswordPolicy('Password1@abc');
      expect(result).toBeNull();
    });

    test('should accept password with multiple numbers', () => {
      const result = validatePasswordPolicy('Password123@abc');
      expect(result).toBeNull();
    });

    test('should accept password with number at any position', () => {
      const result1 = validatePasswordPolicy('1Password@abc'); // Start
      const result2 = validatePasswordPolicy('Pass1word@abc'); // Middle
      const result3 = validatePasswordPolicy('Password@abc1'); // End

      expect(result1).toBeNull();
      expect(result2).toBeNull();
      expect(result3).toBeNull();
    });
  });

  describe('Special Character Requirement', () => {
    test('should reject password without special character', () => {
      const result = validatePasswordPolicy('Password1abc');
      expect(result).toBeTruthy();
      expect(result).toMatch(/special character/i);
    });

    test('should accept each valid special character individually', () => {
      const specialChars = '!@#$%^&*(),.?":{}|<>';

      specialChars.split('').forEach((char) => {
        const password = `Password1${char}abc`;
        const result = validatePasswordPolicy(password);
        expect(result).toBeNull();
      });
    });

    test('should accept password with special character at different positions', () => {
      const result1 = validatePasswordPolicy('@Password1abc'); // Start
      const result2 = validatePasswordPolicy('Pass@word1abc'); // Middle
      const result3 = validatePasswordPolicy('Password1abc@'); // End

      expect(result1).toBeNull();
      expect(result2).toBeNull();
      expect(result3).toBeNull();
    });

    test('should accept password with multiple special characters', () => {
      const result = validatePasswordPolicy('Pass!@#$word1');
      expect(result).toBeNull();
    });

    test('should reject password with non-allowed special characters', () => {
      const result = validatePasswordPolicy('Password1~`abc');
      expect(result).toBeTruthy();
    });
  });

  describe('Combined Requirement Failures', () => {
    test('should fail if missing uppercase and number', () => {
      const result = validatePasswordPolicy('password@abc');
      expect(result).toBeTruthy();
    });

    test('should fail if missing lowercase and special char', () => {
      const result = validatePasswordPolicy('PASSWORD123');
      expect(result).toBeTruthy();
    });

    test('should fail if only 11 chars but has all other requirements', () => {
      const result = validatePasswordPolicy('Pass1@abcd');
      expect(result).toBeTruthy();
      expect(result).toMatch(/at least 12 characters/i);
    });

    test('should catch first failing requirement (length)', () => {
      const result = validatePasswordPolicy('short');
      expect(result).toBeTruthy();
      expect(result).toMatch(/at least 12 characters/i);
    });
  });

  describe('Edge Cases', () => {
    test('should reject null password', () => {
      expect(() => validatePasswordPolicy(null)).toThrow();
    });

    test('should reject undefined password', () => {
      expect(() => validatePasswordPolicy(undefined)).toThrow();
    });

    test('should accept password with numbers in sequence (like 123)', () => {
      const result = validatePasswordPolicy('Pass123word@');
      expect(result).toBeNull();
    });

    test('should accept password with letters in sequence (like abc)', () => {
      const result = validatePasswordPolicy('Passwordabc1@');
      expect(result).toBeNull();
    });

    test('should not reject password that is entirely special chars if other requirements met', () => {
      const result = validatePasswordPolicy('P@@@@@a111111');
      expect(result).toBeNull();
    });

    test('should accept password with unicode characters (if other requirements met)', () => {
      const result = validatePasswordPolicy('Pässwörd123!@');
      expect(result).toBeNull();
    });

    test('should reject password with only uppercase special chars', () => {
      const result = validatePasswordPolicy('PASS123!@#$%^&*');
      expect(result).toBeTruthy(); // Missing lowercase
    });
  });

  describe('Security Considerations', () => {
    test('should not accept password matching common patterns', () => {
      // Note: Current implementation doesn't check for common passwords
      // This documents the gap
      const commonPassword = 'Password123!';
      const result = validatePasswordPolicy(commonPassword);
      expect(result).toBeNull(); // Currently passes (no strength check)
    });

    test('should accept password where password === "Password123!"', () => {
      const result = validatePasswordPolicy('Password123!');
      expect(result).toBeNull();
    });

    test('should accept password where part contains email pattern', () => {
      const result = validatePasswordPolicy('John@example1Pwd');
      expect(result).toBeNull();
    });
  });

  describe('Performance', () => {
    test('should validate password quickly (< 10ms)', () => {
      const start = performance.now();
      for (let i = 0; i < 1000; i++) {
        validatePasswordPolicy('ValidPassword123!@#');
      }
      const end = performance.now();
      expect(end - start).toBeLessThan(10);
    });
  });

  describe('Consistency', () => {
    test('should always return same result for same input', () => {
      const password = 'ConsistentPass123!';
      const result1 = validatePasswordPolicy(password);
      const result2 = validatePasswordPolicy(password);
      const result3 = validatePasswordPolicy(password);

      expect(result1).toEqual(result2);
      expect(result2).toEqual(result3);
    });
  });
});
