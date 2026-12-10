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
        version = try container.decode(Int.self, forKey: .version)
        templates = try container.decode([NotificationTemplate].self, forKey: .templates)
        configuration = try container.decode(SessionConfiguration.self, forKey: .configuration)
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
              Set(state.templates.map(\.id)).count == state.templates.count,
              NotificationPlatform.allCases.allSatisfy({ platform in
                  state.templates.contains { $0.id == platform.defaultID && $0.platform == platform }
              }) else {
            throw DemoError.invalid("Los datos locales tienen un formato desconocido.")
        }
        try state.templates.forEach { try $0.validate() }
        Self.migrateLegacyTexts(&state)
        return state
    }

    // Textos de la época en que el aviso se identificaba como demo: el pedido
    // era `DEMO-1042`, el subtítulo repetía la categoría y los títulos del
    // historial llevaban el prefijo `DEMO · `. Se reescriben para que lo
    // guardado se lea como texto real.
    static func migrateLegacyTexts(_ state: inout LocalState) {
        let prefix = "DEMO · "
        for index in state.templates.indices {
            if state.templates[index].order == "DEMO-1042" { state.templates[index].order = "#1042" }
            if state.templates[index].subtitle == "Pedido de tienda" || state.templates[index].subtitle == "Pago de muestra" {
                state.templates[index].subtitle = ""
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
