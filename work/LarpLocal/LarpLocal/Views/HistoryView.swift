import SwiftUI

struct HistoryView: View {
    @Environment(AppModel.self) private var model
    @State private var confirmClear = false

    var body: some View {
        List {
            if model.state.history.isEmpty {
                ContentUnavailableView("Sin actividad", systemImage: "clock",
                                       description: Text("Las pruebas y los avisos programados aparecerán aquí."))
            }
            ForEach(model.state.history) { item in
                VStack(alignment: .leading, spacing: 5) {
                    Text(item.title).font(.headline)
                    Text("\(item.platform.rawValue) · \(item.amount)").font(.subheadline)
                    Text(item.status.rawValue)
                        .foregroundStyle(item.status == .scheduled ? ThemeManager.tint : Color.secondary)
                        .font(.footnote)
                    Text(item.date, format: .dateTime.day().month().hour().minute().second())
                        .font(.caption).foregroundStyle(.secondary).monospacedDigit()
                }
                .padding(.vertical, 5)
                .accessibilityElement(children: .combine)
            }
        }
        .navigationTitle("Historial")
        .task { await model.refresh() }
        .refreshable { await model.refresh() }
        .toolbar {
            Button("Limpiar") { confirmClear = true }
                .disabled(!model.state.history.contains { $0.status != .scheduled })
        }
        .confirmationDialog("¿Limpiar la actividad pasada?", isPresented: $confirmClear, titleVisibility: .visible) {
            Button("Limpiar actividad pasada", role: .destructive) { model.clearHistory() }
        }
    }
}
