import React from 'react';
import { ArrowRight, Calculator, FileText, Users } from 'lucide-react';
import { AppRoute, CfdiDraft, FiscalContact } from '../types/fiscal';

interface OverviewViewProps {
  contacts: FiscalContact[];
  drafts: CfdiDraft[];
  onNavigate: (route: AppRoute) => void;
}

const currencyFormatter = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
});

export const OverviewView: React.FC<OverviewViewProps> = ({
  contacts,
  drafts,
  onNavigate,
}) => {
  const totalFacturado = drafts.reduce((sum, d) => sum + d.total, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Resumen Operativo Fiscal
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Control centralizado de contribuyentes, cálculo de RFC y preparación de CFDI 4.0 en
            Conta Empresarial.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/herramientas/generador-rfc')}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 whitespace-nowrap shrink-0"
        >
          <Calculator className="h-4 w-4" />
          Abrir Generador de RFC
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Clientes y emisores activos</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {contacts.length}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/clientes')}
            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800"
          >
            Administrar directorio <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Borradores CFDI 4.0</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {drafts.length}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/facturacion')}
            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800"
          >
            Ir a facturación <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Monto en borradores MXN</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {currencyFormatter.format(totalFacturado)}
          </p>
          <span className="mt-3 block text-xs text-slate-500">Incluye IVA trasladado 16%</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 text-slate-900">
              <Calculator className="h-5 w-5 text-emerald-700" />
              <h2 className="text-base font-semibold">Generador oficial de RFC</h2>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Calcula el RFC con homoclave y dígito verificador para Persona Física y Persona Moral
              siguiendo las tablas del SAT, e intégralo directo a tus clientes o facturas.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onNavigate('/herramientas/generador-rfc')}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Calcular RFC ahora
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 text-slate-900">
              <Users className="h-5 w-5 text-emerald-700" />
              <h2 className="text-base font-semibold">Flujo rápido de facturación</h2>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Registra tus emisores y receptores con código postal fiscal, régimen SAT y uso de
              CFDI para emitir comprobantes sin recapturar datos.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/clientes')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Users className="h-4 w-4" />
              Ver clientes
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/facturacion')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <FileText className="h-4 w-4" />
              Nuevo CFDI
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
