/**
 * Motor determinista de cálculo de RFC (Persona Física y Persona Moral)
 * basado en las reglas oficiales del Servicio de Administración Tributaria (SAT) de México.
 *
 * Incluye:
 * - Normalización de cadenas, diacríticos y tratamiento de la letra Ñ
 * - Filtrado de partículas, preposiciones, artículos y regímenes societarios
 * - Regla de omisión de JOSE / MARIA cuando existe otro nombre de pila
 * - Catálogo oficial de palabras inconvenientes del SAT (sustitución por X)
 * - Cálculo de Homoclave (Tablas 1 y 2, suma ponderada por pares, base 34)
 * - Cálculo de Dígito Verificador (Tabla 3, pesos 13..2, Módulo 11)
 */

export type PersonType = 'fisica' | 'moral';

export interface PersonaFisicaInput {
  personType: 'fisica';
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno?: string;
  fechaNacimiento: string; // YYYY-MM-DD
}

export interface PersonaMoralInput {
  personType: 'moral';
  razonSocial: string;
  fechaConstitucion: string; // YYYY-MM-DD
}

export type RfcInput = PersonaFisicaInput | PersonaMoralInput;

export interface RfcBreakdown {
  baseLetters: string;
  originalBaseLetters: string;
  inconvenientWordFiltered: boolean;
  datePart: string; // YYMMDD
  homoclave: string; // 2 chars
  checkDigit: string; // 1 char
  normalizedFullName: string;
  significantTokens: string[];
}

export interface RfcResult {
  ok: true;
  rfc: string;
  rfcSinHomoclave: string;
  personType: PersonType;
  breakdown: RfcBreakdown;
}

export interface RfcFieldErrors {
  nombre?: string;
  apellidoPaterno?: string;
  apellidoMaterno?: string;
  fechaNacimiento?: string;
  razonSocial?: string;
  fechaConstitucion?: string;
}

export interface RfcValidationFailure {
  ok: false;
  errors: RfcFieldErrors;
}

export type RfcOutput = RfcResult | RfcValidationFailure;

const IGNORED_PARTICLES_FISICA = new Set([
  'DA',
  'DAS',
  'DE',
  'DEL',
  'DER',
  'DI',
  'DIE',
  'DD',
  'EL',
  'LA',
  'LOS',
  'LAS',
  'LE',
  'LES',
  'MAC',
  'MC',
  'VAN',
  'VON',
  'Y',
]);

const IGNORED_PARTICLES_MORAL = new Set([
  'EL',
  'LA',
  'LOS',
  'LAS',
  'DE',
  'DEL',
  'AL',
  'Y',
  'E',
  'O',
  'U',
  'EN',
  'CON',
  'PARA',
  'POR',
  'SUS',
  'THE',
  'AND',
  'OF',
  'COMPANIA',
  'CIA',
  'SOCIEDAD',
  'ANONIMA',
  'CAPITAL',
  'VARIABLE',
  'RESPONSABILIDAD',
  'LIMITADA',
  'CIVIL',
  'ASOCIACION',
  'COOPERATIVA',
  'PROMOTORA',
  'INVERSION',
  'SIMPLIFICADA',
  'SA',
  'CV',
  'SAPI',
  'SC',
  'AC',
  'RL',
  'SRL',
  'SAS',
  'SNC',
  'IAP',
  'SCL',
  'SCS',
]);

const FIRST_NAME_OMISSIONS = new Set(['JOSE', 'MARIA', 'MA', 'J']);

/**
 * Catálogo oficial de palabras inconvenientes del SAT (41 términos).
 * Si las primeras 4 letras del RFC de Persona Física coinciden,
 * se sustituye la 4.ª letra por 'X'.
 */
export const PALABRAS_INCONVENIENTES_SAT = new Set([
  'BUEI',
  'BUEY',
  'CACA',
  'CACO',
  'CAGA',
  'CAGO',
  'CAKA',
  'CAKO',
  'COGE',
  'COJA',
  'COJE',
  'COJI',
  'COJO',
  'CULO',
  'FETO',
  'GUEY',
  'JOTO',
  'KACA',
  'KACO',
  'KAGA',
  'KAGO',
  'KAKA',
  'KAKO',
  'KOGE',
  'KOJO',
  'KULO',
  'MAME',
  'MAMO',
  'MEAR',
  'MEAS',
  'MEON',
  'MION',
  'MOCO',
  'MULA',
  'PEDA',
  'PEDO',
  'PENE',
  'PUTA',
  'PUTO',
  'QULO',
  'RATA',
  'RUIN',
]);

