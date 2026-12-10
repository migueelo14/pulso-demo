import Foundation
import ImageIO
import UIKit

@MainActor
final class ImageManager {
    static let inputLimit = 25 * 1024 * 1024
    static let importableExtensions = ["jpg", "jpeg", "png"]
    private let storage: PersistenceManager
    private let cache = NSCache<NSString, UIImage>()

    init(storage: PersistenceManager) {
        self.storage = storage
        cache.totalCostLimit = 12 * 1024 * 1024
    }

    static func downsample(_ data: Data, limit: Int = 1_600) throws -> UIImage {
        guard data.count <= inputLimit,
              let source = CGImageSourceCreateWithData(data as CFData, nil),
              let image = CGImageSourceCreateThumbnailAtIndex(source, 0, [
                kCGImageSourceCreateThumbnailFromImageAlways: true,
                kCGImageSourceCreateThumbnailWithTransform: true,
                kCGImageSourceThumbnailMaxPixelSize: limit,
                kCGImageSourceShouldCacheImmediately: true
              ] as CFDictionary) else {
            throw DemoError.invalid("El archivo no contiene una imagen que iOS pueda abrir.")
        }
        return UIImage(cgImage: image)
    }

    static func normalizedJPEG(_ image: UIImage, crop: CGRect, pixels: Int) throws -> Data {
        guard [256, 512, 768].contains(pixels),
              let cgImage = image.cgImage, let square = cgImage.cropping(to: crop.integral) else {
            throw DemoError.invalid("No se pudo recortar la imagen.")
        }
        let size = CGSize(width: CGFloat(pixels), height: CGFloat(pixels))
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        return UIGraphicsImageRenderer(size: size, format: format).jpegData(withCompressionQuality: 0.88) { context in
            UIColor.black.setFill()
            context.fill(CGRect(origin: .zero, size: size))
            UIImage(cgImage: square).draw(in: CGRect(origin: .zero, size: size))
        }
    }

    func store(_ data: Data, name: String) throws -> LocalAsset {
        let image = try Self.downsample(data, limit: 768)
        guard let normalized = image.jpegData(compressionQuality: 0.9) else {
            throw DemoError.invalid("No se pudo guardar la imagen en JPEG.")
        }
        try PersistenceManager.prepare(storage.images)
        let label = name.trimmingCharacters(in: .whitespacesAndNewlines)
        let asset = LocalAsset(filename: UUID().uuidString + ".jpg",
                               name: label.isEmpty ? "Imagen importada" : String(label.prefix(80)))
        try normalized.write(to: storage.images.appendingPathComponent(asset.filename), options: .atomic)
        return asset
    }

    func remove(_ asset: LocalAsset) {
        guard asset.isValid(extension: "jpg") else { return }
        cache.removeObject(forKey: asset.filename as NSString)
        try? FileManager.default.removeItem(at: storage.images.appendingPathComponent(asset.filename))
    }

    func assetURL(_ asset: LocalAsset) throws -> URL {
        guard asset.isValid(extension: "jpg") else { throw DemoError.missingAsset }
        let url = storage.images.appendingPathComponent(asset.filename)
        guard FileManager.default.fileExists(atPath: url.path) else { throw DemoError.missingAsset }
        return url
    }

    func source(for template: NotificationTemplate) throws -> URL? {
        if template.image == .imported, let asset = template.imageAsset { return try assetURL(asset) }
        guard let artwork = template.bundledArtwork else { return nil }
        guard let url = Bundle.main.url(forResource: artwork, withExtension: "png") else {
            throw DemoError.missingAsset
        }
        return url
    }

    func preview(for template: NotificationTemplate) -> UIImage? {
        guard let url = try? source(for: template) else { return nil }
        let key = url.path as NSString
        if let existing = cache.object(forKey: key) { return existing }
        guard let result = UIImage(contentsOfFile: url.path) else { return nil }
        cache.setObject(result, forKey: key, cost: Int(result.size.width * result.size.height * 4))
        return result
    }

    func clearCache() {
        cache.removeAllObjects()
    }
}
