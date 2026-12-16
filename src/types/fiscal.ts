import { PersonType } from '../utils/rfcGenerator';

export type AppRoute =
  | '/resumen'
  | '/facturacion'
  | '/clientes'
  | '/herramientas/generador-rfc';

export interface FiscalContact {
  id: string;
  rfc: string;
  nombreORazonSocial: string;
  personType: PersonType;
  role: 'cliente' | 'emisor';
  regimenFiscal: string;
  codigoPostal: string;
  usoCfdi: string;
  createdAt: string;
}

export interface CfdiLineItem {
  id: string;
  descripcion: string;
  claveProdServ: string;
  cantidad: number;
  valorUnitario: number;
}

export interface CfdiDraft {
  id: string;
  serie: string;
  folio: string;
  receptorRfc: string;
  receptorNombre: string;
  usoCfdi: string;
  metodoPago: string;
  formaPago: string;
  fecha: string;
  items: CfdiLineItem[];
  total: number;
}

export const REGIMENES_FISCALES_SAT: Array<{ code: string; label: string; type: PersonType | 'both' }> = [
  { code: '601', label: '601 · General de Ley Personas Morales', type: 'moral' },
  { code: '603', label: '603 · Personas Morales con Fines no Lucrativos', type: 'moral' },
  { code: '626', label: '626 · Régimen Simplificado de Confianza (RESICO)', type: 'both' },
  { code: '612', label: '612 · Personas Físicas con Actividades Empresariales y Profesionales', type: 'fisica' },
  { code: '605', label: '605 · Sueldos y Salarios e Ingresos Asimilados', type: 'fisica' },
  { code: '606', label: '606 · Arrendamiento', type: 'fisica' },
  { code: '621', label: '621 · Incorporación Fiscal', type: 'fisica' },
];

export const USOS_CFDI_SAT: Array<{ code: string; label: string }> = [
  { code: 'G03', label: 'G03 · Gastos en general' },
  { code: 'G01', label: 'G01 · Adquisición de mercancías' },
  { code: 'I04', label: 'I04 · Equipo de cómputo y accesorios' },
  { code: 'S01', label: 'S01 · Sin efectos fiscales' },
  { code: 'CP01', label: 'CP01 · Pagos' },
];

export interface PendingRfcTransfer {
  rfc: string;
  nombreORazonSocial: string;
  personType: PersonType;
  target: 'cliente' | 'cfdi';
}
