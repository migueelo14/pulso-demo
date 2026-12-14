import Foundation

/// Incrementa la tira final de dígitos de un pedido, conservando el prefijo y
/// los ceros de relleno. Sin dígitos finales devuelve el texto sin cambios.
///
/// - "#1042" → "#1043"
/// - "1042"  → "1043"
/// - "PED-0042" → "PED-0043"
/// - "sin número" → "sin número"
func nextOrder(_ order: String) -> String {
    let characters = Array(order)
    guard !characters.isEmpty else { return order }

    // Localiza el inicio de la última tira de dígitos ASCII.
    var start = characters.count
    while start > 0, let value = characters[start - 1].asciiValue, (48...57).contains(value) {
        start -= 1
    }
    guard start < characters.count else { return order }

    // Suma uno dígito a dígito para no depender de Int ni perder los ceros.
    var digits = Array(characters[start...])
    var carry = 1
    for index in digits.indices.reversed() {
        guard let value = digits[index].asciiValue, (48...57).contains(value) else { return order }
        let sum = Int(value - 48) + carry
        digits[index] = Character(UnicodeScalar(48 + (sum % 10))!)
        carry = sum / 10
    }
    if carry > 0 { digits.insert(Character(UnicodeScalar(48 + carry)!), at: 0) }
    return String(characters[..<start]) + String(digits)
}

/// Lógica pura del pedido incremental. Solo se aplica a plantillas Shopify que
/// han activado la opción; la vista previa nunca pasa por aquí.
enum IncrementalOrder {
    static func applies(to template: NotificationTemplate) -> Bool {
        template.platform == .shopify && template.incrementalOrder
    }

    /// Copia lista para guardar: el pedido avanza una unidad.
    static func advanced(_ template: NotificationTemplate) -> NotificationTemplate {
        guard applies(to: template) else { return template }
        var copy = template
        copy.order = nextOrder(copy.order)
        return copy
    }

    /// Asigna pedidos consecutivos a las entradas Shopify en orden cronológico.
    /// Devuelve también el pedido que debe persistirse (el siguiente al último
    /// usado), o `nil` si ninguna entrada era incremental.
    static func applied(
        to entries: [PlannedNotification]
    ) -> (entries: [PlannedNotification], finalOrder: String?, templateID: UUID?) {
        var current: String?
        var templateID: UUID?
        var result: [PlannedNotification] = []
        for entry in entries {
            if applies(to: entry.template) {
                templateID = templateID ?? entry.template.id
                let order = current ?? entry.template.order
                var template = entry.template
                template.order = order
                result.append(PlannedNotification(
                    id: entry.id, date: entry.date, template: template, units: entry.units
                ))
                current = nextOrder(order)
            } else {
                result.append(entry)
            }
        }
        return (result, current, templateID)
    }
}
