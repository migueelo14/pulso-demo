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
        XCTAssertEqual(plan.entries.map(\.template.platform), [.shopify, .stripe, .revolut, .santander])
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

    func testRevolutUsesMoneyReceivedAndConceptWithoutOrder() throws {
        let template = NotificationTemplate.standard(.revolut)
        XCTAssertEqual(template.name, "Dinero recibido")
        XCTAssertEqual(template.title, "Dinero recibido")
        XCTAssertEqual(template.concept, "Transferencia recibida")
        XCTAssertEqual(template.bundledArtwork, "RevolutLogo")
        XCTAssertEqual(template.sound.kind, .revolut)
        XCTAssertNoThrow(try template.validate())

        let preview = NotificationPreview(template: template, units: 8_900)
        XCTAssertEqual(preview.title, "Dinero recibido")
        XCTAssertFalse(preview.title.contains(template.order))
        XCTAssertEqual(preview.subtitle, "Transferencia recibida")
        XCTAssertEqual(preview.details, "Transferencia recibida")
        XCTAssertTrue(preview.notificationBody.contains(preview.amount))
        XCTAssertTrue(preview.notificationBody.contains("Transferencia recibida"))
        XCTAssertFalse(preview.notificationBody.contains(template.store))

        var rescued = template
        rescued.subtitle = "Información adicional"
        rescued.concept = ""
        let fallback = NotificationPreview(template: rescued, units: 8_900)
        XCTAssertEqual(fallback.subtitle, "Información adicional")

        let config = SessionConfiguration()
        XCTAssertEqual(config.templateID(for: .revolut), template.id)
        XCTAssertNotEqual(config.templateID(for: .revolut), config.templateID(for: .stripe))

        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: directory) }
        let storage = PersistenceManager(directory: directory)
        var legacy = LocalState()
        legacy.templates.removeAll { $0.platform == .revolut }
        try storage.write(legacy)
        let migrated = try PersistenceManager(directory: directory).read()
        XCTAssertEqual(migrated.templates.count, NotificationPlatform.allCases.count)
        XCTAssertTrue(migrated.templates.contains { $0.platform == .revolut && $0.name == "Dinero recibido" })
    }

    func testSantanderUsesMoneyReceivedAndConceptWithoutOrder() throws {
        XCTAssertEqual(NotificationPlatform.santander.rawValue, "Santander")
        XCTAssertEqual(NotificationPlatform.santander.artwork, "SantanderLogo")
        let template = NotificationTemplate.standard(.santander)
        XCTAssertEqual(template.name, "Dinero recibido")
        XCTAssertEqual(template.title, "Dinero recibido")
        XCTAssertEqual(template.concept, "Transferencia recibida")
        XCTAssertEqual(template.amount.fixed, "89,00")
        XCTAssertEqual(template.bundledArtwork, "SantanderLogo")
        XCTAssertEqual(template.sound.kind, .santander)
        XCTAssertEqual(template.id.uuid.15, 4)
        XCTAssertNotEqual(template.id, NotificationTemplate.standard(.revolut).id)
        XCTAssertNoThrow(try template.validate())

        let preview = NotificationPreview(template: template, units: 8_900)
        XCTAssertEqual(preview.title, "Dinero recibido")
        XCTAssertFalse(preview.title.contains(template.order))
        XCTAssertEqual(preview.subtitle, "Transferencia recibida")
        XCTAssertEqual(preview.details, "Transferencia recibida")
        XCTAssertTrue(preview.notificationBody.contains(preview.amount))
        XCTAssertTrue(preview.notificationBody.contains("Transferencia recibida"))
        XCTAssertFalse(preview.notificationBody.contains(template.store))

        var rescued = template
        rescued.subtitle = "Subtítulo"
        rescued.concept = ""
        let fallback = NotificationPreview(template: rescued, units: 8_900)
        XCTAssertEqual(fallback.subtitle, "Subtítulo")

        let config = SessionConfiguration()
        XCTAssertEqual(config.templateID(for: .santander), template.id)
        XCTAssertNotEqual(config.templateID(for: .santander), config.templateID(for: .revolut))
    }

    func testMigrationAddsRevolutAndSantanderWithoutDiscardingUserTemplates() throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: directory) }
        let storage = PersistenceManager(directory: directory)
        var legacy = LocalState()
        let userTemplate = TemplateManager.duplicate(NotificationTemplate.standard(.shopify), named: "Plantilla mía")
        legacy.templates = legacy.templates.filter { $0.platform == .shopify || $0.platform == .stripe }
        legacy.templates.append(userTemplate)
        try storage.write(legacy)

        let migrated = try PersistenceManager(directory: directory).read()
        XCTAssertEqual(migrated.templates.count, NotificationPlatform.allCases.count + 1)
        XCTAssertTrue(migrated.templates.contains { $0.platform == .revolut && $0.name == "Dinero recibido" })
        XCTAssertTrue(migrated.templates.contains { $0.platform == .santander && $0.name == "Dinero recibido" })
        XCTAssertTrue(migrated.templates.contains { $0.id == userTemplate.id && $0.name == "Plantilla mía" })
    }

    func testPlatformSoundsAreBundledAndStandardUsesThem() {
        XCTAssertEqual(SoundKind.shopify.rawValue, "Shopify")
        XCTAssertEqual(SoundKind.stripe.rawValue, "Stripe")
        XCTAssertEqual(SoundKind.revolut.rawValue, "Revolut")
        XCTAssertEqual(SoundKind.santander.rawValue, "Santander")
        XCTAssertEqual(SoundKind.shopify.bundledFilename, "shopify.wav")
        XCTAssertEqual(SoundKind.stripe.bundledFilename, "stripe.wav")
        XCTAssertEqual(SoundKind.revolut.bundledFilename, "revolut.wav")
        XCTAssertEqual(SoundKind.santander.bundledFilename, "santander.wav")
        // Compatibilidad con guardados antiguos.
        XCTAssertEqual(SoundKind.order.bundledFilename, "pedido.wav")
        XCTAssertEqual(SoundKind.payment.bundledFilename, "pago.wav")
        XCTAssertEqual(SoundKind.platformKind(for: .shopify), .shopify)
        XCTAssertEqual(SoundKind.platformKind(for: .stripe), .stripe)
        XCTAssertEqual(SoundKind.platformKind(for: .revolut), .revolut)
        XCTAssertEqual(SoundKind.platformKind(for: .santander), .santander)
        XCTAssertEqual(NotificationTemplate.standard(.shopify).sound.kind, .shopify)
        XCTAssertEqual(NotificationTemplate.standard(.stripe).sound.kind, .stripe)
        XCTAssertEqual(NotificationTemplate.standard(.revolut).sound.kind, .revolut)
        XCTAssertEqual(NotificationTemplate.standard(.santander).sound.kind, .santander)
    }

    func testMigrationMapsLegacySoundsToPlatformKinds() throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: directory) }
        let storage = PersistenceManager(directory: directory)
        var legacy = LocalState()
        for index in legacy.templates.indices {
            switch legacy.templates[index].platform {
            case .shopify:
                legacy.templates[index].sound = SoundChoice(kind: .order)
            case .stripe, .revolut, .santander:
                legacy.templates[index].sound = SoundChoice(kind: .payment)
            }
        }
        // `.payment` en una plantilla de Shopify mapea a `.shopify`.
        var paymentShopify = TemplateManager.duplicate(NotificationTemplate.standard(.shopify), named: "Pago Shopify")
        paymentShopify.sound = SoundChoice(kind: .payment)
        let paymentShopifyID = paymentShopify.id
        legacy.templates.append(paymentShopify)
        // Los importados, del sistema y silenciosos no se tocan.
        var imported = TemplateManager.duplicate(NotificationTemplate.standard(.stripe), named: "Importado")
        let importedAsset = LocalAsset(filename: UUID().uuidString + ".caf", name: "Importado")
        imported.sound = SoundChoice(kind: .imported, asset: importedAsset)
        let importedID = imported.id
        legacy.templates.append(imported)
        var system = TemplateManager.duplicate(NotificationTemplate.standard(.revolut), named: "Sistema")
        system.sound = SoundChoice(kind: .system)
        let systemID = system.id
        legacy.templates.append(system)
        var silent = TemplateManager.duplicate(NotificationTemplate.standard(.santander), named: "Silencio")
        silent.sound = SoundChoice(kind: .silent)
        let silentID = silent.id
        legacy.templates.append(silent)
        try storage.write(legacy)

        let migrated = try PersistenceManager(directory: directory).read()
        func kind(for platform: NotificationPlatform) -> SoundKind? {
            migrated.templates.first { $0.platform == platform && $0.isWorkspace }?.sound.kind
        }
        XCTAssertEqual(kind(for: .shopify), .shopify)
        XCTAssertEqual(kind(for: .stripe), .stripe)
        XCTAssertEqual(kind(for: .revolut), .revolut)
        XCTAssertEqual(kind(for: .santander), .santander)
        XCTAssertEqual(migrated.templates.first { $0.id == paymentShopifyID }?.sound.kind, .shopify)
        XCTAssertEqual(migrated.templates.first { $0.id == importedID }?.sound.kind, .imported)
        XCTAssertEqual(migrated.templates.first { $0.id == importedID }?.sound.asset, importedAsset)
        XCTAssertEqual(migrated.templates.first { $0.id == systemID }?.sound.kind, .system)
        XCTAssertEqual(migrated.templates.first { $0.id == silentID }?.sound.kind, .silent)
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

    func testNextOrderKeepsPrefixAndPadding() {
        XCTAssertEqual(nextOrder("#1042"), "#1043")
        XCTAssertEqual(nextOrder("1042"), "1043")
        XCTAssertEqual(nextOrder("PED-0042"), "PED-0043")
        XCTAssertEqual(nextOrder("PED-0099"), "PED-0100")
        XCTAssertEqual(nextOrder("999"), "1000")
        XCTAssertEqual(nextOrder("sin dígitos"), "sin dígitos")
        XCTAssertEqual(nextOrder(""), "")
    }

    func testIncrementalOrderDefaultsFalseAndLegacyJSONDecodes() throws {
        let template = NotificationTemplate.standard(.shopify)
        XCTAssertFalse(template.incrementalOrder)
        XCTAssertNoThrow(try template.validate())

        var enabled = template
        enabled.incrementalOrder = true
        let data = try JSONEncoder().encode(enabled)
        var object = try XCTUnwrap(try JSONSerialization.jsonObject(with: data) as? [String: Any])
        XCTAssertEqual(object["incrementalOrder"] as? Bool, true)
        object.removeValue(forKey: "incrementalOrder")
        let legacy = try JSONSerialization.data(withJSONObject: object)
        let decoded = try JSONDecoder().decode(NotificationTemplate.self, from: legacy)
        XCTAssertFalse(decoded.incrementalOrder)
        XCTAssertEqual(decoded.order, template.order)
        XCTAssertEqual(decoded.platform, .shopify)
        XCTAssertNoThrow(try decoded.validate())
    }

    func testLegacyLocalStateWithoutIncrementalFlagLoads() throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: directory) }
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        let storage = PersistenceManager(directory: directory)
        let data = try JSONEncoder().encode(LocalState())
        var object = try XCTUnwrap(try JSONSerialization.jsonObject(with: data) as? [String: Any])
        var templates = try XCTUnwrap(object["templates"] as? [[String: Any]])
        for index in templates.indices { templates[index].removeValue(forKey: "incrementalOrder") }
        object["templates"] = templates
        try JSONSerialization.data(withJSONObject: object).write(to: storage.directory.appendingPathComponent("state.json"))

        let reopened = try storage.read()
        XCTAssertEqual(reopened.templates.count, NotificationPlatform.allCases.count)
        XCTAssertTrue(reopened.templates.allSatisfy { !$0.incrementalOrder })
    }

    func testIncrementalTestUsesCurrentOrderAndPersistsNext() throws {
        var sent = NotificationTemplate.standard(.shopify)
        sent.incrementalOrder = true
        XCTAssertTrue(IncrementalOrder.applies(to: sent))
        // La solicitud enviada muestra el pedido actual, nunca el incrementado.
        XCTAssertEqual(NotificationPreview(template: sent, units: nil).notificationTitle, "Nuevo pedido #1042")

        let stored = IncrementalOrder.advanced(sent)
        XCTAssertEqual(stored.order, "#1043")
        XCTAssertEqual(sent.order, "#1042")

        var stripe = NotificationTemplate.standard(.stripe)
        stripe.incrementalOrder = true
        XCTAssertFalse(IncrementalOrder.applies(to: stripe))
        XCTAssertEqual(IncrementalOrder.advanced(stripe).order, stripe.order)

        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: directory) }
        let storage = PersistenceManager(directory: directory)
        var state = LocalState()
        guard let index = state.templates.firstIndex(where: { $0.id == sent.id }) else {
            return XCTFail("Falta la plantilla base de Shopify")
        }
        state.templates[index] = stored
        try storage.write(state)
        let reopened = try storage.read()
        XCTAssertEqual(reopened.templates.first { $0.id == sent.id }?.order, "#1043")
        XCTAssertEqual(reopened.templates.first { $0.id == sent.id }?.incrementalOrder, true)
    }

    func testIncrementalSessionUsesConsecutiveTitlesAndPersistsFinalOrder() throws {
        var template = NotificationTemplate.standard(.shopify)
        template.incrementalOrder = true
        let config = SessionConfiguration(mode: .session, durationMinutes: 2, count: 3,
                                          delaySeconds: 0, cadence: .fixed, fixedSeconds: 30)
        var rng = SeededGenerator()
        let plan = try NotificationScheduler.plan(configuration: config, templates: [template],
                                                  availableSlots: 60, now: Date(timeIntervalSince1970: 1_000),
                                                  using: &rng)
        // El plan sigue usando el pedido guardado; el incremento se aplica después.
        XCTAssertEqual(plan.entries.first?.template.order, "#1042")
        let applied = IncrementalOrder.applied(to: plan.entries)
        let titles = applied.entries.map {
            NotificationPreview(template: $0.template, units: $0.units).notificationTitle
        }
        XCTAssertEqual(titles, ["Nuevo pedido #1042", "Nuevo pedido #1043", "Nuevo pedido #1044"])
        XCTAssertEqual(applied.finalOrder, "#1045")

        // En modo combinado solo avanza Shopify y el contador es cronológico.
        let stripe = PlannedNotification(id: "stripe", date: Date(timeIntervalSince1970: 1),
                                         template: NotificationTemplate.standard(.stripe), units: 100)
        let shopify = PlannedNotification(id: "shopify", date: Date(timeIntervalSince1970: 2),
                                          template: template, units: 100)
        let mixed = IncrementalOrder.applied(to: [stripe, shopify, shopify])
        XCTAssertEqual(mixed.entries.map(\.template.order), ["#1042", "#1042", "#1043"])
        XCTAssertEqual(mixed.finalOrder, "#1044")

        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: directory) }
        let storage = PersistenceManager(directory: directory)
        var state = LocalState()
        guard let index = state.templates.firstIndex(where: { $0.id == template.id }) else {
            return XCTFail("Falta la plantilla base de Shopify")
        }
        state.templates[index].order = applied.finalOrder ?? template.order
        try storage.write(state)
        XCTAssertEqual(try storage.read().templates.first { $0.id == template.id }?.order, "#1045")
    }
}

private struct SeededGenerator: RandomNumberGenerator {
    var state: UInt64 = 12

    mutating func next() -> UInt64 {
        state = 2_862_933_555_777_941_757 &* state &+ 3_037_000_493
        return state
    }
}
