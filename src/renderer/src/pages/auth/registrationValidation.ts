export interface RegistrationValues {
  ownerName: string
  email: string
  mobile: string
  password: string
  confirmPassword: string
}

export type RegistrationField = keyof RegistrationValues
export type RegistrationErrors = Partial<Record<RegistrationField, string>>

export function validateEmailAddress(email: string): string | undefined {
  const trimmedEmail = email.trim()

  if (!trimmedEmail) {
    return 'Enter an email address.'
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
    return 'Enter a valid email address.'
  }

  if (trimmedEmail.length > 50) {
    return 'Email address must be 50 characters or fewer.'
  }

  return undefined
}

export function validateRegistration(values: RegistrationValues): RegistrationErrors {
  const errors: RegistrationErrors = {}
  const ownerName = values.ownerName.trim()
  const mobile = values.mobile.trim()

  if (!ownerName) {
    errors.ownerName = 'Enter your full name.'
  } else if (ownerName.length > 100) {
    errors.ownerName = 'Name must be 100 characters or fewer.'
  }

  const emailError = validateEmailAddress(values.email)
  if (emailError) {
    errors.email = emailError
  }

  if (!mobile) {
    errors.mobile = 'Enter a mobile number.'
  } else if (!/^\+[1-9]\d{1,14}$/.test(mobile) && !/^[6-9]\d{9}$/.test(mobile) && !/^\d{10}$/.test(mobile)) {
    errors.mobile = 'Enter a 10-digit number or international format (+919876543210).'
  }

  if (!values.password) {
    errors.password = 'Create a password.'
  } else if (values.password.length < 8) {
    errors.password = 'Use at least 8 characters.'
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Confirm your password.'
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  return errors
}

export function getPasswordStrength(password: string): { score: number; label: string } {
  if (!password) {
    return { score: 0, label: 'Not set' }
  }

  const checks = [
    password.length >= 8,
    /[a-z]/i.test(password),
    /[A-Z]/.test(password),
    /\d/.test(password),
    /[^a-zA-Z0-9]/.test(password)
  ]
  const score = checks.filter(Boolean).length
  const label = score <= 2 ? 'Weak' : score === 3 ? 'Fair' : score === 4 ? 'Good' : 'Strong'

  return { score, label }
}
