import { useEffect, useState } from 'react';
import {
  Calculator,
  FileText,
  LayoutDashboard,
  Menu,
  Users,
  X,
} from 'lucide-react';
import { CfdiView } from './components/CfdiView';
import { ClientsView } from './components/ClientsView';
import { OverviewView } from './components/OverviewView';
import { RfcGeneratorView } from './components/RfcGeneratorView';
import {
  AppRoute,
  CfdiDraft,
  FiscalContact,
  PendingRfcTransfer,
} from './types/fiscal';

const STORAGE_CONTACTS_KEY = 'conta_empresarial_contacts_v1';
const STORAGE_DRAFTS_KEY = 'conta_empresarial_cfdi_drafts_v1';

const ROUTE_TITLES: Record<AppRoute, { section: string; page: string }> = {
  '/resumen': { section: 'General', page: 'Resumen' },
  '/facturacion': { section: 'Operación', page: 'Facturación CFDI 4.0' },
  '/clientes': { section: 'Directorio', page: 'Clientes y Emisores' },
  '/herramientas/generador-rfc': {
    section: 'Herramientas Fiscales',
    page: 'Generador de RFC',
  },
};

function resolveInitialRoute(): AppRoute {
  const path = window.location.pathname;
  if (path === '/resumen') return '/resumen';
  if (path === '/facturacion') return '/facturacion';
  if (path === '/clientes') return '/clientes';
  return '/herramientas/generador-rfc';
}

