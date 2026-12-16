import React, { useMemo, useState } from 'react';
import { Check, FileText, Plus, Search, Trash2, UserPlus } from 'lucide-react';
import {
  FiscalContact,
  PendingRfcTransfer,
  REGIMENES_FISCALES_SAT,
  USOS_CFDI_SAT,
} from '../types/fiscal';
import { isValidRfcSyntax, PersonType } from '../utils/rfcGenerator';

interface ClientsViewProps {
  contacts: FiscalContact[];
  pendingTransfer: PendingRfcTransfer | null;
  onClearPendingTransfer: () => void;
  onAddContact: (contact: Omit<FiscalContact, 'id' | 'createdAt'>) => void;
  onDeleteContact: (id: string) => void;
  onUseInCfdi: (contact: FiscalContact) => void;
  onGoToGenerator: () => void;
}

export const ClientsView: React.FC<ClientsViewProps> = ({
  contacts,
  pendingTransfer,
  onClearPendingTransfer,
  onAddContact,
  onDeleteContact,
  onUseInCfdi,
  onGoToGenerator,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | PersonType>('all');
  const [showForm, setShowForm] = useState<boolean>(Boolean(pendingTransfer));

  const [rfc, setRfc] = useState(pendingTransfer?.rfc ?? '');
  const [nombreORazonSocial, setNombreORazonSocial] = useState(
    pendingTransfer?.nombreORazonSocial ?? '',
  );
  const [personType, setPersonType] = useState<PersonType>(
    pendingTransfer?.personType ?? 'fisica',
  );
  const [role, setRole] = useState<'cliente' | 'emisor'>('cliente');
  const [regimenFiscal, setRegimenFiscal] = useState(
    pendingTransfer?.personType === 'moral' ? '601' : '612',
  );
  const [codigoPostal, setCodigoPostal] = useState('');
  const [usoCfdi, setUsoCfdi] = useState('G03');
  const [formError, setFormError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  React.useEffect(() => {
    if (pendingTransfer) {
      setShowForm(true);
      setRfc(pendingTransfer.rfc);
      setNombreORazonSocial(pendingTransfer.nombreORazonSocial);
      setPersonType(pendingTransfer.personType);
      setRegimenFiscal(pendingTransfer.personType === 'moral' ? '601' : '612');
      setFormError(null);
    }
  }, [pendingTransfer]);

  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return contacts.filter((c) => {
      if (filterType !== 'all' && c.personType !== filterType) return false;
      if (!q) return true;
      return (
        c.rfc.toLowerCase().includes(q) ||
        c.nombreORazonSocial.toLowerCase().includes(q) ||
        c.codigoPostal.includes(q)
      );
    });
  }, [contacts, searchQuery, filterType]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanRfc = rfc.trim().toUpperCase();
    const cleanName = nombreORazonSocial.trim();
    const cleanCp = codigoPostal.trim();

    if (!isValidRfcSyntax(cleanRfc)) {
      setFormError('El RFC no cumple con la estructura oficial de 12 o 13 caracteres.');
      return;
    }
    if (!cleanName) {
      setFormError('Ingresa el nombre completo o razón social.');
      return;
    }
    if (!/^\d{5}$/.test(cleanCp)) {
      setFormError('Ingresa un código postal fiscal válido de 5 dígitos.');
      return;
    }

    onAddContact({
      rfc: cleanRfc,
      nombreORazonSocial: cleanName,
      personType,
      role,
      regimenFiscal,
      codigoPostal: cleanCp,
      usoCfdi,
    });

    setSavedBanner(`Registro fiscal ${cleanRfc} guardado en el directorio.`);
    setRfc('');
    setNombreORazonSocial('');
    setCodigoPostal('');
    setFormError(null);
    setShowForm(false);
    onClearPendingTransfer();
    setTimeout(() => setSavedBanner(null), 4000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Clientes y Emisores Fiscales
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Administra los RFC validados y datos de facturación CFDI 4.0 de tus clientes y razones
            sociales emisoras.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onGoToGenerator}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            Calcular nuevo RFC
          </button>
          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            {showForm ? 'Ocultar formulario' : 'Nuevo registro'}
          </button>
        </div>
      </div>

      {savedBanner && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          <Check className="h-4 w-4 text-emerald-700 shrink-0" />
          <span>{savedBanner}</span>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {pendingTransfer
                  ? 'Completar registro con RFC calculado'
                  : 'Agregar cliente o emisor fiscal'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Los datos se almacenan localmente en tu navegador para agilizar tus comprobantes
                CFDI 4.0.
              </p>
            </div>
            {pendingTransfer && (
              <button
                type="button"
                onClick={() => {
                  onClearPendingTransfer();
                  setShowForm(false);
                }}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Cancelar importación
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Tipo de contribuyente
              </label>
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setPersonType('fisica');
                    setRegimenFiscal('612');
                  }}
                  className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    personType === 'fisica'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Persona Física
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPersonType('moral');
                    setRegimenFiscal('601');
                  }}
                  className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    personType === 'moral'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Persona Moral
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="client-rfc" className="block text-sm font-medium text-slate-700 mb-1.5">
                RFC
              </label>
              <input
                id="client-rfc"
                type="text"
                maxLength={13}
                value={rfc}
                onChange={(e) => setRfc(e.target.value.toUpperCase())}
                placeholder={personType === 'fisica' ? 'PEGC900514XX0' : 'DIN180322XX0'}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm uppercase text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>

            <div>
              <label htmlFor="client-role" className="block text-sm font-medium text-slate-700 mb-1.5">
                Rol en la cuenta
              </label>
              <select
                id="client-role"
                value={role}
                onChange={(e) => setRole(e.target.value as 'cliente' | 'emisor')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              >
                <option value="cliente">Cliente / Receptor</option>
                <option value="emisor">Mi empresa / Emisor</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="client-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                Nombre completo o Razón social (sin régimen societario para CFDI 4.0)
              </label>
              <input
                id="client-name"
                type="text"
                value={nombreORazonSocial}
                onChange={(e) => setNombreORazonSocial(e.target.value)}
                placeholder="Ej. DISTRIBUIDORA INDUSTRIAL DEL NORTE"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>

            <div>
              <label htmlFor="client-cp" className="block text-sm font-medium text-slate-700 mb-1.5">
                Código postal fiscal
              </label>
              <input
                id="client-cp"
                type="text"
                inputMode="numeric"
                maxLength={5}
                value={codigoPostal}
                onChange={(e) => setCodigoPostal(e.target.value.replace(/\D/g, ''))}
                placeholder="06600"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="client-regimen"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Régimen fiscal SAT
              </label>
              <select
                id="client-regimen"
                value={regimenFiscal}
                onChange={(e) => setRegimenFiscal(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              >
                {REGIMENES_FISCALES_SAT.filter(
                  (r) => r.type === 'both' || r.type === personType,
                ).map((reg) => (
                  <option key={reg.code} value={reg.code}>
                    {reg.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="client-uso" className="block text-sm font-medium text-slate-700 mb-1.5">
                Uso de CFDI predeterminado
              </label>
              <select
                id="client-uso"
                value={usoCfdi}
                onChange={(e) => setUsoCfdi(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              >
                {USOS_CFDI_SAT.map((uso) => (
                  <option key={uso.code} value={uso.code}>
                    {uso.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {formError && (
            <p className="text-sm font-medium text-red-700" role="alert">
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                onClearPendingTransfer();
              }}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-800"
            >
              <UserPlus className="h-4 w-4" />
              Guardar registro fiscal
            </button>
          </div>
        </form>
      )}

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por RFC, razón social o código postal..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
            />
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['all', 'fisica', 'moral'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setFilterType(type)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  filterType === type
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {type === 'all' ? 'Todos' : type === 'fisica' ? 'Persona Física' : 'Persona Moral'}
              </button>
            ))}
          </div>
        </div>

        {filteredContacts.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-900">
              No hay contribuyentes registrados que coincidan con tu búsqueda
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Calcula un RFC en la herramienta fiscal o agrega un cliente manualmente para comenzar
              a facturar.
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onGoToGenerator}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
              >
                Ir al Generador de RFC
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                  <th className="px-4 py-3">RFC</th>
                  <th className="px-4 py-3">Contribuyente</th>
                  <th className="px-4 py-3">Tipo y Régimen</th>
                  <th className="px-4 py-3 text-right">C.P.</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredContacts.map((contact) => (
                  <tr key={contact.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3 font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {contact.rfc}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{contact.nombreORazonSocial}</div>
                      <div className="text-xs text-slate-500">
                        {contact.role === 'emisor' ? 'Emisor' : 'Cliente'} · Uso {contact.usoCfdi}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {contact.personType === 'fisica' ? 'Persona Física' : 'Persona Moral'} ·
                      Régimen {contact.regimenFiscal}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {contact.codigoPostal}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onUseInCfdi(contact)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-600 hover:text-emerald-800"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Facturar
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteContact(contact.id)}
                          aria-label={`Eliminar registro ${contact.rfc}`}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
