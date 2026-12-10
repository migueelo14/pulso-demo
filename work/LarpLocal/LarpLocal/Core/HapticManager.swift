import UIKit

@MainActor
enum HapticManager {
    static func success() {
        let defaults = UserDefaults.standard
        if defaults.object(forKey: SettingsManager.haptics) == nil || defaults.bool(forKey: SettingsManager.haptics) {
            UINotificationFeedbackGenerator().notificationOccurred(.success)
        }
    }
}
