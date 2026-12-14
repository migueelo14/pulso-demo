import Foundation

struct LocalState: Codable {
    static let currentVersion = 1

    var version = LocalState.currentVersion
    var templates = NotificationPlatform.allCases.map(NotificationTemplate.standard)
    var configuration = SessionConfiguration()
    var session: SessionRecord?
    var history = [NotificationHistoryEntry]()

    init() {}

    private enum CodingKeys: String, CodingKey {
        case version, templates, configuration, session, history
    }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        // decodeIfPresent mantiene la lectura de estados guardados antes de que
        // existieran estas claves: se recuperan con sus valores por defecto.
        version = try container.decodeIfPresent(Int.self, forKey: .version) ?? LocalState.currentVersion
        templates = try container.decodeIfPresent([NotificationTemplate].self, forKey: .templates)
            ?? NotificationPlatform.allCases.map(NotificationTemplate.standard)
        configuration = try container.decodeIfPresent(SessionConfiguration.self, forKey: .configuration)
            ?? SessionConfiguration()
        session = try container.decodeIfPresent(SessionRecord.self, forKey: .session)
        history = try container.decodeIfPresent([NotificationHistoryEntry].self, forKey: .history) ?? []
    }
}

final class PersistenceManager {
    let directory: URL
    let sounds: URL

    init(directory: URL? = nil, sounds: URL? = nil) {
        let home = URL(fileURLWithPath: NSHomeDirectory(), isDirectory: true)
        let library = home.appendingPathComponent("Library", isDirectory: true)
        self.directory = directory ?? library.appendingPathComponent("Application Support/PulsoDemo", isDirectory: true)
        self.sounds = sounds ?? library.appendingPathComponent("Sounds", isDirectory: true)
    }

    var images: URL { directory.appendingPathComponent("Images", isDirectory: true) }
    private var stateURL: URL { directory.appendingPathComponent("state.json") }

    static func prepare(_ directory: URL) throws {
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        var folder = directory
        var flags = URLResourceValues()
        flags.isExcludedFromBackup = true
        try folder.setResourceValues(flags)
    }

    func read() throws -> LocalState {
        guard FileManager.default.fileExists(atPath: stateURL.path) else { return LocalState() }
        var state = try JSONDecoder().decode(LocalState.self, from: Data(contentsOf: stateURL))
        guard state.version == LocalState.currentVersion,
              Set(state.templates.map(\.id)).count == state.templates.count else {
            throw DemoError.invalid("Los datos locales tienen un formato desconocido.")
        }
        // Un estado anterior pudo guardarse sin Revolut o sin Santander. El
        // bucle añade ambas plantillas base sin descartar las del usuario.
        for platform in NotificationPlatform.allCases {
            let hasWorkspace = state.templates.contains { $0.id == platform.defaultID && $0.platform == platform }
            guard !hasWorkspace else { continue }
            guard !state.templates.contains(where: { $0.id == platform.defaultID }) else {
                throw DemoError.invalid("Los datos locales tienen un formato desconocido.")
            }
            state.templates.append(NotificationTemplate.standard(platform))
        }
        try state.templates.forEach { try $0.validate() }
        Self.migrateLegacyTexts(&state)
        return state
    }

    // Textos de la época en que el aviso se identificaba como demo: el pedido
    // era `DEMO-1042`, el subtítulo repetía la categoría y los títulos del
    // historial llevaban el prefijo `DEMO · `. Se reescriben para que lo
    // guardado se lea como texto real. También mapea los sonidos antiguos
    // (.order/.payment) al tono por plataforma (.shopify/.stripe/.revolut/
    // .santander); los importados, del sistema y silenciosos no se tocan.
    static func migrateLegacyTexts(_ state: inout LocalState) {
        let prefix = "DEMO · "
        for index in state.templates.indices {
            if state.templates[index].order == "DEMO-1042" { state.templates[index].order = "#1042" }
            if state.templates[index].subtitle == "Pedido de tienda" || state.templates[index].subtitle == "Pago de muestra" {
                state.templates[index].subtitle = ""
            }
            switch state.templates[index].sound.kind {
            case .order:
                state.templates[index].sound.kind = .shopify
            case .payment:
                state.templates[index].sound.kind = SoundKind.platformKind(for: state.templates[index].platform)
            default:
                break
            }
        }
        for index in state.history.indices where state.history[index].title.hasPrefix(prefix) {
            state.history[index].title = String(state.history[index].title.dropFirst(prefix.count))
        }
    }

    func write(_ state: LocalState) throws {
        try Self.prepare(directory)
        try JSONEncoder().encode(state).write(to: stateURL, options: .atomic)
    }

    static func readExternal(_ url: URL, maxBytes: Int) throws -> Data {
        let access = url.startAccessingSecurityScopedResource()
        defer { if access { url.stopAccessingSecurityScopedResource() } }
        let values = try url.resourceValues(forKeys: [.fileSizeKey, .isRegularFileKey])
        guard values.isRegularFile == true, let size = values.fileSize, (1...maxBytes).contains(size) else {
            throw DemoError.invalid("El archivo está vacío o supera el tamaño permitido.")
        }
        let data = try Data(contentsOf: url)
        guard (1...maxBytes).contains(data.count) else {
            throw DemoError.invalid("El archivo supera el tamaño permitido.")
        }
        return data
    }

    func clearMedia() throws {
        for folder in [images, sounds] {
            guard FileManager.default.fileExists(atPath: folder.path) else { continue }
            for file in try FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil) {
                guard UUID(uuidString: file.deletingPathExtension().lastPathComponent) != nil else { continue }
                try FileManager.default.removeItem(at: file)
            }
        }
    }
}
