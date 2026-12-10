import AVFoundation
import Foundation
import UserNotifications

@MainActor
final class SoundManager {
    nonisolated static let maxBytes = 30 * 1024 * 1024
    private let storage: PersistenceManager
    private var player: AVAudioPlayer?

    init(storage: PersistenceManager) {
        self.storage = storage
    }

    func library() -> [LocalAsset] {
        let entries = (try? FileManager.default.contentsOfDirectory(at: storage.sounds, includingPropertiesForKeys: nil)) ?? []
        return entries.compactMap { url -> LocalAsset? in
            guard url.pathExtension == "caf" else { return nil }
            let metadata = url.deletingPathExtension().appendingPathExtension("json")
            guard let data = try? Data(contentsOf: metadata),
                  let asset = try? JSONDecoder().decode(LocalAsset.self, from: data),
                  asset.filename == url.lastPathComponent, asset.isValid(extension: "caf") else { return nil }
            return asset
        }.sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending }
    }

    func assetURL(_ asset: LocalAsset) throws -> URL {
        guard asset.isValid(extension: "caf") else { throw DemoError.missingAsset }
        let url = storage.sounds.appendingPathComponent(asset.filename)
        guard FileManager.default.fileExists(atPath: url.path) else { throw DemoError.missingAsset }
        return url
    }

    func importSound(from url: URL, name: String? = nil) async throws -> LocalAsset {
        let directory = storage.sounds
        let label = (name ?? url.deletingPathExtension().lastPathComponent)
            .trimmingCharacters(in: .whitespacesAndNewlines)
        let asset = LocalAsset(filename: UUID().uuidString + ".caf",
                               name: label.isEmpty ? "Sonido importado" : String(label.prefix(80)))
        try await Task.detached(priority: .userInitiated) {
            let accessed = url.startAccessingSecurityScopedResource()
            defer { if accessed { url.stopAccessingSecurityScopedResource() } }
            try Self.convert(url: url, into: directory, asset: asset)
        }.value
        return asset
    }

    // Decode using AVFoundation and write linear PCM, a notification-compatible encoding.
    nonisolated private static func convert(url: URL, into directory: URL, asset: LocalAsset) throws {
        let values = try url.resourceValues(forKeys: [.fileSizeKey, .isRegularFileKey])
        guard values.isRegularFile == true, let size = values.fileSize, (1...maxBytes).contains(size),
              let input = try? AVAudioFile(forReading: url, commonFormat: .pcmFormatInt16, interleaved: true) else {
            throw DemoError.invalid("Elige un audio compatible con iOS de hasta 30 MB.")
        }
        let format = input.processingFormat
        let sampleRate = format.sampleRate
        guard (8_000...96_000).contains(sampleRate), (1...2).contains(format.channelCount),
              input.length > 0, Double(input.length) / sampleRate < 30,
              let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: 8_192) else {
            throw DemoError.invalid("Usa audio mono o estéreo de 8 a 96 kHz y menos de 30 segundos.")
        }
        try PersistenceManager.prepare(directory)
        let destination = directory.appendingPathComponent(asset.filename)
        do {
            let output = try AVAudioFile(forWriting: destination, settings: format.settings,
                                         commonFormat: .pcmFormatInt16, interleaved: true)
            var remaining = input.length
            while remaining > 0 {
                let quantity = AVAudioFrameCount(min(remaining, Int64(buffer.frameCapacity)))
                try input.read(into: buffer, frameCount: quantity)
                guard buffer.frameLength > 0 else {
                    throw DemoError.invalid("El archivo de audio está incompleto.")
                }
                try output.write(from: buffer)
                remaining -= Int64(buffer.frameLength)
            }
            let metadata = destination.deletingPathExtension().appendingPathExtension("json")
            try JSONEncoder().encode(asset).write(to: metadata, options: .atomic)
        } catch {
            try? FileManager.default.removeItem(at: destination)
            throw error
        }
    }

    func remove(_ asset: LocalAsset) {
        guard let file = try? assetURL(asset) else { return }
        try? FileManager.default.removeItem(at: file)
        try? FileManager.default.removeItem(at: file.deletingPathExtension().appendingPathExtension("json"))
    }

    private func localURL(_ choice: SoundChoice) throws -> URL? {
        try choice.validate()
        if let asset = choice.asset { return try assetURL(asset) }
        guard let file = choice.kind.bundledFilename else { return nil }
        guard let url = Bundle.main.url(forResource: file, withExtension: nil) else {
            throw DemoError.missingAsset
        }
        return url
    }

    func notificationSound(_ choice: SoundChoice) throws -> UNNotificationSound? {
        if let url = try localURL(choice) {
            return UNNotificationSound(named: UNNotificationSoundName(rawValue: url.lastPathComponent))
        }
        return choice.kind == .system ? .default : nil
    }

    func preview(_ choice: SoundChoice) throws {
        stop()
        guard let url = try localURL(choice) else { return }
        try AVAudioSession.sharedInstance().setCategory(.ambient, mode: .default)
        let audio = try AVAudioPlayer(contentsOf: url)
        guard audio.play() else { throw DemoError.invalid("No se pudo reproducir el archivo de audio.") }
        player = audio
    }

    func stop() {
        player?.stop()
        player = nil
    }
}
