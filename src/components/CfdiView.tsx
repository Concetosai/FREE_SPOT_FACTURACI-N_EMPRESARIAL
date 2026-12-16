import React, { useMemo, useState } from 'react';
import { Check, FileCheck2, Plus, Trash2 } from 'lucide-react';
import { CfdiDraft, CfdiLineItem, FiscalContact, USOS_CFDI_SAT } from '../types/fiscal';
import { isValidRfcSyntax } from '../utils/rfcGenerator';

interface CfdiViewProps {
  contacts: FiscalContact[];
  initialReceptor?: { rfc: string; nombre: string } | null;
  drafts: CfdiDraft[];
  onSaveDraft: (draft: CfdiDraft) => void;
  onGoToGenerator: () => void;
}

const currencyFormatter = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
});

export const CfdiView: React.FC<CfdiViewProps> = ({
  contacts,
  initialReceptor,
  drafts,
  onSaveDraft,
  onGoToGenerator,
}) => {
  const [receptorRfc, setReceptorRfc] = useState(initialReceptor?.rfc ?? '');
  const [receptorNombre, setReceptorNombre] = useState(initialReceptor?.nombre ?? '');
  const [usoCfdi, setUsoCfdi] = useState('G03');
  const [metodoPago, setMetodoPago] = useState('PUE');
  const [formaPago, setFormaPago] = useState('03');
  const [items, setItems] = useState<CfdiLineItem[]>([
    {
      id: 'item-1',
      descripcion: 'Servicios profesionales de consultoría fiscal',
      claveProdServ: '84111506',
      cantidad: 1,
      valorUnitario: 4500,
    },
  ]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  React.useEffect(() => {
    if (initialReceptor) {
      setReceptorRfc(initialReceptor.rfc);
      setReceptorNombre(initialReceptor.nombre);
    }
  }, [initialReceptor]);

  const totals = useMemo(() => {
    const subtotal = items.reduce((acc, item) => acc + item.cantidad * item.valorUnitario, 0);
    const iva = subtotal * 0.16;
    const total = subtotal + iva;
    return { subtotal, iva, total };
  }, [items]);

  const handleSelectContact = (contactId: string) => {
    const found = contacts.find((c) => c.id === contactId);
    if (!found) return;
    setReceptorRfc(found.rfc);
    setReceptorNombre(found.nombreORazonSocial);
    setUsoCfdi(found.usoCfdi);
  };

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `item-${Date.now()}`,
        descripcion: '',
        claveProdServ: '84111500',
        cantidad: 1,
        valorUnitario: 0,
      },
    ]);
  };

  const handleUpdateItem = (id: string, patch: Partial<CfdiLineItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const handleRemoveItem = (id: string) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanRfc = receptorRfc.trim().toUpperCase();
    if (!isValidRfcSyntax(cleanRfc)) {
      setErrorMsg('Verifica el RFC del receptor (debe tener 12 o 13 caracteres válidos).');
      return;
    }
    if (!receptorNombre.trim()) {
      setErrorMsg('Ingresa el nombre o razón social del receptor.');
      return;
    }
    if (items.some((it) => !it.descripcion.trim() || it.cantidad <= 0 || it.valorUnitario <= 0)) {
      setErrorMsg('Cada concepto debe tener descripción, cantidad y valor unitario mayor a cero.');
      return;
    }

    setErrorMsg(null);
    const draft: CfdiDraft = {
      id: `cfdi-${Date.now()}`,
      serie: 'A',
      folio: String(1001 + drafts.length),
      receptorRfc: cleanRfc,
      receptorNombre: receptorNombre.trim().toUpperCase(),
      usoCfdi,
      metodoPago,
      formaPago,
      fecha: new Date().toISOString().slice(0, 10),
      items,
      total: totals.total,
    };

    onSaveDraft(draft);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Borrador de Facturación CFDI 4.0
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Prepara comprobantes fiscales utilizando el RFC calculado o seleccionando un receptor
            del directorio.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToGenerator}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          Volver al Generador de RFC
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-6 space-y-6"
        >
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-base font-semibold text-slate-900">Datos del Receptor</h2>
            {contacts.length > 0 && (
              <select
                aria-label="Cargar desde directorio de clientes"
                defaultValue=""
                onChange={(e) => handleSelectContact(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-emerald-700 focus:outline-none"
              >
                <option value="" disabled>
                  Cargar receptor guardado...
                </option>
                {contacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.rfc} — {c.nombreORazonSocial}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cfdi-rfc" className="block text-sm font-medium text-slate-700 mb-1.5">
                RFC Receptor
              </label>
              <input
                id="cfdi-rfc"
                type="text"
                maxLength={13}
                value={receptorRfc}
                onChange={(e) => setReceptorRfc(e.target.value.toUpperCase())}
                placeholder="RFC de 12 o 13 posiciones"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 font-mono text-sm uppercase text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>

            <div>
              <label htmlFor="cfdi-uso" className="block text-sm font-medium text-slate-700 mb-1.5">
                Uso de CFDI
              </label>
              <select
                id="cfdi-uso"
                value={usoCfdi}
                onChange={(e) => setUsoCfdi(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              >
                {USOS_CFDI_SAT.map((u) => (
                  <option key={u.code} value={u.code}>
                    {u.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="cfdi-nombre" className="block text-sm font-medium text-slate-700 mb-1.5">
                Nombre o Razón Social Fiscal
              </label>
              <input
                id="cfdi-nombre"
                type="text"
                value={receptorNombre}
                onChange={(e) => setReceptorNombre(e.target.value)}
                placeholder="Tal como aparece en la Constancia de Situación Fiscal"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>

            <div>
              <label htmlFor="cfdi-metodo" className="block text-sm font-medium text-slate-700 mb-1.5">
                Método de pago
              </label>
              <select
                id="cfdi-metodo"
                value={metodoPago}
                onChange={(e) => setMetodoPago(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
              >
                <option value="PUE">PUE · Pago en una sola exhibición</option>
                <option value="PPD">PPD · Pago en parcialidades o diferido</option>
              </select>
            </div>

            <div>
              <label htmlFor="cfdi-forma" className="block text-sm font-medium text-slate-700 mb-1.5">
                Forma de pago
              </label>
              <select
                id="cfdi-forma"
                value={formaPago}
                onChange={(e) => setFormaPago(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
              >
                <option value="03">03 · Transferencia electrónica de fondos</option>
                <option value="01">01 · Efectivo</option>
                <option value="04">04 · Tarjeta de crédito</option>
                <option value="99">99 · Por definir</option>
              </select>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Conceptos</h3>
              <button
                type="button"
                onClick={handleAddItem}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar concepto
              </button>
            </div>

            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-1 gap-3 border-b border-slate-100 pb-3 sm:grid-cols-12 sm:items-end"
                >
                  <div className="sm:col-span-5">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Descripción
                    </label>
                    <input
                      type="text"
                      value={item.descripcion}
                      onChange={(e) => handleUpdateItem(item.id, { descripcion: e.target.value })}
                      placeholder="Servicio o producto"
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Clave SAT
                    </label>
                    <input
                      type="text"
                      value={item.claveProdServ}
                      onChange={(e) => handleUpdateItem(item.id, { claveProdServ: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Cantidad
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={item.cantidad}
                      onChange={(e) =>
                        handleUpdateItem(item.id, { cantidad: Math.max(1, Number(e.target.value)) })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      P. Unitario
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={item.valorUnitario}
                      onChange={(e) =>
                        handleUpdateItem(item.id, {
                          valorUnitario: Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      disabled={items.length <= 1}
                      aria-label="Eliminar concepto"
                      className="rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-700 disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {errorMsg && (
            <p className="text-sm font-medium text-red-700" role="alert">
              {errorMsg}
            </p>
          )}

          {savedSuccess && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
              <Check className="h-4 w-4 text-emerald-700" />
              <span>Borrador de CFDI guardado correctamente en tu cuenta.</span>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <div className="text-sm text-slate-600">
              Subtotal{' '}
              <span className="font-mono font-medium text-slate-900 tabular-nums">
                {currencyFormatter.format(totals.subtotal)}
              </span>{' '}
              · IVA 16%{' '}
              <span className="font-mono font-medium text-slate-900 tabular-nums">
                {currencyFormatter.format(totals.iva)}
              </span>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 whitespace-nowrap"
            >
              <FileCheck2 className="h-4 w-4" />
              Guardar borrador CFDI
            </button>
          </div>
        </form>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">Resumen fiscal del comprobante</h2>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Subtotal</dt>
                <dd className="font-mono font-medium text-slate-900 tabular-nums">
                  {currencyFormatter.format(totals.subtotal)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">IVA trasladado (16%)</dt>
                <dd className="font-mono font-medium text-slate-900 tabular-nums">
                  {currencyFormatter.format(totals.iva)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-semibold">
                <dt className="text-slate-900">Total MXN</dt>
                <dd className="font-mono text-emerald-800 tabular-nums">
                  {currencyFormatter.format(totals.total)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Borradores recientes</h2>
            {drafts.length === 0 ? (
              <p className="text-xs text-slate-500">
                Aún no hay borradores guardados en esta sesión.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {drafts.slice(0, 5).map((d) => (
                  <li key={d.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-slate-900 truncate">
                        {d.serie}-{d.folio} · {d.receptorRfc}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{d.receptorNombre}</p>
                    </div>
                    <span className="font-mono text-xs font-medium text-slate-900 tabular-nums shrink-0">
                      {currencyFormatter.format(d.total)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
