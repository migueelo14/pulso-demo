import Foundation

enum NotificationScheduler {
    // Includes scheduled tests and any other pending request from this app.
    static let maximumPending = 60
    static let sessionPrefix = "pulso.session."

    static func plan<R: RandomNumberGenerator>(
        configuration: SessionConfiguration,
        templates: [NotificationTemplate],
        availableSlots: Int,
        now: Date,
        using generator: inout R
    ) throws -> SessionRecord {
        let isSession = configuration.mode == .session
        let count = isSession ? configuration.count : 1
        guard (1...maximumPending).contains(count) else {
            throw DemoError.invalid("Elige entre 1 y \(maximumPending) avisos.")
        }
        guard count <= availableSlots else { throw DemoError.capacity(max(0, availableSlots)) }
        guard !templates.isEmpty else { throw DemoError.invalid("Selecciona una plantilla.") }
        let selected = Array(templates.prefix(count))
        let ranges = try selected.map { template in
            try template.validate()
            return try CurrencyFormatter.bounds(for: template.amount)
        }

        let usesCalendar = !isSession && configuration.delayStyle == .calendar
        let start: Date
        if usesCalendar {
            guard let date = configuration.calendarDate,
                  date.timeIntervalSince(now) >= 3, date.timeIntervalSince(now) <= 30 * 86_400 else {
                throw DemoError.invalid("Elige una fecha futura dentro de los próximos 30 días.")
            }
            start = Date(timeIntervalSince1970: date.timeIntervalSince1970.rounded(.up))
        } else {
            let minimum = isSession ? 0 : 1
            guard (minimum...86_400).contains(configuration.delaySeconds) else {
                throw DemoError.invalid("El retraso debe estar entre \(minimum) y 86 400 segundos.")
            }
            start = now.addingTimeInterval(Double(configuration.delaySeconds) + (isSession ? 3 : 0))
        }

        var offsets = [0]
        var duration = 0
        if isSession {
            guard (1...720).contains(configuration.durationMinutes) else {
                throw DemoError.invalid("Elige una duración de entre 1 y 720 minutos.")
            }
            duration = configuration.durationMinutes * 60
            let minimum = configuration.cadence == .fixed ? configuration.fixedSeconds : configuration.minimumSeconds
            let maximum = configuration.cadence == .fixed ? configuration.fixedSeconds : configuration.maximumSeconds
            guard (1...43_200).contains(minimum), (minimum...43_200).contains(maximum) else {
                throw DemoError.invalid("El intervalo debe ser positivo y el mínimo debe ser menor o igual al máximo.")
            }
            guard (count - 1) * minimum <= duration else {
                throw DemoError.invalid("Los intervalos no caben en la duración elegida. Reduce la cantidad o el intervalo, o amplía la sesión.")
            }
            for index in 1..<count {
                let elapsed = offsets[index - 1]
                let latestGap = duration - elapsed - (count - 1 - index) * minimum
                let gap = Int.random(in: minimum...min(maximum, latestGap), using: &generator)
                offsets.append(elapsed + gap)
            }
        }

        let id = UUID()
        let entries = offsets.enumerated().map { index, offset in
            let templateIndex = index % selected.count
            return PlannedNotification(
                id: "\(sessionPrefix)\(id.uuidString).\(index)",
                date: start.addingTimeInterval(Double(offset)),
                template: selected[templateIndex],
                units: ranges[templateIndex].sample(using: &generator)
            )
        }
        return SessionRecord(id: id, mode: configuration.mode, trigger: usesCalendar ? .calendar : .interval,
                             start: start, end: start.addingTimeInterval(Double(duration)), entries: entries)
    }
}
