import Foundation

enum CurrencyCode: String, Codable, CaseIterable, Identifiable, Sendable {
    case eur = "EUR", usd = "USD", gbp = "GBP", cad = "CAD", aud = "AUD", chf = "CHF"
    case custom = "Personalizada"
    var id: Self { self }

    var defaultSymbol: String {
        switch self {
        case .eur: "€"
        case .usd: "$"
        case .gbp: "£"
        case .cad: "CA$"
        case .aud: "A$"
        case .chf: "CHF"
        case .custom: ""
        }
    }
}

enum AmountMode: String, Codable, CaseIterable, Identifiable, Sendable {
    case fixed = "Fijo", random = "Aleatorio"
    var id: Self { self }
}

enum SymbolPosition: String, Codable, CaseIterable, Identifiable, Sendable {
    case before = "Antes", after = "Después"
    var id: Self { self }
}

enum DecimalMark: String, Codable, CaseIterable, Identifiable, Sendable {
    case comma = ",", point = "."
    var id: Self { self }
    var label: String { self == .comma ? "Coma (,)" : "Punto (.)" }
}

struct AmountConfiguration: Codable, Equatable, Sendable {
    var mode: AmountMode = .fixed
    var fixed = "49,90"
    var minimum = "15"
    var maximum = "120"
    var decimals = 2
    var decimalMark: DecimalMark = .comma
    var currency: CurrencyCode = .eur
    // Empty uses the selected ISO currency's default symbol.
    var symbol = ""
    var position: SymbolPosition = .after
}

struct LocalAsset: Codable, Hashable, Identifiable, Sendable {
    let filename: String
    let name: String
    var id: String { filename }

    func isValid(extension expected: String) -> Bool {
        let path = filename as NSString
        return path.pathExtension == expected
            && UUID(uuidString: path.deletingPathExtension)?.uuidString == path.deletingPathExtension
            && !name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            && name.count <= 80
    }
}

enum SoundKind: String, Codable, CaseIterable, Identifiable, Sendable {
    case order = "Pedido · Pulso", payment = "Pago · Pulso"
    case shopify = "Shopify", stripe = "Stripe", revolut = "Revolut", santander = "Santander"
    case system = "Predeterminado de iOS", silent = "Silencio", imported = "Archivo local"
    var id: Self { self }
    var bundledFilename: String? {
        switch self {
        case .order: "pedido.wav"
        case .payment: "pago.wav"
        case .shopify: "shopify.wav"
        case .stripe: "stripe.wav"
        case .revolut: "revolut.wav"
        case .santander: "santander.wav"
        default: nil
        }
    }

    static func platformKind(for platform: NotificationPlatform) -> SoundKind {
        switch platform {
        case .shopify: .shopify
        case .stripe: .stripe
        case .revolut: .revolut
        case .santander: .santander
        }
    }
}

struct SoundChoice: Codable, Equatable, Sendable {
    var kind: SoundKind
    var asset: LocalAsset? = nil

    func validate() throws {
        if kind == .imported {
            guard asset?.isValid(extension: "caf") == true else { throw DemoError.missingAsset }
        } else if asset != nil {
            throw DemoError.invalid("El sonido contiene una referencia de archivo inesperada.")
        }
    }
}

enum TemplateImage: String, Codable, CaseIterable, Identifiable, Sendable {
    case platform = "Ilustración de la plataforma"
    case order = "Ilustración de pedido", payment = "Ilustración de pago"
    case none = "Sin imagen", imported = "Imagen local"
    var id: Self { self }
}

struct NotificationTemplate: Codable, Equatable, Identifiable, Sendable {
    var id: UUID
    let platform: NotificationPlatform
    var name: String
    var favorite = false
    var title: String
    var subtitle: String
    var body: String
    var store = "Tienda Aurora"
    var order = "#1042"
    // Solo Shopify: suma uno al pedido al enviar la prueba o programar sesiones.
    var incrementalOrder = false
    var itemCount = 2
    var concept = "Servicio profesional"
    var amount = AmountConfiguration()
    var image: TemplateImage = .platform
    var imageAsset: LocalAsset? = nil
    var sound: SoundChoice

