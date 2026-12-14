import PhotosUI
import SwiftUI
import UniformTypeIdentifiers

struct NotificationEditorView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State private var draft: NotificationTemplate
    @State private var photo: PhotosPickerItem?
    @State private var crop: CropSource?
    @State private var importKind = ImportKind.image
    @State private var importer = false
    @State private var readingPhoto = false
    @State private var newImages = [LocalAsset]()
    @State private var saved = false
    @State private var editorError: String?
    var onSave: ((NotificationTemplate) -> Void)?

    private enum ImportKind { case image, audio }

    init(template: NotificationTemplate, onSave: ((NotificationTemplate) -> Void)? = nil) {
        _draft = State(initialValue: template)
        self.onSave = onSave
    }

    var body: some View {
        Form {
            Section {
                NotificationPreviewView(template: draft)
                    .listRowInsets(EdgeInsets(top: 8, leading: 12, bottom: 10, trailing: 12))
            }
            Section("Contenido") {
                TextField("Nombre de la plantilla", text: $draft.name)
                TextField("Título", text: $draft.title).accessibilityIdentifier("editorTitle")
                TextField(draft.platform == .shopify ? "Subtítulo" : "Información adicional", text: $draft.subtitle)
                TextField("Descripción", text: $draft.body, axis: .vertical).lineLimit(2...5)
                platformFields
            }
            Section("Importe y moneda") { MoneyFields(amount: $draft.amount) }
            Section("Imagen adjunta") { imageFields }
            Section("Sonido") {
                SoundFields(sound: $draft.sound) {
                    importKind = .audio
                    importer = true
                }
            }
            Section {
                Button("Restaurar valores de muestra") {
                    let defaults = NotificationTemplate.standard(draft.platform)
                    var replacement = defaults
                    replacement.id = draft.id
                    replacement.favorite = draft.favorite
                    if !draft.isWorkspace { replacement.name = draft.name }
                    draft = replacement
                }
            }
        }
        .navigationTitle("Editar plantilla")
        .navigationBarTitleDisplayMode(.inline)
        .scrollDismissesKeyboard(.interactively)
        .toolbar {
            ToolbarItem(placement: .cancellationAction) { Button("Cancelar") { dismiss() } }
            ToolbarItem(placement: .confirmationAction) {
                Button("Guardar") {
                    do {
                        try model.save(draft)
                        saved = true
                        onSave?(draft)
                        dismiss()
                    } catch { editorError = error.localizedDescription }
                }
                .accessibilityIdentifier("saveTemplate")
                .disabled(model.busy || readingPhoto)
            }
        }
        .fileImporter(isPresented: $importer, allowedContentTypes: importKind == .audio ? [.audio] : [.png, .jpeg]) { result in
            switch result {
            case .success(let url):
                if importKind == .audio {
                    Task {
                        if let asset = await model.importSound(url) {
                            draft.sound = SoundChoice(kind: .imported, asset: asset)
                        }
                    }
                } else {
                    readImage(url)
                }
            case .failure(let error): editorError = error.localizedDescription
            }
        }
        .task(id: photo) {
            guard let selection = photo else { return }
            readingPhoto = true
            defer { readingPhoto = false; photo = nil }
            do {
                guard let data = try await selection.loadTransferable(type: Data.self) else {
                    throw DemoError.invalid("No se pudo leer la foto.")
                }
                try Task.checkCancellation()
                crop = CropSource(image: try ImageManager.downsample(data), name: "Foto importada")
            } catch is CancellationError {} catch { editorError = error.localizedDescription }
        }
        .sheet(item: $crop) { source in
            ImageCropView(source: source) { asset in
                newImages.append(asset)
                draft.image = .imported
                draft.imageAsset = asset
            }
        }
        .alert("Editar plantilla", isPresented: Binding(get: { editorError != nil }, set: {
            if !$0 { editorError = nil }
        })) {
            Button("Aceptar", role: .cancel) {}
        } message: { Text(editorError ?? "") }
        .onDisappear {
            for asset in newImages where !saved || draft.imageAsset != asset {
                model.images.remove(asset)
            }
        }
    }

    // El pedido solo existe en Shopify; Stripe, Revolut y Santander se definen
    // por concepto, sin campos de tienda, pedido ni artículos.
    @ViewBuilder private var platformFields: some View {
        switch draft.platform {
        case .shopify:
            TextField("Tienda", text: $draft.store)
            TextField("Pedido", text: $draft.order)
            Toggle("Pedido incremental", isOn: $draft.incrementalOrder)
                .accessibilityIdentifier("incrementalOrder")
            Text("Suma 1 al pedido en cada aviso")
                .font(.caption)
                .foregroundStyle(.secondary)
            IntegerField(label: "Artículos", value: $draft.itemCount)
        case .stripe, .revolut, .santander:
            TextField("Concepto", text: $draft.concept)
        }
    }

    private var imageFields: some View {
        Group {
            Picker("Ilustración", selection: Binding(get: { draft.image }, set: { value in
                draft.image = value
                if value != .imported { draft.imageAsset = nil }
            })) {
                ForEach(TemplateImage.allCases.filter { $0 != .imported || draft.imageAsset != nil }) {
                    Text($0 == .imported ? draft.imageAsset?.name ?? $0.rawValue : $0.rawValue).tag($0)
                }
            }
            PhotosPicker(selection: $photo, matching: .images, photoLibrary: .shared()) {
                Label("Elegir de Fotos", systemImage: "photo.on.rectangle")
            }
            .disabled(readingPhoto)
            Button {
                importKind = .image
                importer = true
            } label: { Label("Importar PNG o JPEG", systemImage: "folder") }
            if readingPhoto { ProgressView("Abriendo foto…") }
        }
    }

    private func readImage(_ url: URL) {
        do {
            guard ImageManager.importableExtensions.contains(url.pathExtension.lowercased()) else {
                throw DemoError.invalid("Selecciona un archivo PNG o JPEG.")
            }
            let data = try PersistenceManager.readExternal(url, maxBytes: ImageManager.inputLimit)
            let name = url.deletingPathExtension().lastPathComponent
            crop = CropSource(image: try ImageManager.downsample(data), name: name.isEmpty ? "Imagen importada" : name)
        } catch { editorError = error.localizedDescription }
    }
}
