export type AuthField = "email" | "password";

export interface FieldValidationRules {
  minLength?: number;
  pattern?: RegExp;
}

export interface LoginResponse {
  message?: string;
}

export function validateField(
  field: AuthField,
  value: string,
  rules?: FieldValidationRules,
): string | null {
  if (field === "email") {
    const normalized = value.trim();
    if (!normalized) return "Email обов'язковий";
    const emailRegex = rules?.pattern ?? /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(normalized) ? null : "Некоректний формат email";
  }

  const minLength = rules?.minLength ?? 8;
  if (!value) return "Пароль обов'язковий";
  if (value.length < minLength) {
    return `Мінімум ${minLength} символів`;
  }
  if (rules?.pattern && !rules.pattern.test(value)) {
    return "Пароль не відповідає вимогам";
  }
  return null;
}