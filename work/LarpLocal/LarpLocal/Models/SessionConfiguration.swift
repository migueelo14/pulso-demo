import Foundation

enum SessionMode: String, Codable, CaseIterable, Identifiable, Sendable {
    case delayed = "Aviso único", session = "Sesión"
    var id: Self { self }
}

enum DelayStyle: String, Codable, CaseIterable, Identifiable, Sendable {
    case interval = "Cuenta atrás", calendar = "Fecha y hora"
    var id: Self { self }
}

enum SessionCadence: String, Codable, CaseIterable, Identifiable, Sendable {
    case fixed = "Fijo", random = "Aleatorio"
    var id: Self { self }
}

enum SessionTarget: String, Codable, CaseIterable, Identifiable, Sendable {
    // El rawValue se conserva por compatibilidad con sesiones guardadas.
    case current = "Plataforma elegida", mixed = "Shopify y Stripe"
    var id: Self { self }
    var label: String {
        switch self {
        case .current: return "Plataforma elegida"
        case .mixed: return "Todas las plataformas"
        }
    }
}

struct SessionConfiguration: Codable, Equatable, Sendable {
    var mode: SessionMode = .session
    var delayStyle: DelayStyle = .interval
    var calendarDate: Date? = nil
    var target: SessionTarget = .current
    var durationMinutes = 5
    var count = 10
    var delaySeconds = 5
    var cadence: SessionCadence = .fixed
    var fixedSeconds = 30
    var minimumSeconds = 8
    var maximumSeconds = 30
    var shopifyTemplate: UUID? = nil
    var stripeTemplate: UUID? = nil
    var revolutTemplate: UUID? = nil
    var santanderTemplate: UUID? = nil

    func templateID(for platform: NotificationPlatform) -> UUID {
        let selected: UUID?
        switch platform {
        case .shopify: selected = shopifyTemplate
        case .stripe: selected = stripeTemplate
        case .revolut: selected = revolutTemplate
        case .santander: selected = santanderTemplate
        }
        return selected ?? platform.defaultID
    }
}

enum PlannedTrigger: String, Codable, Sendable {
    case interval, calendar
}

struct PlannedNotification: Codable, Identifiable, Equatable, Sendable {
    let id: String
    let date: Date
    let template: NotificationTemplate
    let units: Int64
}

enum SessionPhase: String, Codable, Sendable {
    case preparing, scheduled, cancelling
}

struct SessionRecord: Codable, Identifiable, Equatable, Sendable {
    let id: UUID
    let mode: SessionMode
    let trigger: PlannedTrigger
    var phase: SessionPhase = .preparing
    let start: Date
    let end: Date
    var entries: [PlannedNotification]

    var requestIDs: [String] { entries.map(\.id) }
}
