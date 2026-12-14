import SwiftUI

struct SessionControlView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State private var configuration = SessionConfiguration()
    @State private var showingActive = false
    @State private var customDuration = false
    @State private var editingTemplate: NotificationTemplate?
    let platform: NotificationPlatform

    private let presets = [1, 5, 10, 15, 30]
    private var platforms: [NotificationPlatform] {
        configuration.mode == .session && configuration.target == .mixed ? NotificationPlatform.allCases : [platform]
    }

    var body: some View {
        Form {
            Section("Programación") {
                Picker("Modo", selection: $configuration.mode) {
                    ForEach(SessionMode.allCases) { Text($0.rawValue).tag($0) }
                }
                .pickerStyle(.segmented)
                if configuration.mode == .session { sessionFields }
                else { delayFields }
            }
            ForEach(platforms) { current in
                Section(current.rawValue) { templateFields(for: current) }
            }
            Section {
                if model.state.session != nil {
                    Button { showingActive = true } label: { Label("Ver programación activa", systemImage: "timer") }
                } else {
                    Button {
                        Task {
                            await model.start(configuration, platform: platform)
                            showingActive = model.state.session?.phase == .scheduled
                        }
                    } label: {
                        Label(configuration.mode == .session ? "Iniciar sesión" : "Programar aviso",
                              systemImage: "calendar.badge.plus")
                    }
                    .disabled(model.busy || model.loadFailed)
                    .accessibilityIdentifier("startSchedule")
                }
                if model.busy { ProgressView("Consultando iOS…") }
            } footer: {
                Text("Espacios disponibles en Pulso Demo: \(model.remainingSlots).")
            }
        }
        .navigationTitle("Programar")
        .navigationBarTitleDisplayMode(.inline)
        .scrollDismissesKeyboard(.interactively)
        .onAppear {
            configuration = model.state.configuration
            customDuration = !presets.contains(configuration.durationMinutes)
        }
        .toolbar {
            Button("Guardar ajustes") {
                model.saveConfiguration(configuration)
                if model.error == nil { dismiss() }
            }
            .disabled(model.busy || model.loadFailed)
        }
        .navigationDestination(isPresented: $showingActive) { ActiveSessionView() }
        .sheet(item: $editingTemplate) { template in
            NavigationStack { NotificationEditorView(template: template) }
        }
    }

    @ViewBuilder private var sessionFields: some View {
        Picker("Plataformas", selection: $configuration.target) {
            ForEach(SessionTarget.allCases) { Text($0.label).tag($0) }
        }
        Picker("Duración", selection: Binding(
            get: { customDuration ? 0 : configuration.durationMinutes },
            set: {
                customDuration = $0 == 0
                configuration.durationMinutes = customDuration ? 20 : $0
            }
        )) {
            ForEach(presets, id: \.self) { Text("\($0) min").tag($0) }
            Text("Personalizada").tag(0)
        }
        if customDuration {
            IntegerField(label: "Duración en minutos", value: $configuration.durationMinutes)
        }
        IntegerField(label: "Número de avisos", value: $configuration.count)
        IntegerField(label: "Retraso inicial (s)", value: $configuration.delaySeconds)
        Picker("Intervalo", selection: $configuration.cadence) {
            ForEach(SessionCadence.allCases) { Text($0.rawValue).tag($0) }
        }
        if configuration.cadence == .fixed {
            IntegerField(label: "Cada (s)", value: $configuration.fixedSeconds)
        } else {
            IntegerField(label: "Mínimo (s)", value: $configuration.minimumSeconds)
            IntegerField(label: "Máximo (s)", value: $configuration.maximumSeconds)
        }
    }

    @ViewBuilder private var delayFields: some View {
        Picker("Inicio", selection: $configuration.delayStyle) {
            ForEach(DelayStyle.allCases) { Text($0.rawValue).tag($0) }
        }
        if configuration.delayStyle == .interval {
            IntegerField(label: "Retraso (s)", value: $configuration.delaySeconds)
        } else {
            DatePicker("Fecha y hora", selection: Binding(
                get: { configuration.calendarDate ?? Date.now.addingTimeInterval(300) },
                set: { configuration.calendarDate = $0 }
            ), in: Date.now...Date.now.addingTimeInterval(30 * 86_400), displayedComponents: [.date, .hourAndMinute])
            .onAppear {
                if (configuration.calendarDate ?? .distantPast) < .now {
                    configuration.calendarDate = .now.addingTimeInterval(300)
                }
            }
        }
    }

    private func templateFields(for current: NotificationPlatform) -> some View {
        let options = model.templates(for: current)
        let selected = options.first { $0.id == configuration.templateID(for: current) }
            ?? model.workspace(current)
        return Group {
            Picker("Plantilla", selection: Binding(
                get: { selected.id },
                set: { id in
                    switch current {
                    case .shopify: configuration.shopifyTemplate = id
                    case .stripe: configuration.stripeTemplate = id
                    case .revolut: configuration.revolutTemplate = id
                    case .santander: configuration.santanderTemplate = id
                    }
                }
            )) {
                ForEach(options) { template in
                    Text(template.isWorkspace ? "\(template.name) · Base" : template.name).tag(template.id)
                }
            }
            LabeledContent("Importe", value: selected.amount.mode.rawValue)
            LabeledContent("Sonido", value: selected.sound.asset?.name ?? selected.sound.kind.rawValue)
            Button { editingTemplate = selected } label: { Label("Editar importe y sonido", systemImage: "slider.horizontal.3") }
        }
    }
}