function loadStoredContacts(): FiscalContact[] {
  try {
    const raw = localStorage.getItem(STORAGE_CONTACTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadStoredDrafts(): CfdiDraft[] {
  try {
    const raw = localStorage.getItem(STORAGE_DRAFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(resolveInitialRoute);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [contacts, setContacts] = useState<FiscalContact[]>(loadStoredContacts);
  const [drafts, setDrafts] = useState<CfdiDraft[]>(loadStoredDrafts);
  const [pendingClientTransfer, setPendingClientTransfer] =
    useState<PendingRfcTransfer | null>(null);
  const [pendingCfdiReceptor, setPendingCfdiReceptor] = useState<{
    rfc: string;
    nombre: string;
  } | null>(null);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(resolveInitialRoute());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONTACTS_KEY, JSON.stringify(contacts));
    } catch {
      // Ignorar si el almacenamiento está restringido
    }
  }, [contacts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DRAFTS_KEY, JSON.stringify(drafts));
    } catch {
      // Ignorar si el almacenamiento está restringido
    }
  }, [drafts]);

  const navigate = (nextRoute: AppRoute) => {
    setRoute(nextRoute);
    setMobileMenuOpen(false);
    if (window.location.pathname !== nextRoute) {
      window.history.pushState({}, '', nextRoute);
    }
  };

  const handleAddContact = (data: Omit<FiscalContact, 'id' | 'createdAt'>) => {
    const created: FiscalContact = {
      ...data,
      id: `contact-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setContacts((prev) => [created, ...prev]);
  };

  const handleDeleteContact = (id: string) => {
    setContacts((prev) => prev.filter((c) => c.id !== id));
  };

  const handleSaveDraft = (draft: CfdiDraft) => {
    setDrafts((prev) => [draft, ...prev]);
  };

  const handleSendToClients = (transfer: PendingRfcTransfer) => {
    if (transfer.rfc) {
      setPendingClientTransfer(transfer);
    } else {
      setPendingClientTransfer(null);
    }
    navigate('/clientes');
  };

  const handleSendToCfdi = (transfer: PendingRfcTransfer) => {
    if (transfer.rfc) {
      setPendingCfdiReceptor({
        rfc: transfer.rfc,
        nombre: transfer.nombreORazonSocial,
      });
    }
    navigate('/facturacion');
  };

  const handleUseContactInCfdi = (contact: FiscalContact) => {
    setPendingCfdiReceptor({
      rfc: contact.rfc,
      nombre: contact.nombreORazonSocial,
    });
    navigate('/facturacion');
  };

  const breadcrumb = ROUTE_TITLES[route];

  const navItems: Array<{
    route: AppRoute;
    label: string;
    icon: typeof Calculator;
    group: string;
  }> = [
    { route: '/resumen', label: 'Resumen', icon: LayoutDashboard, group: 'Principal' },
    { route: '/facturacion', label: 'Facturación CFDI', icon: FileText, group: 'Principal' },
    { route: '/clientes', label: 'Clientes y Emisores', icon: Users, group: 'Principal' },
    {
      route: '/herramientas/generador-rfc',
      label: 'Generador de RFC',
      icon: Calculator,
      group: 'Herramientas Fiscales',
    },
  ];

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-6">
        {/* Marca */}
        <div className="flex h-16 items-center border-b border-slate-200 px-5">
          <button
            type="button"
            onClick={() => navigate('/herramientas/generador-rfc')}
            className="text-left font-bold tracking-tight text-slate-900 text-lg whitespace-nowrap"
          >
            Conta Empresarial
          </button>
        </div>

        {/* Navegación */}
        <nav aria-label="Menú principal" className="px-3 space-y-6">
          <div className="space-y-1">
            <p className="px-3 text-xs font-medium text-slate-500">Operación Fiscal</p>
            {navItems
              .filter((item) => item.group === 'Principal')
              .map((item) => {
                const Icon = item.icon;
                const active = route === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => navigate(item.route)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-emerald-50 text-emerald-900 font-semibold'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
          </div>

          <div className="space-y-1">
            <p className="px-3 text-xs font-medium text-slate-500">Herramientas Fiscales</p>
            {navItems
              .filter((item) => item.group === 'Herramientas Fiscales')
              .map((item) => {
                const Icon = item.icon;
                const active = route === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => navigate(item.route)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-emerald-50 text-emerald-900 font-semibold'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
          </div>
        </nav>
      </div>

      {/* Pie del sidebar */}
      <div className="border-t border-slate-200 px-5 py-4 text-xs text-slate-500">
        <p className="font-medium text-slate-700">Normativa SAT México</p>
        <p className="mt-0.5">CFDI 4.0 · Cálculo local seguro</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 border-r border-slate-200 bg-white">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Drawer móvil */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-white border-r border-slate-200 h-full">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Cerrar menú"
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Contenido principal */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top bar contextual */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir navegación"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500 truncate">
              <span className="hidden sm:inline font-medium text-slate-600">
                Conta Empresarial
              </span>
              <span className="hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="hidden md:inline">{breadcrumb.section}</span>
              <span className="hidden md:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">{breadcrumb.page}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() =>
                navigate(route === '/facturacion' ? '/herramientas/generador-rfc' : '/facturacion')
              }
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              {route === '/facturacion' ? 'Generador de RFC' : 'Nueva Factura CFDI'}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-6xl">
            {route === '/herramientas/generador-rfc' && (
              <RfcGeneratorView
                onSendToClients={handleSendToClients}
                onSendToCfdi={handleSendToCfdi}
              />
            )}

            {route === '/clientes' && (
              <ClientsView
                contacts={contacts}
                pendingTransfer={pendingClientTransfer}
                onClearPendingTransfer={() => setPendingClientTransfer(null)}
                onAddContact={handleAddContact}
                onDeleteContact={handleDeleteContact}
                onUseInCfdi={handleUseContactInCfdi}
                onGoToGenerator={() => navigate('/herramientas/generador-rfc')}
              />
            )}

            {route === '/facturacion' && (
              <CfdiView
                contacts={contacts}
                initialReceptor={pendingCfdiReceptor}
                drafts={drafts}
                onSaveDraft={handleSaveDraft}
                onGoToGenerator={() => navigate('/herramientas/generador-rfc')}
              />
            )}

            {route === '/resumen' && (
              <OverviewView contacts={contacts} drafts={drafts} onNavigate={navigate} />
            )}
          </div>
        </main>

        <footer className="border-t border-slate-200 bg-white px-4 py-4 sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <span>Conta Empresarial · Herramientas fiscales y facturación CFDI en México</span>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href="https://www.sat.gob.mx/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-800 hover:underline"
              >
                Portal oficial del SAT
              </a>
              <a
                href="https://agsc.siat.sat.gob.mx/PTSC/ValidaRFC/index.jsf"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-800 hover:underline"
              >
                Validador oficial de RFC
              </a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
