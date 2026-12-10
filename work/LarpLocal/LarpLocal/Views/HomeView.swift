import SwiftUI
import UserNotifications

struct HomeView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.colorScheme) private var scheme
    @AppStorage(SettingsManager.platform) private var platform = NotificationPlatform.shopify
    @State private var draft = NotificationTemplate.standard(.shopify)
    @State private var editor: NotificationTemplate?
    @State private var quickEdit = false
    @State private var showingSchedule = false
    @FocusState private var editing: Bool

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 22) {
                Picker("Plataforma", selection: $platform) {
                    ForEach(NotificationPlatform.allCases) { Text($0.rawValue).tag($0) }
                }
                .pickerStyle(.segmented)
                .accessibilityIdentifier("homePlatform")

                if model.loadFailed {
                    Label("Recupera los datos desde Ajustes.", systemImage: "exclamationmark.triangle")
                        .foregroundStyle(.secondary)
                }

                NotificationPreviewView(template: draft)

                if model.authorization == .denied {
                    Label("Permiso de avisos desactivado. Puedes cambiarlo en Ajustes.", systemImage: "bell.slash")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }

                ViewThatFits(in: .horizontal) {
                    HStack(spacing: 10) { testButton; scheduleButton }
                    VStack(spacing: 10) { testButton; scheduleButton }
                }

                if let session = model.state.session, session.phase == .scheduled {
                    NavigationLink {
                        ActiveSessionView()
                    } label: {
                        HStack(spacing: 12) {
                            Image(systemName: "timer")
                                .foregroundStyle(ThemeManager.tint)
                            VStack(alignment: .leading, spacing: 3) {
                                Text(session.mode == .session ? "Sesión programada" : "Aviso programado")
                                    .font(.headline)
                                Text(session.start, format: .dateTime.day().month().hour().minute().second())
                                    .font(.footnote).foregroundStyle(.secondary)
                            }
                            Spacer()
                            Image(systemName: "chevron.right").font(.footnote.weight(.semibold))
                        }
                        .padding(.vertical, 8)
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                }

                Divider()
                quickEditor
                Button {
                    editing = false
                    editor = draft
                } label: {
                    Label("Editor avanzado", systemImage: "slider.horizontal.3")
                        .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                }
                .accessibilityIdentifier("openEditor")
                .disabled(model.loadFailed)
            }
            .padding(.horizontal, 18)
            .padding(.top, 8)
            .padding(.bottom, 24)
            .frame(maxWidth: 580)
            .frame(maxWidth: .infinity)
        }
        .background(ThemeManager.background(scheme).ignoresSafeArea())
        .navigationTitle("Pulso Demo")
        .scrollDismissesKeyboard(.interactively)
        .onAppear { draft = model.workspace(platform) }
        .onChange(of: platform) { _, selected in draft = model.workspace(selected) }
        .navigationDestination(isPresented: $showingSchedule) {
            SessionControlView(platform: platform)
        }
        .sheet(item: $editor) { selected in
            NavigationStack {
                NotificationEditorView(template: selected) { updated in draft = updated }
            }
        }
    }

    private var testButton: some View {
        Button {
            editing = false
            Task { await model.sendTest(draft) }
        } label: {
            Label("Enviar prueba", systemImage: "bell.badge")
                .frame(minHeight: 40)
        }
        .buttonStyle(.bordered)
        .frame(maxWidth: .infinity)
        .disabled(model.busy || model.loadFailed)
        .accessibilityIdentifier("sendTest")
    }

    private var scheduleButton: some View {
        Button {
            do {
                if draft != model.workspace(platform) { try model.save(draft) }
                editing = false
                showingSchedule = true
            } catch { model.report(error) }
        } label: {
            Label("Programar", systemImage: "calendar.badge.clock")
                .frame(minHeight: 40)
        }
        .buttonStyle(.borderedProminent)
        .frame(maxWidth: .infinity)
        .disabled(model.loadFailed || model.busy)
        .accessibilityIdentifier("openSchedule")
    }

    private var quickEditor: some View {
        DisclosureGroup(isExpanded: $quickEdit) {
            VStack(alignment: .leading, spacing: 12) {
                TextField("Título del aviso", text: $draft.title)
                    .textFieldStyle(.roundedBorder)
                    .focused($editing)
                    .accessibilityIdentifier("quickTitle")
                if draft.amount.mode == .fixed {
                    TextField("Importe fijo", text: $draft.amount.fixed)
                        .textFieldStyle(.roundedBorder)
                        .keyboardType(.decimalPad)
                        .focused($editing)
                }
                Button("Guardar cambios") {
                    do {
                        try model.save(draft)
                        editing = false
                        HapticManager.success()
                    } catch { model.report(error) }
                }
                .buttonStyle(.bordered)
                .disabled(draft == model.workspace(platform) || model.busy)
            }
            .padding(.top, 12)
        } label: {
            Text("Edición rápida").font(.headline).frame(minHeight: 44)
        }
        .disabled(model.loadFailed)
    }
}