/**
 * Tabla 1 (Anexo I del SAT): Valores numéricos de dos dígitos para el cálculo de homoclave.
 */
const TABLA_1_HOMOCLAVE: Record<string, string> = {
  ' ': '00',
  '0': '00',
  '1': '01',
  '2': '02',
  '3': '03',
  '4': '04',
  '5': '05',
  '6': '06',
  '7': '07',
  '8': '08',
  '9': '09',
  '&': '10',
  A: '11',
  B: '12',
  C: '13',
  D: '14',
  E: '15',
  F: '16',
  G: '17',
  H: '18',
  I: '19',
  J: '21',
  K: '22',
  L: '23',
  M: '24',
  N: '25',
  O: '26',
  P: '27',
  Q: '28',
  R: '29',
  S: '32',
  T: '33',
  U: '34',
  V: '35',
  W: '36',
  X: '37',
  Y: '38',
  Z: '39',
  Ñ: '40',
};

/**
 * Tabla 2 (Anexo II del SAT): Conversión de cociente y residuo base 34 a caracteres de homoclave.
 * (34 caracteres alfanuméricos, omitiendo la letra O).
 */
const TABLA_2_HOMOCLAVE = '123456789ABCDEFGHIJKLMNPQRSTUVWXYZ';

/**
 * Tabla 3 (Anexo III del SAT): Valores para el cálculo del dígito verificador (Módulo 11).
 */
const TABLA_3_DIGITO_VERIFICADOR: Record<string, number> = {
  '0': 0,
  '1': 1,
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  A: 10,
  B: 11,
  C: 12,
  D: 13,
  E: 14,
  F: 15,
  G: 16,
  H: 17,
  I: 18,
  J: 19,
  K: 20,
  L: 21,
  M: 22,
  N: 23,
  '&': 24,
  O: 25,
  P: 26,
  Q: 27,
  R: 28,
  S: 29,
  T: 30,
  U: 31,
  V: 32,
  W: 33,
  X: 34,
  Y: 35,
  Z: 36,
  ' ': 37,
  Ñ: 38,
};

const SPANISH_NUMBERS: Record<string, string> = {
  '0': 'CERO',
  '1': 'UNO',
  '2': 'DOS',
  '3': 'TRES',
  '4': 'CUATRO',
  '5': 'CINCO',
  '6': 'SEIS',
  '7': 'SIETE',
  '8': 'OCHO',
  '9': 'NUEVE',
  '10': 'DIEZ',
};

/**
 * Normaliza texto a mayúsculas eliminando diacríticos (Á->A, Ü->U, etc.)
 * pero preservando la Ñ para que Tabla 1 pueda mapearla a 40 cuando corresponda.
 */
export function normalizePreservingEnie(value: string): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[ÁÀÄÂÃ]/g, 'A')
    .replace(/[ÉÈËÊ]/g, 'E')
    .replace(/[ÍÌÏÎ]/g, 'I')
    .replace(/[ÓÒÖÔÕ]/g, 'O')
    .replace(/[ÚÙÜÛ]/g, 'U')
    .replace(/Ç/g, 'C')
    .replace(/\s+/g, ' ');
}

/**
 * Convierte Ñ a X según la regla del SAT para la conformación de las siglas base del RFC.
 */
export function replaceEnieWithX(value: string): string {
  return value.replace(/Ñ/g, 'X');
}

function cleanTokensFisica(raw: string): string[] {
  const normalized = replaceEnieWithX(normalizePreservingEnie(raw))
    .replace(/[^A-Z\s]/g, ' ')
    .trim();

  if (!normalized) return [];
  const allTokens = normalized.split(/\s+/).filter(Boolean);
  const filtered = allTokens.filter((token) => !IGNORED_PARTICLES_FISICA.has(token));
  return filtered.length > 0 ? filtered : allTokens;
}

