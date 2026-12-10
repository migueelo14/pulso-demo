import Foundation
import UIKit
import UserNotifications

final class NotificationPresenter: NSObject, UNUserNotificationCenterDelegate {
    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        willPresent notification: UNNotification
    ) async -> UNNotificationPresentationOptions {
        [.banner, .list, .sound]
    }
}

struct NotificationPermissions: Sendable {
    let authorizationValue: Int
    let allowsSound: Bool

    var authorizationStatus: UNAuthorizationStatus {
        UNAuthorizationStatus(rawValue: authorizationValue) ?? .denied
    }
}

@MainActor
final class NotificationManager {
    private let center: UNUserNotificationCenter
    private let images: ImageManager
    private let sounds: SoundManager

    init(images: ImageManager, sounds: SoundManager, center: UNUserNotificationCenter = .current()) {
        self.images = images
        self.sounds = sounds
        self.center = center
    }

    func permissions() async -> NotificationPermissions {
        await withCheckedContinuation { continuation in
            // Read Objective-C objects in the callback and return only immutable values.
            center.getNotificationSettings { @Sendable settings in
                continuation.resume(returning: NotificationPermissions(
                    authorizationValue: settings.authorizationStatus.rawValue,
                    allowsSound: settings.soundSetting == .enabled
                ))
            }
        }
    }

    func authorize() async throws {
        let settings = await permissions()
        switch settings.authorizationStatus {
        case .notDetermined:
            let granted: Bool = try await withCheckedThrowingContinuation { continuation in
                center.requestAuthorization(options: [.alert, .sound]) { @Sendable granted, error in
                    if let error { continuation.resume(throwing: error) }
                    else { continuation.resume(returning: granted) }
                }
            }
            guard granted else { throw DemoError.permission }
        case .authorized, .provisional, .ephemeral: break
        default: throw DemoError.permission
        }
    }

    func pendingIdentifiers() async -> [String] {
        await withCheckedContinuation { continuation in
            center.getPendingNotificationRequests { @Sendable requests in
                continuation.resume(returning: requests.map(\.identifier))
            }
        }
    }

    func observed() async -> Set<String> {
        await withCheckedContinuation { continuation in
            center.getDeliveredNotifications { @Sendable delivered in
                continuation.resume(returning: Set(delivered.map { $0.request.identifier }))
            }
        }
    }

    func removeObserved() {
        center.removeAllDeliveredNotifications()
    }

    func remove(_ identifiers: [String]) async throws {
        guard !identifiers.isEmpty else { return }
        let targets = Set(identifiers)
        center.removePendingNotificationRequests(withIdentifiers: identifiers)
        for _ in 0..<8 {
            let remaining = await pendingIdentifiers()
            if targets.isDisjoint(with: remaining) { return }
            // Cancellation should complete even when the caller's view disappears.
            try? await Task.sleep(for: .milliseconds(125))
        }
        throw DemoError.cancelPending
    }

    func add(_ entry: PlannedNotification, trigger: PlannedTrigger?, thread: String) async throws {
        let preview = NotificationPreview(template: entry.template, units: entry.units)
        let content = UNMutableNotificationContent()
        content.title = preview.notificationTitle
        content.subtitle = preview.notificationSubtitle
        content.body = preview.notificationBody
        content.sound = try sounds.notificationSound(entry.template.sound)
        content.threadIdentifier = thread
        content.interruptionLevel = .active

        // iOS can move attachment files into its own store. Give every request its own copy.
        let temporary = FileManager.default.temporaryDirectory.appendingPathComponent("PulsoDemo", isDirectory: true)
        var attachmentFile: URL?
        defer {
            if let attachmentFile { try? FileManager.default.removeItem(at: attachmentFile) }
        }
        if let source = try images.source(for: entry.template) {
            try FileManager.default.createDirectory(at: temporary, withIntermediateDirectories: true)
            let file = temporary.appendingPathComponent(UUID().uuidString).appendingPathExtension(source.pathExtension)
            attachmentFile = file
            try FileManager.default.copyItem(at: source, to: file)
            content.attachments = [try UNNotificationAttachment(identifier: "illustration", url: file)]
        }

        let nativeTrigger: UNNotificationTrigger?
        switch trigger {
        case .interval:
            let seconds = entry.date.timeIntervalSinceNow
            guard seconds > 0 else { throw DemoError.expired }
            nativeTrigger = UNTimeIntervalNotificationTrigger(timeInterval: seconds, repeats: false)
        case .calendar:
            guard entry.date > .now else { throw DemoError.expired }
            var calendar = Calendar(identifier: .gregorian)
            calendar.timeZone = TimeZone(secondsFromGMT: 0) ?? .current
            var values = calendar.dateComponents([.year, .month, .day, .hour, .minute, .second], from: entry.date)
            values.calendar = calendar
            values.timeZone = calendar.timeZone
            nativeTrigger = UNCalendarNotificationTrigger(dateMatching: values, repeats: false)
        case nil:
            nativeTrigger = nil
        }

        let request = UNNotificationRequest(identifier: entry.id, content: content, trigger: nativeTrigger)
        try await withCheckedThrowingContinuation { (continuation: CheckedContinuation<Void, any Error>) in
            center.add(request) { @Sendable error in
                if let error { continuation.resume(throwing: error) }
                else { continuation.resume() }
            }
        }
    }

    func clearTemporaryAttachments() {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent("PulsoDemo", isDirectory: true)
        try? FileManager.default.removeItem(at: folder)
    }
}
