import Foundation

enum TemplateManager {
    static let maxTemplates = 200

    static func duplicate(_ template: NotificationTemplate, named name: String) -> NotificationTemplate {
        var copy = template
        copy.id = UUID()
        copy.name = String(name.prefix(80))
        copy.favorite = false
        return copy
    }

    static func save(_ template: NotificationTemplate, in state: inout LocalState) throws {
        try template.validate()
        if let index = state.templates.firstIndex(where: { $0.id == template.id }) {
            state.templates[index] = template
        } else {
            guard state.templates.count < maxTemplates else {
                throw DemoError.invalid("Elimina una plantilla guardada antes de añadir más.")
            }
            state.templates.append(template)
        }
    }

    static func delete(_ template: NotificationTemplate, from state: inout LocalState) {
        guard !template.isWorkspace else { return }
        state.templates.removeAll { $0.id == template.id }
        if state.configuration.shopifyTemplate == template.id { state.configuration.shopifyTemplate = nil }
        if state.configuration.stripeTemplate == template.id { state.configuration.stripeTemplate = nil }
        if state.configuration.revolutTemplate == template.id { state.configuration.revolutTemplate = nil }
        if state.configuration.santanderTemplate == template.id { state.configuration.santanderTemplate = nil }
    }
}
