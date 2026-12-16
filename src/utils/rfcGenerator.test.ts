import assert from 'node:assert/strict';
import {
  calculateCheckDigit,
  calculateHomoclave,
  generateRfc,
  isValidRfcSyntax,
  validateFiscalDate,
} from './rfcGenerator.ts';

const refToday = new Date(2026, 11, 16); // 2026-12-16

// 1. Verificación contra dígito verificador oficial del SAT (SAT970701NN3 -> 3)
assert.equal(calculateCheckDigit('SAT970701NN'), '3', 'Dígito verificador oficial SAT970701NN3');

// 2. Persona Física estándar con acentos y diacríticos
const res1 = generateRfc(
  {
    personType: 'fisica',
    nombre: 'Carlos Alberto',
    apellidoPaterno: 'Pérez',
    apellidoMaterno: 'Gómez',
    fechaNacimiento: '1990-05-14',
  },
  refToday,
);
assert.equal(res1.ok, true);
if (res1.ok) {
  assert.equal(res1.breakdown.baseLetters, 'PEGC');
  assert.equal(res1.breakdown.datePart, '900514');
  assert.equal(res1.rfc.length, 13);
  assert.equal(isValidRfcSyntax(res1.rfc), true);
}

// 3. Omisión de JOSE y MARIA cuando existe otro nombre de pila
const resMaria = generateRfc(
  {
    personType: 'fisica',
    nombre: 'María de los Ángeles',
    apellidoPaterno: 'López',
    apellidoMaterno: 'Hernández',
    fechaNacimiento: '1988-11-03',
  },
  refToday,
);
assert.equal(resMaria.ok, true);
if (resMaria.ok) {
  assert.equal(resMaria.breakdown.baseLetters, 'LOHA', 'Debe omitir MARIA y DE LOS');
}

// 4. Conserva JOSE o MARIA cuando es nombre único
const resJoseUnico = generateRfc(
  {
    personType: 'fisica',
    nombre: 'José',
    apellidoPaterno: 'Ramírez',
    apellidoMaterno: 'Soto',
    fechaNacimiento: '1995-02-20',
  },
  refToday,
);
assert.equal(resJoseUnico.ok, true);
if (resJoseUnico.ok) {
  assert.equal(resJoseUnico.breakdown.baseLetters, 'RASJ');
}

// 5. Tratamiento de la letra Ñ (Ñ->X en siglas base y Ñ=40 en homoclave)
const resEnie = generateRfc(
  {
    personType: 'fisica',
    nombre: 'Sofía',
    apellidoPaterno: 'Ñáñez',
    apellidoMaterno: 'Ortega',
    fechaNacimiento: '1992-07-08',
  },
  refToday,
);
assert.equal(resEnie.ok, true);
if (resEnie.ok) {
  assert.equal(resEnie.breakdown.baseLetters, 'XAOS', 'La Ñ inicial pasa a X en base RFC');
  assert.notEqual(
    calculateHomoclave('ÑAÑEZ ORTEGA SOFIA'),
    calculateHomoclave('XAXEZ ORTEGA SOFIA'),
    'Tabla 1 usa valor 40 para Ñ en homoclave',
  );
}

// 6. Filtro de palabras inconvenientes (ej. CACA -> CACX, BUEY -> BUEX)
const resInconveniente = generateRfc(
  {
    personType: 'fisica',
    nombre: 'Armando',
    apellidoPaterno: 'Cano',
    apellidoMaterno: 'Castillo',
    fechaNacimiento: '1985-04-12',
  },
  refToday,
);
assert.equal(resInconveniente.ok, true);
if (resInconveniente.ok) {
  assert.equal(resInconveniente.breakdown.originalBaseLetters, 'CACA');
  assert.equal(resInconveniente.breakdown.baseLetters, 'CACX');
  assert.equal(resInconveniente.breakdown.inconvenientWordFiltered, true);
}

// 7. Sin apellido materno (fallback X en posición 3)
const resSinMaterno = generateRfc(
  {
    personType: 'fisica',
    nombre: 'Elena',
    apellidoPaterno: 'Vargas',
    apellidoMaterno: '',
    fechaNacimiento: '1999-09-01',
  },
  refToday,
);
assert.equal(resSinMaterno.ok, true);
if (resSinMaterno.ok) {
  assert.equal(resSinMaterno.breakdown.baseLetters, 'VAXE');
}

// 8. Persona Moral: 3+ palabras con régimen societario S.A. de C.V.
const resMoral3 = generateRfc(
  {
    personType: 'moral',
    razonSocial: 'Distribuidora Industrial del Norte S.A. de C.V.',
    fechaConstitucion: '2018-03-22',
  },
  refToday,
);
assert.equal(resMoral3.ok, true);
if (resMoral3.ok) {
  assert.equal(resMoral3.breakdown.baseLetters, 'DIN');
  assert.equal(resMoral3.breakdown.datePart, '180322');
  assert.equal(resMoral3.rfc.length, 12);
  assert.equal(isValidRfcSyntax(resMoral3.rfc), true);
}

// 9. Persona Moral: 2 palabras (S. de R.L.) y 1 palabra (S.A.P.I.)
const resMoral2 = generateRfc(
  {
    personType: 'moral',
    razonSocial: 'Logística Azteca S. de R.L. de C.V.',
    fechaConstitucion: '2021-10-15',
  },
  refToday,
);
assert.equal(resMoral2.ok, true);
if (resMoral2.ok) {
  assert.equal(resMoral2.breakdown.baseLetters, 'LAZ');
}

const resMoral1 = generateRfc(
  {
    personType: 'moral',
    razonSocial: 'Kinetix S.A.P.I. de C.V.',
    fechaConstitucion: '2024-02-29',
  },
  refToday,
);
assert.equal(resMoral1.ok, true);
if (resMoral1.ok) {
  assert.equal(resMoral1.breakdown.baseLetters, 'KIN');
  assert.equal(resMoral1.breakdown.datePart, '240229');
}

// 10. Validación de fechas inválidas y futuras
assert.ok(validateFiscalDate('2023-02-29', refToday), '2023 no es bisiesto');
assert.ok(validateFiscalDate('2027-01-01', refToday), 'Fecha futura rechazada');
assert.equal(validateFiscalDate('2024-02-29', refToday), null, '2024 sí es bisiesto');

console.log('Todas las pruebas unitarias de rfcGenerator pasaron correctamente (10/10).');
