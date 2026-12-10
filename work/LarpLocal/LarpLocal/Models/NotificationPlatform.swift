import Foundation

enum NotificationPlatform: String, Codable, Identifiable, CaseIterable, Sendable {
    case shopify = "Shopify"
    case stripe = "Stripe"

    var id: String { rawValue }
    var symbol: String { self == .shopify ? "shippingbox" : "creditcard" }
    var artwork: String { self == .shopify ? "ShopifyLogo" : "StripeLogo" }

    var defaultID: UUID {
        // Stable identities so saved workspaces survive relaunches.
        UUID(uuid: (0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, self == .shopify ? 1 : 2))
    }
}
