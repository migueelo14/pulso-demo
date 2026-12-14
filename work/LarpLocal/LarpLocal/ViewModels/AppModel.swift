import Foundation
import Observation
import UIKit
import UserNotifications

@Observable @MainActor
final class AppModel {
    static let testPrefix = "pulso.test."

    private(set) var state = LocalState()
    private(set) var busy = false
    private(set) var pendingIDs = Set<String>()
    private(set) var remainingSlots = NotificationScheduler.maximumPending
    private(set) var authorization = UNAuthorizationStatus.notDetermined
    private(set) var allowsSound = true
    private(set) var availableSounds = [LocalAsset]()
    private(set) var loadFailed = false
    var error: String?
    var message: String?

    private let storage: PersistenceManager
    let images: ImageManager
    let sounds: SoundManager
    private let notifications: NotificationManager

    init(storage: PersistenceManager = PersistenceManager()) {
        self.storage = storage
        images = ImageManager(storage: storage)
        sounds = SoundManager(storage: storage)
        notifications = NotificationManager(images: images, sounds: sounds)
        do {
            state = try storage.read()
        } catch {
            loadFailed = true
            self.error = "No se pudieron leer los datos locales. Puedes restablecerlos desde Ajustes."
        }
        availableSounds = sounds.library()
    }

    func workspace(_ platform: NotificationPlatform) -> NotificationTemplate {
        state.templates.first { $0.id == platform.defaultID } ?? .standard(platform)
    }

    func templates(for platform: NotificationPlatform) -> [NotificationTemplate] {
        state.templates.filter { $0.platform == platform }
    }

    func previewImage(_ template: NotificationTemplate) -> UIImage? { images.preview(for: template) }

    private func persist(_ snapshot: LocalState) throws {
        try storage.write(snapshot)
        state = snapshot
    }

    func report(_ error: any Error) {
        self.error = (error as? DemoError)?.errorDescription ?? error.localizedDescription
    }

    private func update(_ change: (inout LocalState) throws -> Void) {
        do {
            guard !loadFailed && !busy else { throw DemoError.busy }
            var next = state
            try change(&next)
            try persist(next)
        } catch { report(error) }
    }

    func save(_ template: NotificationTemplate) throws {
        guard !loadFailed && !busy else { throw DemoError.busy }
        if let asset = template.imageAsset { _ = try images.assetURL(asset) }
        if let asset = template.sound.asset { _ = try sounds.assetURL(asset) }
        var next = state
        try TemplateManager.save(template, in: &next)
        try persist(next)
    }

    func delete(_ template: NotificationTemplate) {
        update { TemplateManager.delete(template, from: &$0) }
    }

    func favorite(_ template: NotificationTemplate) {
        var copy = template
        copy.favorite.toggle()
        do { try save(copy) } catch { report(error) }
    }

    func saveConfiguration(_ configuration: SessionConfiguration) {
        update { $0.configuration = configuration }
    }

    func clearHistory() {
        update { $0.history.removeAll { $0.status != .scheduled } }
    }

    private func readSystemState() async {
        let settings = await notifications.permissions()
        authorization = settings.authorizationStatus
        allowsSound = settings.allowsSound
        let requests = await notifications.pendingIdentifiers()
        pendingIDs = Set(requests)
        remainingSlots = max(0, NotificationScheduler.maximumPending - requests.count)
    }

    func refresh() async {
        guard !busy else { return }
        busy = true
        defer { busy = false }
        do {
            try await reconcile()
        } catch { report(error) }
    }

    private func reconcile() async throws {
        await readSystemState()
        guard !loadFailed else { return }
        if let session = state.session, session.phase != .scheduled {
            try await retire(session)
            await readSystemState()
        }
        let observed = await notifications.observed()
        var next = state
        SessionManager.reconcile(&next, pending: pendingIDs, observed: observed, now: .now)
        if next.history != state.history || next.session != state.session { try persist(next) }
        notifications.clearTemporaryAttachments()
    }

    func askPermission() async {
        guard !busy else { return }
        busy = true
        defer { busy = false }
        do { try await notifications.authorize() } catch { report(error) }
        await readSystemState()
    }

    func sendTest(_ template: NotificationTemplate) async {
        guard !busy && !loadFailed else { return }
        busy = true
        defer { busy = false }
        do {
            try template.validate()
            try await notifications.authorize()
            await readSystemState()
            guard remainingSlots > 0 else { throw DemoError.capacity(remainingSlots) }
            var generator = SystemRandomNumberGenerator()
            let units = try CurrencyFormatter.bounds(for: template.amount).sample(using: &generator)
            let item = PlannedNotification(id: Self.testPrefix + UUID().uuidString, date: .now,
                                           template: template, units: units)
            // Persist first so an interrupted foreground send still has an honest record.
            var next = state
            SessionManager.append([NotificationHistoryEntry(item, status: .scheduled)], to: &next)
            try persist(next)
            do {
                try await notifications.add(item, trigger: nil, thread: "pulso.tests")
            } catch {
                next.history.removeAll { $0.id == item.id }
                try persist(next)
                throw error
            }
            if let index = next.history.firstIndex(where: { $0.id == item.id }) {
                next.history[index].status = .submitted
            }
            // El aviso enviado usa el pedido actual; solo tras la aceptación de
            // iOS avanzamos la plantilla guardada. La vista previa no incrementa.
            if IncrementalOrder.applies(to: template),
               let index = next.templates.firstIndex(where: { $0.id == template.id }) {
                next.templates[index].order = nextOrder(template.order)
            }
            try persist(next)
            HapticManager.success()
            message = "Solicitud de prueba enviada a iOS."
        } catch { report(error) }
    }

