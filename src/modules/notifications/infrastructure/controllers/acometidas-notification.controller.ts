import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  ACOMETIDA_NOTIFICATION_PATTERNS,
  NotifyContratoGeneradoPayload,
  NotifyDocsAprobadosPayload,
  NotifyFacturaEmitidaPayload,
  NotifyPagoConfirmadoPayload,
} from '../../domain/contracts/acometida-notification.types';
import { NotifyDocumentosRechazadosUseCase } from '../../application/usecases/acometidas/NotifyDocumentosRechazadosUseCase';
import { NotifyDocsAprobadosUseCase } from '../../application/usecases/acometidas/NotifyDocsAprobadosUseCase';
import { NotifyInformeRechazadoUseCase } from '../../application/usecases/acometidas/NotifyInformeRechazadoUseCase';
import { NotifySuministroActivoUseCase } from '../../application/usecases/acometidas/NotifySuministroActivoUseCase';
import { NotifyDocsSubmittedUseCase } from '../../application/usecases/acometidas/NotifyDocsSubmittedUseCase';
import { NotifyAcometidaConfirmacionUseCase } from '../../application/usecases/acometidas/NotifyAcometidaConfirmacionUseCase';
import { NotifyInspeccionAsignadaUseCase } from '../../application/usecases/acometidas/NotifyInspeccionAsignadaUseCase';
import { NotifyOtInstalacionEmitidaUseCase } from '../../application/usecases/acometidas/NotifyOtInstalacionEmitidaUseCase';
import { NotifyInformeSubidoUseCase } from '../../application/usecases/acometidas/NotifyInformeSubidoUseCase';
import { NotifyInformeAprobadoUseCase } from '../../application/usecases/acometidas/NotifyInformeAprobadoUseCase';
import { NotifyFacturaEmitidaUseCase } from '../../application/usecases/acometidas/NotifyFacturaEmitidaUseCase';
import { NotifyPagoConfirmadoUseCase } from '../../application/usecases/acometidas/NotifyPagoConfirmadoUseCase';
import { NotifyContratoGeneradoUseCase } from '../../application/usecases/acometidas/NotifyContratoGeneradoUseCase';

/**
 * AcometidasNotificationController — Adaptador de entrada Kafka dedicado al flujo BPMN de Acometidas.
 *
 * Clean Architecture / SRP:
 *  - Separado de NotificationController (operaciones genéricas CRUD) para mantener cohesión alta.
 *  - Solo traduce mensajes Kafka del proceso de acometidas a llamadas de UseCase.
 */
@Controller()
export class AcometidasNotificationController {
  private readonly logger = new Logger(AcometidasNotificationController.name);

  constructor(
    private readonly notifyDocsRechazadosUseCase: NotifyDocumentosRechazadosUseCase,
    private readonly notifyDocsAprobadosUseCase: NotifyDocsAprobadosUseCase,
    private readonly notifyInformeRechazadoUseCase: NotifyInformeRechazadoUseCase,
    private readonly notifySuministroActivoUseCase: NotifySuministroActivoUseCase,
    private readonly notifyDocsSubmittedUseCase: NotifyDocsSubmittedUseCase,
    private readonly notifyAcometidaConfirmacionUseCase: NotifyAcometidaConfirmacionUseCase,
    private readonly notifyInspeccionAsignadaUseCase: NotifyInspeccionAsignadaUseCase,
    private readonly notifyOtInstalacionEmitidaUseCase: NotifyOtInstalacionEmitidaUseCase,
    private readonly notifyInformeSubidoUseCase: NotifyInformeSubidoUseCase,
    private readonly notifyInformeAprobadoUseCase: NotifyInformeAprobadoUseCase,
    private readonly notifyFacturaEmitidaUseCase: NotifyFacturaEmitidaUseCase,
    private readonly notifyPagoConfirmadoUseCase: NotifyPagoConfirmadoUseCase,
    private readonly notifyContratoGeneradoUseCase: NotifyContratoGeneradoUseCase,
  ) {}

