import SwiftUI
import UIKit

enum ThemeManager {
    static let tint = Color(uiColor: UIColor { traits in
        if traits.userInterfaceStyle == .dark {
            UIColor(red: 0.79, green: 0.73, blue: 1, alpha: 1)
        } else {
            UIColor(red: 0.33, green: 0.21, blue: 0.70, alpha: 1)
        }
    })

    static let ink = Color(red: 0.16, green: 0.13, blue: 0.26)
    static let lavender = Color(red: 0.83, green: 0.79, blue: 1)
    static let night = Color(red: 0.10, green: 0.09, blue: 0.15)
    static let paper = Color(red: 0.92, green: 0.90, blue: 0.98)

    static func background(_ scheme: ColorScheme) -> Color {
        scheme == .dark ? night : Color(red: 0.97, green: 0.96, blue: 0.99)
    }
}