function stripCorporateRegimes(text: string): string {
  let cleaned = ` ${text} `;

  // Normalizar abreviaturas con puntos (S.A. de C.V., S. de R.L., S.A.P.I., etc.)
  cleaned = cleaned
    .replace(/\./g, ' ')
    .replace(/,/g, ' ')
    .replace(/\s+/g, ' ');

  const regimePatterns = [
    /\bS\s+A\s+P\s+I\s+DE\s+C\s+V\b/g,
    /\bS\s+A\s+P\s+I\b/g,
    /\bSAPI\s+DE\s+CV\b/g,
    /\bS\s+A\s+S\s+DE\s+C\s+V\b/g,
    /\bS\s+A\s+S\b/g,
    /\bS\s+A\s+DE\s+C\s+V\b/g,
    /\bSA\s+DE\s+CV\b/g,
    /\bS\s+A\b/g,
    /\bS\s+DE\s+R\s+L\s+DE\s+C\s+V\b/g,
    /\bS\s+DE\s+R\s+L\b/g,
    /\bS\s+R\s+L\b/g,
    /\bS\s+C\s+L\b/g,
    /\bS\s+C\s+S\b/g,
    /\bS\s+C\b/g,
    /\bS\s+N\s+C\b/g,
    /\bA\s+C\b/g,
    /\bI\s+A\s+P\b/g,
    /\bC\s+V\b/g,
  ];

  for (const pattern of regimePatterns) {
    cleaned = cleaned.replace(pattern, ' ');
  }

  return cleaned.replace(/\s+/g, ' ').trim();
}

function cleanTokensMoral(raw: string): string[] {
  const upper = replaceEnieWithX(normalizePreservingEnie(raw));
  const withoutRegimes = stripCorporateRegimes(upper)
    .replace(/[^A-Z0-9&\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!withoutRegimes) return [];

  const tokens = withoutRegimes
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => (SPANISH_NUMBERS[token] ? SPANISH_NUMBERS[token] : token))
    .filter((token) => !IGNORED_PARTICLES_MORAL.has(token));

  return tokens;
}

function getFirstInternalVowel(word: string): string {
  for (let i = 1; i < word.length; i++) {
    const ch = word[i];
    if (ch === 'A' || ch === 'E' || ch === 'I' || ch === 'O' || ch === 'U') {
      return ch;
    }
  }
  return 'X';
}

/**
 * Valida una fecha calendario ISO (YYYY-MM-DD) verificando días reales del mes,
 * años bisiestos y que no sea fecha futura ni anterior a 1900.
 */
export function validateFiscalDate(dateStr: string, referenceToday?: Date): string | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return 'Ingresa una fecha válida en formato AAAA-MM-DD.';
  }

  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (year < 1900) {
    return 'El año debe ser igual o posterior a 1900.';
  }
  if (month < 1 || month > 12) {
    return 'El mes indicado no es válido.';
  }

  const maxDayInMonth = new Date(year, month, 0).getDate();
  if (day < 1 || day > maxDayInMonth) {
    return 'El día no existe en el calendario para el mes y año seleccionados.';
  }

  const parsed = new Date(year, month - 1, day);
  parsed.setHours(0, 0, 0, 0);

  const today = referenceToday ? new Date(referenceToday) : new Date();
  today.setHours(0, 0, 0, 0);

  if (parsed.getTime() > today.getTime()) {
    return 'La fecha no puede ser posterior al día de hoy.';
  }

  return null;
}

function formatDateYYMMDD(dateStr: string): string {
  const [year, month, day] = dateStr.split('-');
  return `${year.slice(2)}${month}${day}`;
}

/**
 * Calcula la homoclave oficial de 2 caracteres usando Tablas 1 y 2 del SAT.
 */