    func play(_ choice: SoundChoice) async {
        if choice.kind == .system {
            var template = NotificationTemplate.standard(.shopify)
            template.title = "Prueba de sonido"
            template.subtitle = ""
            template.image = .none
            template.sound = choice
            await sendTest(template)
        } else {
            do { try sounds.preview(choice) } catch { report(error) }
        }
    }

    func importSound(_ url: URL) async -> LocalAsset? {
        guard !busy && !loadFailed else { return nil }
        busy = true
        defer { busy = false }
        do {
            let asset = try await sounds.importSound(from: url)
            availableSounds = sounds.library()
            return asset
        } catch {
            report(error)
            return nil
        }
    }

    func start(_ configuration: SessionConfiguration, platform: NotificationPlatform) async {
        guard !busy && !loadFailed else { return }
        busy = true
        defer { busy = false }
        do {
            try await reconcile()
            guard state.session == nil else {
                throw DemoError.invalid("Cancela la programación activa antes de iniciar otra.")
            }
            let platforms = configuration.mode == .session && configuration.target == .mixed
                ? NotificationPlatform.allCases : [platform]
            let templates = platforms.map { platform in
                state.templates.first { $0.id == configuration.templateID(for: platform) && $0.platform == platform }
                    ?? workspace(platform)
            }
            for template in templates {
                try template.validate()
                _ = try images.source(for: template)
                _ = try sounds.notificationSound(template.sound)
            }
            try await notifications.authorize()
            await readSystemState()
            var generator = SystemRandomNumberGenerator()
            var session = try NotificationScheduler.plan(configuration: configuration, templates: templates,
                                                         availableSlots: remainingSlots, now: .now,
                                                         using: &generator)
            // El primer aviso lleva el pedido guardado y los siguientes son
            // consecutivos en orden cronológico. Historial y contenido de iOS
            // usan estas copias, no la plantilla original.
            let advanced = IncrementalOrder.applied(to: session.entries)
            session.entries = advanced.entries
            var next = state
            next.configuration = configuration
            next.session = session
            try persist(next)
            do {
                // Add later entries first so an early failure is less likely to emit an alert.
                for entry in session.entries.reversed() {
                    try await notifications.add(entry, trigger: session.trigger, thread: session.id.uuidString)
                }
                session.phase = .scheduled
                next.session = session
                SessionManager.append(session.entries.map { NotificationHistoryEntry($0, status: .scheduled) }, to: &next)
                // Solo tras aceptar todas las solicitudes se guarda el pedido
                // siguiente al último usado; un fallo deja la plantilla intacta.
                if let finalOrder = advanced.finalOrder,
                   let templateID = advanced.templateID,
                   let index = next.templates.firstIndex(where: { $0.id == templateID }) {
                    next.templates[index].order = finalOrder
                }
                try persist(next)
            } catch {
                let scheduleFailure = error
                do { try await retire(session) } catch {
                    throw DemoError.recoveryFailed(error.localizedDescription)
                }
                throw scheduleFailure
            }
            await readSystemState()
            HapticManager.success()
            message = session.mode == .session ? "Sesión programada." : "Aviso programado."
        } catch { report(error) }
    }

    func updateSessionProgress() async {
        guard state.session != nil && !busy else { return }
        await refresh()
    }

    func cancel() async {
        guard !busy, let session = state.session else { return }
        busy = true
        defer { busy = false }
        do {
            try await retire(session)
            await readSystemState()
            HapticManager.success()
            message = "Programación cancelada."
        } catch { report(error) }
    }

    private func retire(_ session: SessionRecord) async throws {
        var marked = session
        marked.phase = .cancelling
        var next = state
        next.session = marked
        // A failed disk write must not prevent best-effort cancellation at the OS.
        do { try persist(next) } catch {
            try await notifications.remove(session.requestIDs)
            throw error
        }
        let pendingBefore = Set(await notifications.pendingIdentifiers())
        try await notifications.remove(session.requestIDs)
        let observed = await notifications.observed()
        let sessionIDs = Set(session.requestIDs)
        for index in next.history.indices {
            let entry = next.history[index]
            guard sessionIDs.contains(entry.id) else { continue }
            if observed.contains(entry.id) {
                next.history[index].status = .observed
            } else if entry.status == .scheduled {
                if pendingBefore.contains(entry.id) && entry.date > .now {
                    next.history[index].status = .cancelled
                } else {
                    next.history[index].status = entry.date <= .now ? .elapsed : .unavailable
                }
            }
        }
        next.session = nil
        try persist(next)
    }