  @MessagePattern(ACOMETIDA_NOTIFICATION_PATTERNS.DOCS_RECHAZADOS)
  async notifyDocsRechazados(
    @Payload()
    payload: {
      userId: string;
      solicitudId: string;
      motivo: string;
      metadata?: Record<string, any>;
    },
  ) {
    this.logger.log(
      `[${ACOMETIDA_NOTIFICATION_PATTERNS.DOCS_RECHAZADOS}] solicitud: ${payload.solicitudId}`,
    );
    return await this.notifyDocsRechazadosUseCase.execute(payload);
  }

  @MessagePattern(ACOMETIDA_NOTIFICATION_PATTERNS.DOCS_APROBADOS)
  async notifyDocsAprobados(@Payload() payload: NotifyDocsAprobadosPayload) {
    this.logger.log(
      `[${ACOMETIDA_NOTIFICATION_PATTERNS.DOCS_APROBADOS}] solicitud: ${payload.solicitudId}`,
    );
    return await this.notifyDocsAprobadosUseCase.execute(payload);
  }

  @MessagePattern(ACOMETIDA_NOTIFICATION_PATTERNS.INFORME_RECHAZADO)
  async notifyInformeRechazado(
    @Payload()
    payload: {
      userId: string;
      solicitudId: string;
      motivoRechazo: string;
      metadata?: Record<string, any>;
    },
  ) {
    this.logger.log(
      `[${ACOMETIDA_NOTIFICATION_PATTERNS.INFORME_RECHAZADO}] solicitud: ${payload.solicitudId}`,
    );
    return await this.notifyInformeRechazadoUseCase.execute(payload);
  }

  @MessagePattern(ACOMETIDA_NOTIFICATION_PATTERNS.SUMINISTRO_ACTIVO)
  async notifySuministroActivo(
    @Payload()
    payload: {
      userId: string;
      solicitudId: string;
      numeroCuenta: string;
      numeroMedidor: string;
      metadata?: Record<string, any>;
    },
  ) {
    this.logger.log(
      `[${ACOMETIDA_NOTIFICATION_PATTERNS.SUMINISTRO_ACTIVO}] solicitud: ${payload.solicitudId}`,
    );
    return await this.notifySuministroActivoUseCase.execute(payload);
  }

  @MessagePattern(ACOMETIDA_NOTIFICATION_PATTERNS.DOCS_SUBMITTED)
  async notifyDocsSubmitted(
    @Payload()
    payload: {
      userId: string;
      solicitudId: string;
      numDocumentos: number;
      numeroSolicitud?: string;
      tipoAcometida?: string;
      tipoPersona?: string;
      direccion?: string;
      claveCatastral?: string;
      metadata?: Record<string, any>;
    },
  ) {
    this.logger.log(
      `[${ACOMETIDA_NOTIFICATION_PATTERNS.DOCS_SUBMITTED}] solicitud: ${payload.solicitudId}, docs: ${payload.numDocumentos}`,
    );
    return await this.notifyDocsSubmittedUseCase.execute(payload);
  }

  @MessagePattern(ACOMETIDA_NOTIFICATION_PATTERNS.INSPECCION_ASIGNADA)
  async notifyInspeccionAsignada(
    @Payload()
    payload: {
      userId: string;
      solicitudId: string;
      direccion: string;
      metadata?: Record<string, unknown>;
    },
  ) {
    this.logger.log(
      `[${ACOMETIDA_NOTIFICATION_PATTERNS.INSPECCION_ASIGNADA}] solicitud: ${payload.solicitudId}`,
    );
    return await this.notifyInspeccionAsignadaUseCase.execute(payload);
  }

  @MessagePattern(ACOMETIDA_NOTIFICATION_PATTERNS.OT_INSTALACION_EMITIDA)
  async notifyOtInstalacionEmitida(
    @Payload()
    payload: {
      userId: string;
      solicitudId: string;
      codigoOT: string;
      metadata?: Record<string, unknown>;
    },
  ) {
    this.logger.log(
      `[${ACOMETIDA_NOTIFICATION_PATTERNS.OT_INSTALACION_EMITIDA}] solicitud: ${payload.solicitudId}`,
    );
    return await this.notifyOtInstalacionEmitidaUseCase.execute(payload);
  }

