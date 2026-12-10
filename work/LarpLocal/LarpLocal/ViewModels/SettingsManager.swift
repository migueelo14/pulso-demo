import SwiftUI

enum AppAppearance: String, CaseIterable, Identifiable {
    case dark = "Oscuro", light = "Claro", system = "Sistema"
    var id: Self { self }

    var scheme: ColorScheme? {
        switch self {
        case .dark: .dark
        case .light: .light
        case .system: nil
        }
    }
}

enum SettingsManager {
    static let appearance = "appearance"
    static let platform = "currentPlatform"
    static let haptics = "haptics"
    static let previewDark = "previewDark"
}