    func reset() async {
        guard !busy else { return }
        busy = true
        defer { busy = false }
        do {
            if let session = state.session { try await retire(session) }
            let prefix = NotificationScheduler.sessionPrefix
            let owned = await notifications.pendingIdentifiers().filter {
                $0.hasPrefix(prefix) || $0.hasPrefix(Self.testPrefix)
            }
            try await notifications.remove(owned)
            notifications.removeObserved()
            try persist(LocalState())
            loadFailed = false
            sounds.stop()
            images.clearCache()
            try storage.clearMedia()
            availableSounds = sounds.library()
            for key in [SettingsManager.appearance, SettingsManager.platform, SettingsManager.haptics, SettingsManager.previewDark] {
                UserDefaults.standard.removeObject(forKey: key)
            }
            await readSystemState()
            message = "Datos locales restablecidos."
        } catch { report(error) }
    }

    func archive(_ selected: [NotificationTemplate]? = nil) throws -> TemplateDocument {
        let selection = selected ?? state.templates
        var imageFiles = [String: Data]()
        var soundFiles = [String: Data]()
        var total = 0
        for template in selection {
            if let asset = template.imageAsset, imageFiles[asset.filename] == nil {
                let data = try Data(contentsOf: images.assetURL(asset))
                total += data.count
                guard total <= 34 * 1024 * 1024 else { throw archiveSizeError }
                imageFiles[asset.filename] = data
            }
            if let asset = template.sound.asset, soundFiles[asset.filename] == nil {
                let data = try Data(contentsOf: sounds.assetURL(asset))
                total += data.count
                guard total <= 34 * 1024 * 1024 else { throw archiveSizeError }
                soundFiles[asset.filename] = data
            }
        }
        let backup = TemplateArchive(version: 1, templates: selection, images: imageFiles, sounds: soundFiles,
                                     defaultSession: selected == nil ? state.configuration : nil)
        let data = try JSONEncoder().encode(backup)
        guard data.count <= TemplateArchive.maxBytes else { throw archiveSizeError }
        return TemplateDocument(data: data)
    }

    private var archiveSizeError: DemoError {
        .invalid("La copia es demasiado grande. Exporta las plantillas en grupos más pequeños.")
    }

    func importArchive(_ url: URL) async {
        guard !busy && !loadFailed else { return }
        busy = true
        defer { busy = false }
        var copiedImages = [String: LocalAsset]()
        var copiedSounds = [String: LocalAsset]()
        do {
            let backup = try await Task.detached(priority: .userInitiated) {
                try TemplateArchive.decode(PersistenceManager.readExternal(url, maxBytes: TemplateArchive.maxBytes))
            }.value
            guard state.templates.count + backup.templates.count <= TemplateManager.maxTemplates else {
                throw DemoError.invalid("Libera espacio en Plantillas antes de importar esta copia.")
            }
            var next = state
            var translatedIDs = [UUID: UUID]()
            for original in backup.templates {
                var copy = TemplateManager.duplicate(original, named: original.name)
                copy.favorite = original.favorite
                if let asset = original.imageAsset, let data = backup.images[asset.filename] {
                    if copiedImages[asset.filename] == nil {
                        copiedImages[asset.filename] = try images.store(data, name: asset.name)
                    }
                    copy.imageAsset = copiedImages[asset.filename]
                }
                if let asset = original.sound.asset, let data = backup.sounds[asset.filename] {
                    if copiedSounds[asset.filename] == nil {
                        let temp = FileManager.default.temporaryDirectory
                            .appendingPathComponent(UUID().uuidString).appendingPathExtension("caf")
                        defer { try? FileManager.default.removeItem(at: temp) }
                        try data.write(to: temp, options: .atomic)
                        copiedSounds[asset.filename] = try await sounds.importSound(from: temp, name: asset.name)
                    }
                    copy.sound.asset = copiedSounds[asset.filename]
                }
                translatedIDs[original.id] = copy.id
                try TemplateManager.save(copy, in: &next)
            }
            if var config = backup.defaultSession {
                config.shopifyTemplate = translatedIDs[config.templateID(for: .shopify)]
                config.stripeTemplate = translatedIDs[config.templateID(for: .stripe)]
                config.revolutTemplate = translatedIDs[config.templateID(for: .revolut)]
                config.santanderTemplate = translatedIDs[config.templateID(for: .santander)]
                next.configuration = config
            }
            try persist(next)
            availableSounds = sounds.library()
            message = "Plantillas importadas."
        } catch {
            copiedImages.values.forEach { images.remove($0) }
            copiedSounds.values.forEach { sounds.remove($0) }
            report(error)
        }
    }
}
