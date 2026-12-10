import Foundation

enum DemoError: LocalizedError {
    case invalid(String)
    case busy
    case permission
    case capacity(Int)
    case missingAsset
    case cancelPending
    case expired
    case recoveryFailed(String)

    var errorDescription: String? {
        switch self {
        case .invalid(let message): message
        case .busy: "Espera a que termine la operación en curso."
        case .permission: "Activa los avisos de Pulso Demo en Ajustes de iOS."
        case .capacity(let remaining):
            "Quedan \(remaining) espacios para avisos pendientes. Reduce la cantidad o cancela una programación."
        case .missingAsset: "Falta un archivo local. Vuelve a importarlo o restaura el recurso de muestra."
        case .cancelPending: "iOS todavía está retirando avisos. Vuelve a consultar en unos segundos."
        case .expired: "La primera hora prevista ya pasó. Aumenta el retraso inicial o elige otra hora."
        case .recoveryFailed(let message): "Revisa la programación antes de reintentar. \(message)"
        }
    }
}