struct ActiveSessionView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.scenePhase) private var scenePhase
    @State private var confirmCancel = false

    var body: some View {
        List {
            if let session = model.state.session {
                TimelineView(.periodic(from: .now, by: 1)) { context in
                    let now = context.date
                    let next = session.entries.first { $0.date > now && model.pendingIDs.contains($0.id) }
                    let remaining = max(0, session.end.timeIntervalSince(now))
                    let length = max(1, session.end.timeIntervalSince(session.start))
                    let progress = min(1, max(0, 1 - remaining / length))

                    VStack(alignment: .leading, spacing: 10) {
                        if session.mode == .session {
                            Text(now < session.start ? "Pendiente de inicio" : "Tiempo restante")
                                .font(.subheadline).foregroundStyle(.secondary)
                            Text(Duration.seconds(Int(remaining.rounded(.up))).formatted(.time(pattern: .hourMinuteSecond)))
                                .font(.system(.largeTitle, design: .rounded).weight(.medium))
                                .monospacedDigit()
                                .accessibilityLabel("Tiempo hasta el final de la sesión")
                            ProgressView(value: progress).accessibilityLabel("Progreso de la sesión")
                        }
                        LabeledContent("Avisos programados", value: String(session.entries.count))
                        LabeledContent("Aún pendientes", value: String(session.requestIDs.filter { model.pendingIDs.contains($0) }.count))
                        LabeledContent("Inicio") { Text(session.start, format: .dateTime.hour().minute().second()) }
                        LabeledContent("Final") { Text(session.end, format: .dateTime.hour().minute().second()) }
                        LabeledContent("Siguiente") {
                            if let next { Text(next.date, format: .dateTime.hour().minute().second()) }
                            else { Text("Sin hora pendiente") }
                        }
                    }
                    .padding(.vertical, 8)
                }
                Section {
                    Button("Cancelar programación", role: .destructive) { confirmCancel = true }
                        .disabled(model.busy)
                }
            } else {
                ContentUnavailableView("Sin avisos pendientes", systemImage: "bell.slash",
                                       description: Text("Puedes consultar el registro en Historial."))
            }
        }
        .navigationTitle("Programación activa")
        .navigationBarTitleDisplayMode(.inline)
        .confirmationDialog("¿Cancelar los avisos pendientes?", isPresented: $confirmCancel, titleVisibility: .visible) {
            Button("Cancelar programación", role: .destructive) { Task { await model.cancel() } }
        }
        .task(id: scenePhase) {
            guard scenePhase == .active else { return }
            while !Task.isCancelled && model.state.session != nil {
                await model.updateSessionProgress()
                do { try await Task.sleep(for: .seconds(4)) } catch { break }
            }
        }
    }
}
