import Foundation
import XCTest
@testable import LarpLocal

final class NotificationCoreTests: XCTestCase {
    func testCurrencyRoundingSymbolAndValidation() throws {
        var config = AmountConfiguration(fixed: "19.995", currency: .gbp, position: .before)
        let bounds = try CurrencyFormatter.bounds(for: config)
        XCTAssertEqual(bounds.minimum, 2_000)
        XCTAssertEqual(CurrencyFormatter.display(bounds.maximum, for: config), "£\u{00a0}20,00")
        config.currency = .custom
        config.symbol = ""
        XCTAssertThrowsError(try CurrencyFormatter.bounds(for: config))
        config.symbol = "CR"
        config.decimals = 0
        config.position = .after
        XCTAssertEqual(CurrencyFormatter.display(20, for: config), "20\u{00a0}CR")
        config.fixed = "1.200,50"
        XCTAssertThrowsError(try CurrencyFormatter.bounds(for: config))
    }

    func testMixedFixedScheduleAndUniqueIdentifiers() throws {
        let config = SessionConfiguration(durationMinutes: 1, count: 4, delaySeconds: 2, fixedSeconds: 20)
        let models = NotificationPlatform.allCases.map(NotificationTemplate.standard)
        var rng = SeededGenerator()
        let plan = try NotificationScheduler.plan(configuration: config, templates: models, availableSlots: 60,
                                                   now: Date(timeIntervalSince1970: 0), using: &rng)
        XCTAssertEqual(plan.entries.map(\.template.platform), [.shopify, .stripe, .shopify, .stripe])
        XCTAssertEqual(Set(plan.requestIDs).count, 4)
        XCTAssertEqual(plan.entries.last?.date, plan.end)
        XCTAssertEqual(plan.entries[1].date.timeIntervalSince(plan.entries[0].date), 20)
        XCTAssertThrowsError(try NotificationScheduler.plan(configuration: config, templates: models, availableSlots: 3,
                                                            now: .now, using: &rng))
    }

    func testRandomScheduleAlwaysFitsAndUsesAllowedAmounts() throws {
        let config = SessionConfiguration(durationMinutes: 1, count: 8, delaySeconds: 0, cadence: .random,
                                          minimumSeconds: 4, maximumSeconds: 12)
        var template = NotificationTemplate.standard(.stripe)
        template.amount = AmountConfiguration(mode: .random, minimum: "1,23", maximum: "1,29")
        for seed in 1...100 {
            var rng = SeededGenerator(state: UInt64(seed))
            let plan = try NotificationScheduler.plan(configuration: config, templates: [template], availableSlots: 60,
                                                       now: .now, using: &rng)
            XCTAssertEqual(plan.entries.count, 8)
            for pair in zip(plan.entries, plan.entries.dropFirst()) {
                let gap = pair.1.date.timeIntervalSince(pair.0.date)
                XCTAssertGreaterThanOrEqual(gap, 4)
                XCTAssertLessThanOrEqual(gap, 12)
            }
            XCTAssertTrue(plan.entries.allSatisfy { (123...129).contains($0.units) && $0.date <= plan.end })
        }
    }

    func testCalendarAndPreviewUseRealTexts() throws {
        let now = Date(timeIntervalSince1970: 1_000)
        let config = SessionConfiguration(mode: .delayed, delayStyle: .calendar,
                                          calendarDate: now.addingTimeInterval(31.1))
        let template = NotificationTemplate.standard(.shopify)
        var rng = SeededGenerator()
        let plan = try NotificationScheduler.plan(configuration: config, templates: [template],
                                                   availableSlots: 60, now: now, using: &rng)
        XCTAssertEqual(plan.trigger, .calendar)
        XCTAssertEqual(plan.start.timeIntervalSince(now), 32)
        XCTAssertEqual(plan.entries.count, 1)
        let item = try XCTUnwrap(plan.entries.first)
        let preview = NotificationPreview(template: item.template, units: item.units)
        XCTAssertEqual(preview.notificationTitle, "Nuevo pedido #1042")
        XCTAssertEqual(preview.notificationSubtitle, "Tienda Aurora · 2 artículos")
        XCTAssertTrue(preview.notificationBody.contains("#1042"))
        XCTAssertFalse(preview.notificationTitle.contains("DEMO"))
    }

    func testHistoryCannotInferDeliveryAndPersists() throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: directory) }
        let storage = PersistenceManager(directory: directory)
        let template = NotificationTemplate.standard(.stripe)
        let entry = PlannedNotification(id: "test", date: Date(timeIntervalSince1970: 1),
                                       template: template, units: 10)
        var state = LocalState()
        state.history = [NotificationHistoryEntry(entry, status: .scheduled)]
        SessionManager.reconcile(&state, pending: [], observed: [], now: .now)
        XCTAssertEqual(state.history.first?.status, .elapsed)
        try storage.write(state)
        var reopened = try storage.read()
        XCTAssertEqual(reopened.history, state.history)
        SessionManager.reconcile(&reopened, pending: [], observed: ["test"], now: .now)
        XCTAssertEqual(reopened.history.first?.status, .observed)
    }

    func testAssetsCannotReferenceArbitraryPaths() {
        let asset = LocalAsset(filename: "../outside.jpg", name: "Imagen")
        XCTAssertFalse(asset.isValid(extension: "jpg"))
    }
}

private struct SeededGenerator: RandomNumberGenerator {
    var state: UInt64 = 12

    mutating func next() -> UInt64 {
        state = 2_862_933_555_777_941_757 &* state &+ 3_037_000_493
        return state
    }
}
