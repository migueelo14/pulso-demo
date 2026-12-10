import SwiftUI
import UIKit
import UserNotifications

@MainActor
final class AppDelegate: NSObject, UIApplicationDelegate {
    private let presenter = NotificationPresenter()

    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = presenter
        return true
    }
}

@main
struct LarpLocalApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) private var delegate
    @Environment(\.scenePhase) private var scenePhase
    @AppStorage(SettingsManager.appearance) private var appearance: AppAppearance = .dark
    @State private var model: AppModel

    init() {
        if ProcessInfo.processInfo.arguments.contains("--uitesting") {
            let folder = FileManager.default.temporaryDirectory.appendingPathComponent("PulsoUI-\(UUID())")
            _model = State(initialValue: AppModel(storage: PersistenceManager(
                directory: folder, sounds: folder.appendingPathComponent("Sounds")
            )))
        } else {
            _model = State(initialValue: AppModel())
        }
    }

    var body: some Scene {
        WindowGroup {
            ContentView()
                .environment(model)
                .preferredColorScheme(appearance.scheme)
                .task(id: scenePhase) {
                    if scenePhase == .active { await model.refresh() }
                    if scenePhase == .background { model.sounds.stop() }
                }
        }
    }
}