    var isWorkspace: Bool { id == platform.defaultID }

    var bundledArtwork: String? {
        switch image {
        case .platform: platform.artwork
        case .order: "Pedido"
        case .payment: "Pago"
        case .none, .imported: nil
        }
    }

    private enum CodingKeys: String, CodingKey {
        case id, platform, name, favorite, title, subtitle, body, store, order,
             incrementalOrder, itemCount, concept, amount, image, imageAsset, sound
    }

    static func standard(_ platform: NotificationPlatform) -> Self {
        switch platform {
        case .shopify:
            Self(id: platform.defaultID, platform: platform, name: "Pedido de tienda",
                 title: "Nuevo pedido", subtitle: "",
                 body: "", sound: SoundChoice(kind: .shopify))
        case .stripe:
            Self(id: platform.defaultID, platform: platform, name: "Pago recibido",
                 title: "Pago recibido", subtitle: "",
                 body: "", amount: AmountConfiguration(fixed: "89,00"), sound: SoundChoice(kind: .stripe))
        case .revolut:
            Self(id: platform.defaultID, platform: platform, name: "Dinero recibido",
                 title: "Dinero recibido", subtitle: "",
                 body: "", concept: "Transferencia recibida",
                 amount: AmountConfiguration(fixed: "89,00"), sound: SoundChoice(kind: .revolut))
        case .santander:
            Self(id: platform.defaultID, platform: platform, name: "Dinero recibido",
                 title: "Dinero recibido", subtitle: "",
                 body: "", concept: "Transferencia recibida",
                 amount: AmountConfiguration(fixed: "89,00"), sound: SoundChoice(kind: .santander))
        }
    }

    func validate() throws {
        let trim = CharacterSet.whitespacesAndNewlines
        guard !name.trimmingCharacters(in: trim).isEmpty, name.count <= 80,
              !title.trimmingCharacters(in: trim).isEmpty, title.count <= 80,
              subtitle.count <= 80, body.count <= 240, store.count <= 60,
              order.count <= 40, concept.count <= 100, (1...999).contains(itemCount) else {
            throw DemoError.invalid("Revisa el nombre, el título y la longitud de los textos.")
        }
        try sound.validate()
        if image == .imported {
            guard imageAsset?.isValid(extension: "jpg") == true else { throw DemoError.missingAsset }
        } else if imageAsset != nil {
            throw DemoError.invalid("La plantilla contiene una referencia de imagen inesperada.")
        }
        _ = try CurrencyFormatter.bounds(for: amount)
    }
}

extension NotificationTemplate {
    // En una extensión para conservar el inicializador miembro que usa
    // `standard(_:)`. decodeIfPresent absorbe estados guardados antes de que
    // existiera `incrementalOrder`.
    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        id = try container.decode(UUID.self, forKey: .id)
        platform = try container.decode(NotificationPlatform.self, forKey: .platform)
        name = try container.decode(String.self, forKey: .name)
        favorite = try container.decodeIfPresent(Bool.self, forKey: .favorite) ?? false
        title = try container.decode(String.self, forKey: .title)
        subtitle = try container.decodeIfPresent(String.self, forKey: .subtitle) ?? ""
        body = try container.decodeIfPresent(String.self, forKey: .body) ?? ""
        store = try container.decodeIfPresent(String.self, forKey: .store) ?? "Tienda Aurora"
        order = try container.decodeIfPresent(String.self, forKey: .order) ?? "#1042"
        incrementalOrder = try container.decodeIfPresent(Bool.self, forKey: .incrementalOrder) ?? false
        itemCount = try container.decodeIfPresent(Int.self, forKey: .itemCount) ?? 2
        concept = try container.decodeIfPresent(String.self, forKey: .concept) ?? "Servicio profesional"
        amount = try container.decodeIfPresent(AmountConfiguration.self, forKey: .amount) ?? AmountConfiguration()
        image = try container.decodeIfPresent(TemplateImage.self, forKey: .image) ?? .platform
        imageAsset = try container.decodeIfPresent(LocalAsset.self, forKey: .imageAsset)
        sound = try container.decode(SoundChoice.self, forKey: .sound)
    }
}