export function calculateHomoclave(fullName: string): string {
  const normalized = normalizePreservingEnie(fullName)
    .replace(/[^A-Z0-9&Ñ\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  let numericChain = '0';
  for (const ch of normalized) {
    numericChain += TABLA_1_HOMOCLAVE[ch] ?? '00';
  }

  let sum = 0;
  for (let i = 0; i < numericChain.length - 1; i++) {
    const pair = Number(numericChain.slice(i, i + 2));
    const secondDigit = Number(numericChain[i + 1]);
    sum += pair * secondDigit;
  }

  const lastThree = sum % 1000;
  const quotient = Math.floor(lastThree / 34);
  const remainder = lastThree % 34;

  const firstChar = TABLA_2_HOMOCLAVE[quotient] ?? '1';
  const secondChar = TABLA_2_HOMOCLAVE[remainder] ?? '1';

  return `${firstChar}${secondChar}`;
}

/**
 * Calcula el dígito verificador oficial (Módulo 11, Tabla 3 del SAT).
 * Acepta 12 caracteres (Persona Física) o 11 caracteres (Persona Moral, anteponiendo espacio).
 */
export function calculateCheckDigit(rfcBaseWithHomoclave: string): string {
  const padded =
    rfcBaseWithHomoclave.length === 11 ? ` ${rfcBaseWithHomoclave}` : rfcBaseWithHomoclave;

  if (padded.length !== 12) {
    throw new Error(`Longitud inválida para dígito verificador: ${padded.length}`);
  }

  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const ch = padded[i];
    const value = TABLA_3_DIGITO_VERIFICADOR[ch] ?? 0;
    const weight = 13 - i;
    sum += value * weight;
  }

  const remainder = sum % 11;
  if (remainder === 0) return '0';

  const result = 11 - remainder;
  if (result === 10) return 'A';
  return String(result);
}

/**
 * Genera el RFC completo (determinista en cliente) con validación de campos y desglose SAT.
 */
export function generateRfc(input: RfcInput, referenceToday?: Date): RfcOutput {
  if (input.personType === 'fisica') {
    const errors: RfcFieldErrors = {};

    const nombreTrimmed = input.nombre.trim();
    const paternoTrimmed = input.apellidoPaterno.trim();
    const maternoTrimmed = (input.apellidoMaterno ?? '').trim();

    if (!nombreTrimmed) {
      errors.nombre = 'Ingresa el nombre o nombres de pila.';
    } else if (cleanTokensFisica(nombreTrimmed).length === 0) {
      errors.nombre = 'El nombre debe contener letras válidas.';
    }

    if (!paternoTrimmed && !maternoTrimmed) {
      errors.apellidoPaterno = 'Ingresa al menos el apellido paterno o materno.';
    }

    const dateErr = validateFiscalDate(input.fechaNacimiento, referenceToday);
    if (dateErr) {
      errors.fechaNacimiento = dateErr;
    }

    if (Object.keys(errors).length > 0) {
      return { ok: false, errors };
    }

    const nameTokens = cleanTokensFisica(nombreTrimmed);
    const effectiveNameTokens = [...nameTokens];
    while (effectiveNameTokens.length > 1 && FIRST_NAME_OMISSIONS.has(effectiveNameTokens[0])) {
      effectiveNameTokens.shift();
    }
    const firstValidName = effectiveNameTokens[0];

    const paternoTokens = paternoTrimmed ? cleanTokensFisica(paternoTrimmed) : [];
    const maternoTokens = maternoTrimmed ? cleanTokensFisica(maternoTrimmed) : [];

    let letter1 = 'X';
    let letter2 = 'X';
    let letter3 = 'X';
    const letter4 = firstValidName[0] ?? 'X';

    if (paternoTokens.length > 0 && maternoTokens.length > 0) {
      const pWord = paternoTokens.join('');
      const mWord = maternoTokens.join('');
      letter1 = pWord[0] ?? 'X';
      letter2 = getFirstInternalVowel(pWord);
      letter3 = mWord[0] ?? 'X';
    } else if (paternoTokens.length > 0) {
      const pWord = paternoTokens.join('');
      letter1 = pWord[0] ?? 'X';
      letter2 = getFirstInternalVowel(pWord);
      letter3 = 'X';
    } else if (maternoTokens.length > 0) {
      // Fallback cuando falta apellido paterno y solo existe materno
      const mWord = maternoTokens.join('');
      letter1 = mWord[0] ?? 'X';
      letter2 = getFirstInternalVowel(mWord);
      letter3 = 'X';
    }

    const originalBaseLetters = `${letter1}${letter2}${letter3}${letter4}`;
    const isInconvenient = PALABRAS_INCONVENIENTES_SAT.has(originalBaseLetters);
    const baseLetters = isInconvenient
      ? `${originalBaseLetters.slice(0, 3)}X`
      : originalBaseLetters;

    const datePart = formatDateYYMMDD(input.fechaNacimiento);
    const normalizedFullName = normalizePreservingEnie(
      [paternoTrimmed, maternoTrimmed, nombreTrimmed].filter(Boolean).join(' '),
    );

    const homoclave = calculateHomoclave(normalizedFullName);
    const rfc12 = `${baseLetters}${datePart}${homoclave}`;
    const checkDigit = calculateCheckDigit(rfc12);

    return {
      ok: true,
      rfc: `${rfc12}${checkDigit}`,
      rfcSinHomoclave: `${baseLetters}${datePart}`,
      personType: 'fisica',
      breakdown: {
        baseLetters,
        originalBaseLetters,
        inconvenientWordFiltered: isInconvenient,
        datePart,
        homoclave,
        checkDigit,
        normalizedFullName,
        significantTokens: [
          ...(paternoTokens.length ? [paternoTokens.join(' ')] : []),
          ...(maternoTokens.length ? [maternoTokens.join(' ')] : []),
          firstValidName,
        ],
      },
    };
  }

  // Persona Moral
  const errors: RfcFieldErrors = {};
  const razonTrimmed = input.razonSocial.trim();

  if (!razonTrimmed) {
    errors.razonSocial = 'Ingresa la razón social o denominación.';
  }

  const dateErr = validateFiscalDate(input.fechaConstitucion, referenceToday);
  if (dateErr) {
    errors.fechaConstitucion = dateErr;
  }

  const moralTokens = razonTrimmed ? cleanTokensMoral(razonTrimmed) : [];
  if (razonTrimmed && moralTokens.length === 0) {
    errors.razonSocial =
      'Ingresa una denominación con palabras significativas además del régimen societario.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  let baseLetters = '';
  if (moralTokens.length >= 3) {
    baseLetters = `${moralTokens[0][0]}${moralTokens[1][0]}${moralTokens[2][0]}`;
  } else if (moralTokens.length === 2) {
    const second = moralTokens[1];
    baseLetters =
      second.length >= 2
        ? `${moralTokens[0][0]}${second.slice(0, 2)}`
        : `${moralTokens[0][0]}${second[0]}X`;
  } else {
    const only = moralTokens[0];
    baseLetters = only.length >= 3 ? only.slice(0, 3) : only.padEnd(3, 'X');
  }

  const datePart = formatDateYYMMDD(input.fechaConstitucion);
  const normalizedFullName = normalizePreservingEnie(razonTrimmed);
  const homoclave = calculateHomoclave(normalizedFullName);
  const rfc11 = `${baseLetters}${datePart}${homoclave}`;
  const checkDigit = calculateCheckDigit(rfc11);

  return {
    ok: true,
    rfc: `${rfc11}${checkDigit}`,
    rfcSinHomoclave: `${baseLetters}${datePart}`,
    personType: 'moral',
    breakdown: {
      baseLetters,
      originalBaseLetters: baseLetters,
      inconvenientWordFiltered: false,
      datePart,
      homoclave,
      checkDigit,
      normalizedFullName,
      significantTokens: moralTokens.slice(0, 3),
    },
  };
}

/**
 * Valida la estructura sintáctica oficial de un RFC mexicano (12 caracteres Moral, 13 Física).
 */
export function isValidRfcSyntax(rfc: string): boolean {
  const clean = rfc.trim().toUpperCase();
  const fisicaRegex = /^[A-Z&Ñ]{4}\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])[A-Z0-9]{2}[0-9A]$/;
  const moralRegex = /^[A-Z&Ñ]{3}\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])[A-Z0-9]{2}[0-9A]$/;
  return fisicaRegex.test(clean) || moralRegex.test(clean);
}
