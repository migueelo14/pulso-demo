import SwiftUI
import UIKit

struct CropSource: Identifiable {
    let id = UUID()
    let image: UIImage
    let name: String
}

struct ImageCropView: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(AppModel.self) private var model
    @State private var zoom: Double = 1
    @State private var horizontal: Double = 0.5
    @State private var vertical: Double = 0.5
    @State private var dragOrigin: CGPoint?
    @State private var pixels = 512
    let source: CropSource
    let onSave: (LocalAsset) -> Void

    private var crop: CGRect {
        let size = source.image.size
        let side = max(1, floor(min(size.width, size.height) / zoom))
        return CGRect(x: floor((size.width - side) * horizontal),
                      y: floor((size.height - side) * vertical),
                      width: side, height: side)
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 18) {
                    GeometryReader { proxy in
                        let side = proxy.size.width
                        let ratio = side / crop.width
                        let size = source.image.size
                        Image(uiImage: source.image)
                            .resizable()
                            .frame(width: size.width * ratio, height: size.height * ratio)
                            .position(x: (size.width / 2 - crop.minX) * ratio,
                                      y: (size.height / 2 - crop.minY) * ratio)
                            .frame(width: side, height: side)
                            .clipped()
                            .contentShape(Rectangle())
                            .gesture(DragGesture().onChanged { gesture in
                                let origin = dragOrigin ?? CGPoint(x: horizontal, y: vertical)
                                dragOrigin = origin
                                let dx = max(1, (size.width - crop.width) * ratio)
                                let dy = max(1, (size.height - crop.height) * ratio)
                                horizontal = min(1, max(0, origin.x - gesture.translation.width / dx))
                                vertical = min(1, max(0, origin.y - gesture.translation.height / dy))
                            }.onEnded { _ in dragOrigin = nil })
                            .accessibilityLabel("Encuadre de la imagen")
                    }
                    .aspectRatio(1, contentMode: .fit)
                    .clipShape(RoundedRectangle(cornerRadius: 16))

                    VStack(alignment: .leading) {
                        Text("Zoom").font(.subheadline)
                        Slider(value: $zoom, in: 1...4) { Text("Zoom") }
                        Text("Posición horizontal").font(.subheadline)
                        Slider(value: $horizontal, in: 0...1) { Text("Posición horizontal") }
                        Text("Posición vertical").font(.subheadline)
                        Slider(value: $vertical, in: 0...1) { Text("Posición vertical") }
                    }
                    Picker("Tamaño del archivo", selection: $pixels) {
                        ForEach([256, 512, 768], id: \.self) { Text("\($0) px").tag($0) }
                    }
                    .pickerStyle(.segmented)
                }
                .padding()
                .frame(maxWidth: 480)
                .frame(maxWidth: .infinity)
            }
            .navigationTitle("Recortar imagen")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancelar") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Usar imagen") {
                        do {
                            let data = try ImageManager.normalizedJPEG(source.image, crop: crop, pixels: pixels)
                            let asset = try model.images.store(data, name: source.name)
                            onSave(asset)
                            dismiss()
                        } catch { model.report(error) }
                    }
                }
            }
        }
    }
}
