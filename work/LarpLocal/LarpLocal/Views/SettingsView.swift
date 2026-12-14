import SwiftUI
import UIKit
import UniformTypeIdentifiers
import UserNotifications

struct SettingsView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.openURL) private var openURL
    @AppStorage(SettingsManager.appearance) private var appearance: AppAppearance = .dark
    @AppStorage(SettingsManager.haptics) private var haptics = true
    @State private var confirmingReset = false
    @State private var importer = false
    @State private var importingSound = false
    @State private var exporter = false
    @State private var document: TemplateDocument?

    var body: some View {
        Form {
            Section("Notificaciones") {
                LabeledContent("Permiso", value: permissionText)
                if model.authorization == .notDetermined {
                    Button("Solicitar permiso") { Task { await model.askPermission() } }.disabled(model.busy)
                }
                Button("Abrir Ajustes de iOS") {
                    if let url = URL(string: UIApplication.openSettingsURLString) { openURL(url) }
                }
                if !model.allowsSound && model.authorization == .authorized {
                    Label("El sonido está desactivado para Pulso Demo en iOS.", systemImage: "speaker.slash")
                        .font(.footnote).foregroundStyle(.secondary)
                }
            }
            Section("Preferencias") {
                Picker("Apariencia", selection: $appearance) {
                    ForEach(AppAppearance.allCases) { Text($0.rawValue).tag($0) }
                }
                .accessibilityIdentifier("appearance")
                Toggle("Respuesta háptica", isOn: $haptics)
            }
            Section("Sonidos") {
                soundButton(.order, asset: nil)
                soundButton(.payment, asset: nil)
                soundButton(.shopify, asset: nil)
                soundButton(.stripe, asset: nil)
                soundButton(.revolut, asset: nil)
                soundButton(.santander, asset: nil)
                soundButton(.system, asset: nil)
                ForEach(model.availableSounds) { asset in soundButton(.imported, asset: asset) }
                Button("Importar sonido", systemImage: "waveform.badge.plus") {
                    importingSound = true
                    importer = true
                }
                Button("Detener muestra", systemImage: "stop.circle") { model.sounds.stop() }
            }
            .disabled(model.busy || model.loadFailed)
            Section("Configuración local") {
                Button("Exportar plantillas y ajustes", systemImage: "square.and.arrow.up") {
                    do {
                        document = try model.archive()
                        exporter = true
                    } catch { model.report(error) }
                }
                .disabled(model.busy || model.loadFailed)
                Button("Importar configuración", systemImage: "square.and.arrow.down") {
                    importingSound = false
                    importer = true
                }
                .disabled(model.busy || model.loadFailed)
                Button("Restablecer datos", role: .destructive) { confirmingReset = true }
                    .disabled(model.busy)
            }
        }
        .navigationTitle("Ajustes")
        .task { await model.refresh() }
        .fileImporter(isPresented: $importer, allowedContentTypes: importingSound ? [.audio] : [.json]) { result in
            switch result {
            case .success(let url):
                Task {
                    if importingSound { _ = await model.importSound(url) }
                    else { await model.importArchive(url) }
                }
            case .failure(let error): model.report(error)
            }
        }
        .fileExporter(isPresented: $exporter, document: document, contentType: .json, defaultFilename: "Pulso-Configuracion") {
            if case .failure(let error) = $0 { model.report(error) }
            document = nil
        }
        .confirmationDialog("¿Restablecer los datos de Pulso Demo?", isPresented: $confirmingReset, titleVisibility: .visible) {
            Button("Restablecer datos", role: .destructive) { Task { await model.reset() } }
        } message: {
            Text("Elimina plantillas, historial y archivos importados. También cancela los avisos pendientes.")
        }
    }

    private var permissionText: String {
        switch model.authorization {
        case .notDetermined: "Sin solicitar"
        case .denied: "Desactivado"
        case .authorized: "Concedido"
        case .provisional: "Provisional"
        case .ephemeral: "Temporal"
        @unknown default: "Consultando"
        }
    }

    private func soundButton(_ kind: SoundKind, asset: LocalAsset?) -> some View {
        Button {
            Task { await model.play(SoundChoice(kind: kind, asset: asset)) }
        } label: {
            Label(asset?.name ?? kind.rawValue, systemImage: "play.circle")
        }
    }
}
