import Foundation

struct NotificationPreview: Equatable, Sendable {
    let title: String
    let subtitle: String
    let body: String
    let amount: String
    let details: String

    init(template: NotificationTemplate, units: Int64?) {
        let trim = CharacterSet.whitespacesAndNewlines
        let store = template.store.trimmingCharacters(in: trim)
        let order = template.order.trimmingCharacters(in: trim)
        let concept = template.concept.trimmingCharacters(in: trim)
        let extra = template.subtitle.trimmingCharacters(in: trim)
        let items = template.itemCount == 1 ? "1 artículo" : "\(template.itemCount) artículos"
        amount = units.map { CurrencyFormatter.display($0, for: template.amount) } ?? "Importe pendiente"

        // Aviso legible como real: el pedido de Shopify lleva su número en el
        // título y el subtítulo manda la tienda; Stripe, Revolut y Santander usan
        // el concepto sin número de pedido. «Subtítulo» de la plantilla solo
        // entra cuando falta el dato real.
        switch template.platform {
        case .shopify:
            let base = template.title.trimmingCharacters(in: trim)
            title = !order.isEmpty && !base.contains(order) ? "\(base) \(order)" : base
            let shopifySubtitle = [store, items].filter { !$0.isEmpty }.joined(separator: " · ")
            subtitle = shopifySubtitle.isEmpty ? extra : shopifySubtitle
            details = [store, order, items].filter { !$0.isEmpty }.joined(separator: " · ")
        case .stripe, .revolut, .santander:
            title = template.title.trimmingCharacters(in: trim)
            subtitle = concept.isEmpty ? extra : concept
            details = concept
        }
        body = template.body.trimmingCharacters(in: trim)
    }

    var notificationTitle: String { title }
    var notificationSubtitle: String { subtitle }
    var notificationBody: String {
        [amount, details, body].filter { !$0.isEmpty }.joined(separator: "\n")
    }
}