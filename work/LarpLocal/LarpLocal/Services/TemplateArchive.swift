import Foundation
import SwiftUI
import UniformTypeIdentifiers

struct TemplateDocument: FileDocument {
    static let readableContentTypes: [UTType] = [.json]
    var data: Data

    init(data: Data) { self.data = data }

    init(configuration: ReadConfiguration) throws {
        guard let contents = configuration.file.regularFileContents else {
            throw DemoError.invalid("Selecciona un archivo JSON de Pulso Demo.")
        }
        data = contents
    }

    func fileWrapper(configuration: WriteConfiguration) throws -> FileWrapper {
        FileWrapper(regularFileWithContents: data)
    }
}

struct TemplateArchive: Codable, Sendable {
    static let maxBytes = 48 * 1024 * 1024
    let version: Int
    let templates: [NotificationTemplate]
    let images: [String: Data]
    let sounds: [String: Data]
    let defaultSession: SessionConfiguration?

    static func decode(_ data: Data) throws -> Self {
        guard (1...maxBytes).contains(data.count) else {
            throw DemoError.invalid("El archivo de configuración supera el límite de 48 MB.")
        }
        let archive = try JSONDecoder().decode(Self.self, from: data)
        guard archive.version == 1, (1...TemplateManager.maxTemplates).contains(archive.templates.count),
              Set(archive.templates.map(\.id)).count == archive.templates.count else {
            throw DemoError.invalid("Selecciona una configuración de Pulso Demo válida.")
        }
        try archive.templates.forEach { try $0.validate() }
        let imageIDs = Set(archive.templates.compactMap { $0.imageAsset?.filename })
        let soundIDs = Set(archive.templates.compactMap { $0.sound.asset?.filename })
        guard Set(archive.images.keys) == imageIDs, Set(archive.sounds.keys) == soundIDs else {
            throw DemoError.invalid("La configuración contiene referencias incompletas.")
        }
        return archive
    }
}