  @MessagePattern(ACOMETIDA_NOTIFICATION_PATTERNS.INFORME_SUBIDO)
  async notifyInformeSubido(
    @Payload()
    payload: {
      userId: string;
      solicitudId: string;
      metadata?: Record<string, unknown>;
    },
  ) {
    this.logger.log(
      `[${ACOMETIDA_NOTIFICATION_PATTERNS.INFORME_SUBIDO}] solicitud: ${payload.solicitudId}`,
    );
    return await this.notifyInformeSubidoUseCase.execute(payload);
  }

  @MessagePattern(ACOMETIDA_NOTIFICATION_PATTERNS.INFORME_APROBADO)
  async notifyInformeAprobado(
    @Payload()
    payload: {
      userId: string;
      solicitudId: string;
      metadata?: Record<string, unknown>;
    },
  ) {
    this.logger.log(
      `[${ACOMETIDA_NOTIFICATION_PATTERNS.INFORME_APROBADO}] solicitud: ${payload.solicitudId}`,
    );
    return await this.notifyInformeAprobadoUseCase.execute(payload);
  }

  @MessagePattern(ACOMETIDA_NOTIFICATION_PATTERNS.FACTURA_EMITIDA)
  async notifyFacturaEmitida(@Payload() payload: NotifyFacturaEmitidaPayload) {
    this.logger.log(
      `[${ACOMETIDA_NOTIFICATION_PATTERNS.FACTURA_EMITIDA}] solicitud: ${payload.solicitudId}`,
    );
    return await this.notifyFacturaEmitidaUseCase.execute(payload);
  }

  @MessagePattern(ACOMETIDA_NOTIFICATION_PATTERNS.PAGO_CONFIRMADO)
  async notifyPagoConfirmado(@Payload() payload: NotifyPagoConfirmadoPayload) {
    this.logger.log(
      `[${ACOMETIDA_NOTIFICATION_PATTERNS.PAGO_CONFIRMADO}] solicitud: ${payload.solicitudId}`,
    );
    return await this.notifyPagoConfirmadoUseCase.execute(payload);
  }

  @MessagePattern(ACOMETIDA_NOTIFICATION_PATTERNS.CONTRATO_GENERADO)
  async notifyContratoGenerado(
    @Payload() payload: NotifyContratoGeneradoPayload,
  ) {
    this.logger.log(
      `[${ACOMETIDA_NOTIFICATION_PATTERNS.CONTRATO_GENERADO}] solicitud: ${payload.solicitudId}`,
    );
    return await this.notifyContratoGeneradoUseCase.execute(payload);
  }

  @MessagePattern(ACOMETIDA_NOTIFICATION_PATTERNS.ACOMETIDA_CONFIRMACION)
  async notifyAcometidaConfirmacion(
    @Payload()
    payload: {
      userId: string;
      solicitudId: string;
      nombre?: string;
      numeroSolicitud?: string;
      tipoAcometida?: string;
      tipoPersona?: string;
      direccion?: string;
      claveCatastral?: string;
      numDocumentos?: number;
    },
  ) {
    this.logger.log(
      `[${ACOMETIDA_NOTIFICATION_PATTERNS.ACOMETIDA_CONFIRMACION}] solicitud: ${payload.solicitudId}, user: ${payload.userId}`,
    );
    return await this.notifyAcometidaConfirmacionUseCase.execute({
      userId: payload.userId,
      solicitudId: payload.solicitudId,
      nombre: payload.nombre ?? 'Cliente',
      numeroSolicitud:
        payload.numeroSolicitud ??
        payload.solicitudId.slice(0, 8).toUpperCase(),
      tipoAcometida: payload.tipoAcometida ?? 'Nueva Acometida de Agua Potable',
      tipoPersona: payload.tipoPersona ?? 'No especificado',
      direccion: payload.direccion ?? 'No especificada',
      claveCatastral: payload.claveCatastral ?? 'No disponible',
      numDocumentos: payload.numDocumentos ?? 0,
    });
  }
}
