import Foundation

enum HistoryStatus: String, Codable, Equatable, Sendable {
    case scheduled = "Programado"
    case submitted = "Solicitud aceptada"
    case observed = "Visible en el centro de notificaciones"
    case elapsed = "Hora pasada · entrega sin verificar"
    case unavailable = "Ya no figura como pendiente"
    case cancelled = "Cancelado"
}

struct NotificationHistoryEntry: Codable, Equatable, Identifiable, Sendable {
    let id: String
    let date: Date
    let platform: NotificationPlatform
    var title: String
    let amount: String
    var status: HistoryStatus

    init(_ entry: PlannedNotification, status: HistoryStatus) {
        let preview = NotificationPreview(template: entry.template, units: entry.units)
        id = entry.id
        date = entry.date
        platform = entry.template.platform
        title = preview.notificationTitle
        amount = preview.amount
        self.status = status
    }
}
