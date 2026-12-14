import Foundation

enum NotificationPlatform: String, Codable, Identifiable, CaseIterable, Sendable {
    case shopify = "Shopify"
    case stripe = "Stripe"
    case revolut = "Revolut"
    case santander = "Santander"

    var id: String { rawValue }
    var symbol: String { self == .shopify ? "shippingbox" : "creditcard" }
    var artwork: String {
        switch self {
        case .shopify: return "ShopifyLogo"
        case .stripe: return "StripeLogo"
        case .revolut: return "RevolutLogo"
        case .santander: return "SantanderLogo"
        }
    }

    var defaultID: UUID {
        // Stable identities so saved workspaces survive relaunches.
        let last: UInt8
        switch self {
        case .shopify: last = 1
        case .stripe: last = 2
        case .revolut: last = 3
        case .santander: last = 4
        }
        return UUID(uuid: (0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, last))
    }
}
