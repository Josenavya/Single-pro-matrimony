/**
 * Password validation utility for SDA Matrimony
 */

export const PASSWORD_RULES = {
  minLength: 8,
  messages: {
    length: "Password must contain at least 8 characters.",
    uppercase: "Password must contain at least one uppercase letter.",
    lowercase: "Password must contain at least one lowercase letter.",
    number: "Password must contain at least one number.",
    special: "Password must contain at least one special character.",
  }
};

/**
 * Checks if a password meets all strong password requirements.
 */
export const isValidPassword = (password: string): boolean => {
  const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_\-+=[\]{};':"\\|,.<>/?]).{8,}$/;
  return regex.test(password);
};

/**
 * Returns the individual validation status for each password rule.
 */
export const getPasswordValidationDetails = (password: string) => {
  return [
    {
      id: 'length',
      message: PASSWORD_RULES.messages.length,
      isValid: password.length >= 8
    },
    {
      id: 'uppercase',
      message: PASSWORD_RULES.messages.uppercase,
      isValid: /[A-Z]/.test(password)
    },
    {
      id: 'lowercase',
      message: PASSWORD_RULES.messages.lowercase,
      isValid: /[a-z]/.test(password)
    },
    {
      id: 'number',
      message: PASSWORD_RULES.messages.number,
      isValid: /\d/.test(password)
    },
    {
      id: 'special',
      message: PASSWORD_RULES.messages.special,
      isValid: /[!@#$%^&*()_\-+=[\]{};':"\\|,.<>/?]/.test(password)
    }
  ];
};

/**
 * Calculates password strength.
 */
export const getPasswordStrength = (password: string): 'Weak' | 'Medium' | 'Strong' => {
  if (!password) return 'Weak';
  
  const details = getPasswordValidationDetails(password);
  const validCount = details.filter(d => d.isValid).length;

  if (validCount <= 2) return 'Weak';
  if (validCount <= 4) return 'Medium';
  return 'Strong';
};
