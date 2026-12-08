/**
 * Input contract for /api/leads. Server-side truth: the form's own checks are a
 * convenience, this is the gate. Anything not listed here is dropped, not stored.
 */
export const PROJECT_TYPES = ['anwesen', 'hof', 'gewerbe', 'carport'];

/** `''` is the form's "Keine Angabe" option and is allowed. */
export const BUDGET_RANGES = ['', 'unter-30', '30-60', '60-120', 'ueber-120', 'offen'];

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const POSTAL_CODE = /^\d{5}$/;

const asString = (value) => (typeof value === 'string' ? value.trim() : '');

/**
 * @returns {{ ok: true, value: object } | { ok: false, errors: Record<string, string> }}
 */
export function validateLead(input) {
  const source = input && typeof input === 'object' ? input : {};
  const value = {
    name: asString(source.name),
    email: asString(source.email),
    phone: asString(source.phone).slice(0, 40),
    postalCode: asString(source.postalCode),
    projectType: asString(source.projectType),
    budgetRange: asString(source.budgetRange),
    notes: asString(source.notes).slice(0, 1200),
  };

  const errors = {};

  if (value.name.length < 2 || value.name.length > 120) {
    errors.name = 'Bitte geben Sie Ihren Namen an.';
  }
  if (!EMAIL.test(value.email) || value.email.length > 254) {
    errors.email = 'Bitte geben Sie eine gültige E-Mail-Adresse an.';
  }
  if (!POSTAL_CODE.test(value.postalCode)) {
    errors.postalCode = 'Bitte geben Sie eine fünfstellige Postleitzahl an.';
  }
  if (!PROJECT_TYPES.includes(value.projectType)) {
    errors.projectType = 'Bitte wählen Sie eine Objektart.';
  }
  if (!BUDGET_RANGES.includes(value.budgetRange)) {
    errors.budgetRange = 'Bitte wählen Sie einen gültigen Investitionsrahmen.';
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value };
}
