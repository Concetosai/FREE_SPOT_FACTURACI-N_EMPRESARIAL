import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CalendarCheck,
  Check,
  Copy,
  ExternalLink,
  FileCheck,
  FileText,
  Info,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
} from 'lucide-react';
import { PendingRfcTransfer } from '../types/fiscal';
import { generateRfc, PersonType, RfcOutput } from '../utils/rfcGenerator';

interface RfcGeneratorViewProps {
  onSendToClients: (transfer: PendingRfcTransfer) => void;
  onSendToCfdi: (transfer: PendingRfcTransfer) => void;
}

const SAT_URLS = {
  validaRfc: 'https://agsc.siat.sat.gob.mx/PTSC/ValidaRFC/index.jsf',
  validaRfcMasiva:
    'https://www.sat.gob.mx/aplicacion/operacion/79615/valida-en-linea-rfc%C2%B4s-uno-a-uno-o-de-manera-masiva-hasta-5-mil-registros',
  portalSat: 'https://www.sat.gob.mx/',
  constancia: 'https://www.sat.gob.mx/portal/public/tramites/constancia-de-situacion-fiscal',
  satId: 'https://satid.sat.gob.mx/',
  efirma: 'https://www.sat.gob.mx/portal/public/tramites/firma-electronica-avanzada-efirma',
  citas: 'https://citas.sat.gob.mx/',
};

