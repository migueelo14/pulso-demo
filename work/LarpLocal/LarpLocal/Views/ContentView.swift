import SwiftUI

struct ContentView: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        @Bindable var model = model
        TabView {
            NavigationStack { HomeView() }
                .tabItem { Label("Inicio", systemImage: "bell") }
            NavigationStack { TemplateListView() }
                .tabItem { Label("Plantillas", systemImage: "square.on.square") }
            NavigationStack { HistoryView() }
                .tabItem { Label("Historial", systemImage: "clock") }
            NavigationStack { SettingsView() }
                .tabItem { Label("Ajustes", systemImage: "gearshape") }
        }
        .tint(ThemeManager.tint)
        .alert("Pulso Demo", isPresented: Binding(
            get: { model.error != nil || model.message != nil },
            set: { showing in
                if !showing { model.error = nil; model.message = nil }
            }
        )) {
            Button("Aceptar", role: .cancel) {}
        } message: {
            Text(model.error ?? model.message ?? "")
        }
    }
}
