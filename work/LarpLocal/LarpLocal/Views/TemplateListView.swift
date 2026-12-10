import SwiftUI

struct TemplateListView: View {
    @Environment(AppModel.self) private var model
    @State private var selected: NotificationTemplate?
    @State private var deleting: NotificationTemplate?
    @State private var favorites = false
    @State private var query = ""
    @State private var document: TemplateDocument?
    @State private var exporting = false

    private var shown: [NotificationTemplate] {
        model.state.templates.filter { template in
            (!favorites || template.favorite)
                && (query.isEmpty || template.name.localizedCaseInsensitiveContains(query)
                    || template.platform.rawValue.localizedCaseInsensitiveContains(query))
        }
    }

    var body: some View {
        List {
            Section {
                Toggle("Solo favoritas", isOn: $favorites)
            }
            if shown.isEmpty {
                ContentUnavailableView("Sin plantillas", systemImage: favorites ? "star" : "magnifyingglass",
                                       description: Text("Cambia el filtro o crea una plantilla."))
            }
            ForEach(NotificationPlatform.allCases) { platform in
                let templates = shown.filter { $0.platform == platform }
                if !templates.isEmpty {
                    Section(platform.rawValue) { ForEach(templates) { row($0) } }
                }
            }
        }
        .navigationTitle("Plantillas")
        .searchable(text: $query, prompt: "Buscar plantillas")
        .toolbar {
            Menu {
                ForEach(NotificationPlatform.allCases) { platform in
                    Button(platform.rawValue, systemImage: platform.symbol) {
                        selected = TemplateManager.duplicate(.standard(platform), named: "Nueva de \(platform.rawValue)")
                    }
                }
            } label: { Label("Crear plantilla", systemImage: "plus") }
                .accessibilityIdentifier("newTemplate")
                .disabled(model.loadFailed)
        }
        .sheet(item: $selected) { template in
            NavigationStack { NotificationEditorView(template: template) }
        }
        .confirmationDialog("¿Eliminar la plantilla?", isPresented: Binding(
            get: { deleting != nil }, set: { if !$0 { deleting = nil } }
        ), titleVisibility: .visible) {
            Button("Eliminar plantilla", role: .destructive) {
                if let template = deleting { model.delete(template) }
                deleting = nil
            }
        }
        .fileExporter(isPresented: $exporting, document: document, contentType: .json, defaultFilename: "Pulso-Plantilla") {
            if case .failure(let error) = $0 { model.report(error) }
            document = nil
        }
    }

    private func row(_ template: NotificationTemplate) -> some View {
        Button {
            selected = template
        } label: {
            HStack(spacing: 12) {
                Image(systemName: template.platform.symbol)
                    .font(.title3).foregroundStyle(ThemeManager.tint)
                    .frame(width: 30)
                    .accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 3) {
                    Text(template.name).foregroundStyle(.primary)
                    Text(template.isWorkspace ? "Base de \(template.platform.rawValue)" : template.title)
                        .font(.footnote).foregroundStyle(.secondary)
                }
                Spacer()
                if template.favorite {
                    Image(systemName: "star.fill").foregroundStyle(ThemeManager.tint)
                        .accessibilityLabel("Favorita")
                }
            }
            .frame(minHeight: 44)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .swipeActions(edge: .leading) {
            Button { model.favorite(template) } label: {
                Label(template.favorite ? "Quitar favorita" : "Favorita", systemImage: "star")
            }
            .tint(ThemeManager.tint)
        }
        .swipeActions {
            if !template.isWorkspace {
                Button(role: .destructive) { deleting = template } label: { Label("Eliminar", systemImage: "trash") }
            }
        }
        .contextMenu {
            Button("Editar o renombrar", systemImage: "pencil") { selected = template }
            Button("Duplicar", systemImage: "plus.square.on.square") {
                selected = TemplateManager.duplicate(template, named: "Copia de \(template.name)")
            }
            Button(template.favorite ? "Quitar de favoritas" : "Marcar favorita", systemImage: "star") {
                model.favorite(template)
            }
            Button("Exportar", systemImage: "square.and.arrow.up") {
                do {
                    document = try model.archive([template])
                    exporting = true
                } catch { model.report(error) }
            }
            if !template.isWorkspace {
                Button("Eliminar", systemImage: "trash", role: .destructive) { deleting = template }
            }
        }
    }
}