function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const RfcGeneratorView: React.FC<RfcGeneratorViewProps> = ({
  onSendToClients,
  onSendToCfdi,
}) => {
  const [personType, setPersonType] = useState<PersonType>('fisica');

  // Campos Persona Física
  const [nombre, setNombre] = useState('');
  const [apellidoPaterno, setApellidoPaterno] = useState('');
  const [apellidoMaterno, setApellidoMaterno] = useState('');
  const [fechaNacimiento, setFechaNacimiento] = useState('');

  // Campos Persona Moral
  const [razonSocial, setRazonSocial] = useState('');
  const [fechaConstitucion, setFechaConstitucion] = useState('');

  // Estado de interacción y retroalimentación
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [isExampleData, setIsExampleData] = useState(false);
  const [copied, setCopied] = useState(false);

  const todayIso = useMemo(() => getTodayIsoDate(), []);

  const hasAnyInput =
    personType === 'fisica'
      ? Boolean(
          nombre.trim() ||
            apellidoPaterno.trim() ||
            apellidoMaterno.trim() ||
            fechaNacimiento.trim(),
        )
      : Boolean(razonSocial.trim() || fechaConstitucion.trim());

  const calculation: RfcOutput | null = useMemo(() => {
    if (!hasAnyInput) return null;
    if (personType === 'fisica') {
      return generateRfc({
        personType: 'fisica',
        nombre,
        apellidoPaterno,
        apellidoMaterno,
        fechaNacimiento,
      });
    }
    return generateRfc({
      personType: 'moral',
      razonSocial,
      fechaConstitucion,
    });
  }, [
    hasAnyInput,
    personType,
    nombre,
    apellidoPaterno,
    apellidoMaterno,
    fechaNacimiento,
    razonSocial,
    fechaConstitucion,
  ]);

  const markTouched = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handlePersonTypeChange = (nextType: PersonType) => {
    setPersonType(nextType);
    setCopied(false);
    setIsExampleData(false);
    setTouched({});
  };

  const handleClear = () => {
    setNombre('');
    setApellidoPaterno('');
    setApellidoMaterno('');
    setFechaNacimiento('');
    setRazonSocial('');
    setFechaConstitucion('');
    setTouched({});
    setIsExampleData(false);
    setCopied(false);
  };

  const handleFillExample = () => {
    setCopied(false);
    setIsExampleData(true);
    if (personType === 'fisica') {
      setNombre('María Fernanda');
      setApellidoPaterno('López');
      setApellidoMaterno('García');
      setFechaNacimiento('1992-08-19');
      setTouched({
        nombre: true,
        apellidoPaterno: true,
        apellidoMaterno: true,
        fechaNacimiento: true,
      });
    } else {
      setRazonSocial('Comercializadora Industrial del Bajío S.A. de C.V.');
      setFechaConstitucion('2019-04-10');
      setTouched({
        razonSocial: true,
        fechaConstitucion: true,
      });
    }
  };

  const handleCopyRfc = async () => {
    if (!calculation || !calculation.ok) return;
    try {
      await navigator.clipboard.writeText(calculation.rfc);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback para navegadores sin permisos de portapapeles
      const textarea = document.createElement('textarea');
      textarea.value = calculation.rfc;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const getComputedFullNameForTransfer = (): string => {
    if (personType === 'fisica') {
      return [nombre.trim(), apellidoPaterno.trim(), apellidoMaterno.trim()]
        .filter(Boolean)
        .join(' ')
        .toUpperCase();
    }
    return razonSocial.trim().toUpperCase();
  };

  const fieldErrors = calculation && !calculation.ok ? calculation.errors : {};

  return (
    <div className="space-y-8">
      {/* Encabezado principal */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-emerald-700">
            Herramienta fiscal gratuita · Algoritmo SAT vigente
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Generador de RFC con Homoclave
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600 leading-relaxed">
            Calcula de forma determinista el Registro Federal de Contribuyentes para Persona Física
            (13 posiciones) o Persona Moral (12 posiciones) y continúa con tu gestión fiscal.
          </p>
        </div>
      </div>

      {/* Área principal: Formulario (izquierda) + Resultado RFC (derecha) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Columna de captura */}
        <section
          aria-label="Datos para el cálculo del RFC"
          className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-6"
        >
          {/* Selector Persona Física / Persona Moral */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5">
            <div>
              <span className="block text-sm font-semibold text-slate-900">Tipo de persona</span>
              <span className="text-xs text-slate-500">
                Selecciona el régimen jurídico del contribuyente
              </span>
            </div>
            <div
              role="group"
              aria-label="Selector de tipo de persona"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
            >
              <button
                type="button"
                onClick={() => handlePersonTypeChange('fisica')}
                className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  personType === 'fisica'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <User className="h-3.5 w-3.5" />
                Persona Física
              </button>
              <button
                type="button"
                onClick={() => handlePersonTypeChange('moral')}
                className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  personType === 'moral'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Building2 className="h-3.5 w-3.5" />
                Persona Moral
              </button>
            </div>
          </div>

          {isExampleData && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              <Info className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                <strong>Ejemplo de prueba cargado.</strong> Estos datos son ficticios para
                demostración; sustitúyelos con tus datos reales o limpia el formulario.
              </span>
            </div>
          )}

          {/* Formulario Persona Física */}
          {personType === 'fisica' ? (
            <div className="space-y-4">
              <div>
                <label htmlFor="pf-nombre" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Nombre(s) <span className="text-red-600">*</span>
                </label>
                <input
                  id="pf-nombre"
                  type="text"
                  autoComplete="given-name"
                  value={nombre}
                  onChange={(e) => {
                    setNombre(e.target.value);
                    setIsExampleData(false);
                    markTouched('nombre');
                  }}
                  onBlur={() => markTouched('nombre')}
                  placeholder="Ej. María Fernanda o Carlos"
                  aria-invalid={Boolean(touched.nombre && fieldErrors.nombre)}
                  className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                    touched.nombre && fieldErrors.nombre
                      ? 'border-red-400 focus:border-red-600 focus:ring-red-600/15'
                      : 'border-slate-300 focus:border-emerald-700 focus:ring-emerald-700/15'
                  }`}
                />
                {touched.nombre && fieldErrors.nombre ? (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {fieldErrors.nombre}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">
                    Si el primer nombre es José o María y existe un segundo nombre, se aplicará la
                    regla oficial del SAT para tomar el segundo.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="pf-paterno"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Apellido paterno
                  </label>
                  <input
                    id="pf-paterno"
                    type="text"
                    autoComplete="family-name"
                    value={apellidoPaterno}
                    onChange={(e) => {
                      setApellidoPaterno(e.target.value);
                      setIsExampleData(false);
                      markTouched('apellidoPaterno');
                    }}
                    onBlur={() => markTouched('apellidoPaterno')}
                    placeholder="Ej. López"
                    aria-invalid={Boolean(touched.apellidoPaterno && fieldErrors.apellidoPaterno)}
                    className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                      touched.apellidoPaterno && fieldErrors.apellidoPaterno
                        ? 'border-red-400 focus:border-red-600 focus:ring-red-600/15'
                        : 'border-slate-300 focus:border-emerald-700 focus:ring-emerald-700/15'
                    }`}
                  />
                  {touched.apellidoPaterno && fieldErrors.apellidoPaterno && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {fieldErrors.apellidoPaterno}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="pf-materno"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Apellido materno <span className="font-normal text-slate-500">(opcional)</span>
                  </label>
                  <input
                    id="pf-materno"
                    type="text"
                    value={apellidoMaterno}
                    onChange={(e) => {
                      setApellidoMaterno(e.target.value);
                      setIsExampleData(false);
                      markTouched('apellidoMaterno');
                    }}
                    placeholder="Ej. García"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Si no cuentas con apellido materno, el SAT asigna una X en la tercera letra.
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor="pf-fecha"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Fecha de nacimiento <span className="text-red-600">*</span>
                </label>
                <input
                  id="pf-fecha"
                  type="date"
                  min="1900-01-01"
                  max={todayIso}
                  value={fechaNacimiento}
                  onChange={(e) => {
                    setFechaNacimiento(e.target.value);
                    setIsExampleData(false);
                    markTouched('fechaNacimiento');
                  }}
                  onBlur={() => markTouched('fechaNacimiento')}
                  aria-invalid={Boolean(touched.fechaNacimiento && fieldErrors.fechaNacimiento)}
                  className={`w-full sm:max-w-xs rounded-lg border px-3.5 py-2.5 font-mono text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 ${
                    touched.fechaNacimiento && fieldErrors.fechaNacimiento
                      ? 'border-red-400 focus:border-red-600 focus:ring-red-600/15'
                      : 'border-slate-300 focus:border-emerald-700 focus:ring-emerald-700/15'
                  }`}
                />
                {touched.fechaNacimiento && fieldErrors.fechaNacimiento && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {fieldErrors.fechaNacimiento}
                  </p>
                )}
              </div>
            </div>
          ) : (
            /* Formulario Persona Moral */
            <div className="space-y-4">
              <div>
                <label htmlFor="pm-razon" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Razón social o Denominación <span className="text-red-600">*</span>
                </label>
                <input
                  id="pm-razon"
                  type="text"
                  value={razonSocial}
                  onChange={(e) => {
                    setRazonSocial(e.target.value);
                    setIsExampleData(false);
                    markTouched('razonSocial');
                  }}
                  onBlur={() => markTouched('razonSocial')}
                  placeholder="Ej. Comercializadora Industrial del Bajío S.A. de C.V."
                  aria-invalid={Boolean(touched.razonSocial && fieldErrors.razonSocial)}
                  className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                    touched.razonSocial && fieldErrors.razonSocial
                      ? 'border-red-400 focus:border-red-600 focus:ring-red-600/15'
                      : 'border-slate-300 focus:border-emerald-700 focus:ring-emerald-700/15'
                  }`}
                />
                {touched.razonSocial && fieldErrors.razonSocial ? (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {fieldErrors.razonSocial}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">
                    Se omiten automáticamente partículas y regímenes societarios (S.A. de C.V., S. de
                    R.L., S.C., S.A.P.I., A.C., entre otros) para tomar las 3 iniciales válidas.
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="pm-fecha"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Fecha de constitución <span className="text-red-600">*</span>
                </label>
                <input
                  id="pm-fecha"
                  type="date"
                  min="1900-01-01"
                  max={todayIso}
                  value={fechaConstitucion}
                  onChange={(e) => {
                    setFechaConstitucion(e.target.value);
                    setIsExampleData(false);
                    markTouched('fechaConstitucion');
                  }}
                  onBlur={() => markTouched('fechaConstitucion')}
                  aria-invalid={Boolean(
                    touched.fechaConstitucion && fieldErrors.fechaConstitucion,
                  )}
                  className={`w-full sm:max-w-xs rounded-lg border px-3.5 py-2.5 font-mono text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 ${
                    touched.fechaConstitucion && fieldErrors.fechaConstitucion
                      ? 'border-red-400 focus:border-red-600 focus:ring-red-600/15'
                      : 'border-slate-300 focus:border-emerald-700 focus:ring-emerald-700/15'
                  }`}
                />
                {touched.fechaConstitucion && fieldErrors.fechaConstitucion && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {fieldErrors.fechaConstitucion}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Acciones del formulario */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={handleClear}
              disabled={!hasAnyInput}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" />
              Limpiar formulario
            </button>

            <button
              type="button"
              onClick={handleFillExample}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-4 w-4 text-emerald-700" />
              Generar RFC de ejemplo (prueba)
            </button>
          </div>
        </section>

        {/* Columna de resultado y acciones SAT */}
        <section
          aria-label="Resultado del RFC calculado"
          className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">RFC calculado</h2>
              <p className="text-xs text-slate-500">
                {personType === 'fisica'
                  ? 'Persona Física · 13 caracteres'
                  : 'Persona Moral · 12 caracteres'}
              </p>
            </div>
            {calculation?.ok && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <Check className="h-3.5 w-3.5" />
                Estructura válida
              </span>
            )}
          </div>

          {calculation?.ok ? (
            <div className="space-y-5">
              <div className="rounded-lg bg-slate-900 px-5 py-5 text-center">
                <p className="text-xs font-medium text-slate-400">
                  {isExampleData
                    ? 'Resultado con ejemplo de prueba'
                    : 'Clave estimada conforme al algoritmo SAT'}
                </p>
                <div
                  data-testid="rfc-output"
                  className="mt-2 font-mono text-3xl font-bold tracking-widest text-white tabular-nums sm:text-4xl select-all"
                >
                  {calculation.rfc}
                </div>
              </div>

              {/* Desglose algorítmico limpio sin tarjetas anidadas */}
              <div className="grid grid-cols-4 divide-x divide-slate-200 border-y border-slate-200 py-3 text-center">
                <div className="px-2">
                  <span className="block text-[11px] text-slate-500">Base</span>
                  <span className="mt-0.5 block font-mono text-sm font-semibold text-slate-900">
                    {calculation.breakdown.baseLetters}
                  </span>
                </div>
                <div className="px-2">
                  <span className="block text-[11px] text-slate-500">Fecha</span>
                  <span className="mt-0.5 block font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {calculation.breakdown.datePart}
                  </span>
                </div>
                <div className="px-2">
                  <span className="block text-[11px] text-slate-500">Homoclave</span>
                  <span className="mt-0.5 block font-mono text-sm font-semibold text-slate-900">
                    {calculation.breakdown.homoclave}
                  </span>
                </div>
                <div className="px-2">
                  <span className="block text-[11px] text-slate-500">Dígito Ver.</span>
                  <span className="mt-0.5 block font-mono text-sm font-semibold text-slate-900">
                    {calculation.breakdown.checkDigit}
                  </span>
                </div>
              </div>

              {calculation.breakdown.inconvenientWordFiltered && (
                <div className="flex items-start gap-2 rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                  <Info className="h-4 w-4 text-slate-600 shrink-0 mt-0.5" />
                  <span>
                    Se aplicó el filtro de palabras inconvenientes del SAT:{' '}
                    <strong className="font-mono">
                      {calculation.breakdown.originalBaseLetters}
                    </strong>{' '}
                    se ajustó a{' '}
                    <strong className="font-mono">{calculation.breakdown.baseLetters}</strong>.
                  </span>
                </div>
              )}

              {/* Botones principales de resultado */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleCopyRfc}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" />
                      ¡Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copiar RFC
                    </>
                  )}
                </button>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <a
                    href={SAT_URLS.validaRfc}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
                  >
                    <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
                    Verificar en el SAT
                    <ExternalLink className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  </a>

                  <a
                    href={SAT_URLS.portalSat}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                  >
                    Portal de Trámites del SAT
                    <ExternalLink className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  </a>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onSendToClients({
                      rfc: calculation.rfc,
                      nombreORazonSocial: getComputedFullNameForTransfer(),
                      personType,
                      target: 'cliente',
                    })
                  }
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-700/30 bg-emerald-50/70 px-4 py-2 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100/70 whitespace-nowrap"
                >
                  <UserPlus className="h-4 w-4 text-emerald-700 shrink-0" />
                  Llevar RFC a Clientes y Emisores
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-5 py-8 text-center">
              <p className="text-sm font-medium text-slate-800">
                {hasAnyInput
                  ? 'Completa los campos requeridos para ver el RFC'
                  : 'Ingresa los datos del contribuyente'}
              </p>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                El cálculo se ejecuta en tiempo real en tu navegador sin enviar datos personales a
                servidores externos.
              </p>
            </div>
          )}

          {/* Aviso legal / referencial obligatorio */}
          <div className="border-t border-slate-100 pt-4 text-xs text-slate-500 leading-relaxed">
            <strong className="font-semibold text-slate-700">Aviso importante:</strong> Este
            cálculo es referencial y algorítmico. Únicamente el{' '}
            <strong className="font-medium text-slate-700">SAT</strong> asigna y confirma
            oficialmente la clave del RFC, resuelve homonimias y valida su vigencia registral.
          </div>
        </section>
      </div>

      {/* Sección de ayuda y pasos posteriores */}
      <section aria-label="Pasos posteriores al cálculo del RFC" className="space-y-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Lo que sigue después de tener tu RFC
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Accede directamente a los portales oficiales del SAT para validar tu situación fiscal o
            continúa operando dentro de Conta Empresarial.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Paso 1 */}
          <article className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 text-slate-900">
                <ShieldCheck className="h-5 w-5 text-emerald-700 shrink-0" />
                <h3 className="text-base font-semibold">01. Valida tu RFC en el SAT</h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Confirma que la clave calculada exista en el padrón oficial del SAT y sea susceptible
                de recibir comprobantes CFDI 4.0.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={SAT_URLS.validaRfc}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
              >
                Validar RFC en el SAT
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href={SAT_URLS.validaRfcMasiva}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:underline"
              >
                Validación masiva (hasta 5,000 RFCs)
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            </div>
          </article>

          {/* Paso 2 */}
          <article className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 text-slate-900">
                <FileCheck className="h-5 w-5 text-emerald-700 shrink-0" />
                <h3 className="text-base font-semibold">
                  02. Consulta o descarga tu Constancia de Situación Fiscal
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Obtén tu documento oficial con código postal fiscal, régimen tributario y
                obligaciones vigentes para facturar sin rechazos.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={SAT_URLS.constancia}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
              >
                Descargar Constancia
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href={SAT_URLS.satId}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:underline whitespace-nowrap"
              >
                Tramitar con SAT ID
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            </div>
          </article>

          {/* Paso 3 */}
          <article className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 text-slate-900">
                <CalendarCheck className="h-5 w-5 text-emerald-700 shrink-0" />
                <h3 className="text-base font-semibold">
                  03. Tramita o gestiona tu e.firma y citas
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Consulta los requisitos para obtener o renovar tu Firma Electrónica Avanzada
                (e.firma) y agenda tu cita presencial en módulos del SAT.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={SAT_URLS.citas}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
              >
                Agendar cita en el SAT
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href={SAT_URLS.efirma}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:underline whitespace-nowrap"
              >
                Trámite de e.firma
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            </div>
          </article>

          {/* Paso 4 */}
          <article className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 text-slate-900">
                <FileText className="h-5 w-5 text-emerald-700 shrink-0" />
                <h3 className="text-base font-semibold">
                  04. Facturación y gestión en tu cuenta
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Lleva el RFC calculado directamente a tu directorio de clientes/emisores o inicia un
                borrador de factura CFDI 4.0 en Conta Empresarial.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  onSendToClients({
                    rfc: calculation?.ok ? calculation.rfc : '',
                    nombreORazonSocial: calculation?.ok ? getComputedFullNameForTransfer() : '',
                    personType,
                    target: 'cliente',
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
              >
                {calculation?.ok ? 'Registrar RFC en Clientes' : 'Ir a Clientes y Emisores'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onSendToCfdi({
                    rfc: calculation?.ok ? calculation.rfc : '',
                    nombreORazonSocial: calculation?.ok ? getComputedFullNameForTransfer() : '',
                    personType,
                    target: 'cfdi',
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                Continuar a Facturación CFDI
              </button>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
};
