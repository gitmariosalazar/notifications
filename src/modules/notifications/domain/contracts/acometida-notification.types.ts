/**
 * Contratos de dominio y catálogo único de patrones Kafka para el proceso BPMN de Acometidas.
 * Evita strings mágicos dispersos entre adaptadores y casos de uso (Clean Architecture / OCP).
 */
export const ACOMETIDA_NOTIFICATION_ENTITY_TYPE = 'tramites.solicitud' as const;
export const ACOMETIDA_NOTIFICATION_MODULE = 'ACOMETIDAS' as const;

export const ACOMETIDA_NOTIFICATION_PATTERNS = {
  DOCS_SUBMITTED: 'notifications.acometidas.docs_submitted',
  ACOMETIDA_CONFIRMACION: 'notifications.acometidas.acometida_confirmacion',
  DOCS_RECHAZADOS: 'notifications.acometidas.docs_rechazados',
  DOCS_APROBADOS: 'notifications.acometidas.docs_aprobados',
  INSPECCION_ASIGNADA: 'notifications.acometidas.inspeccion_asignada',
  INFORME_SUBIDO: 'notifications.acometidas.informe_subido',
  INFORME_APROBADO: 'notifications.acometidas.informe_aprobado',
  INFORME_RECHAZADO: 'notifications.acometidas.informe_rechazado',
  FACTURA_EMITIDA: 'notifications.acometidas.factura_emitida',
  PAGO_CONFIRMADO: 'notifications.acometidas.pago_confirmado',
  CONTRATO_GENERADO: 'notifications.acometidas.contrato_generado',
  OT_INSTALACION_EMITIDA: 'notifications.acometidas.ot_instalacion_emitida',
  SUMINISTRO_ACTIVO: 'notifications.acometidas.suministro_activo',
} as const;

export interface BaseAcometidaNotificationPayload {
  userId: string;
  solicitudId: string;
  metadata?: Record<string, unknown>;
}

export type NotifyDocsAprobadosPayload = BaseAcometidaNotificationPayload;

export interface NotifyFacturaEmitidaPayload
  extends BaseAcometidaNotificationPayload {
  monto: number | string;
  /** Compatibilidad con el payload emitido por KafkaNotificationAdapter (`numerofactura`) */
  numerofactura?: string;
  numeroFactura?: string;
}

export type NotifyPagoConfirmadoPayload = BaseAcometidaNotificationPayload;

export interface NotifyContratoGeneradoPayload
  extends BaseAcometidaNotificationPayload {
  numeroContrato: string;
}

/**
 * Contrato genérico (LSP / ISP) para casos de uso de notificación de acometidas.
 */
export interface IAcometidaNotificationUseCase<
  TPayload extends BaseAcometidaNotificationPayload,
> {
  execute(payload: TPayload): Promise<string>;
}
