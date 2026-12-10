import Foundation

enum CurrencyFormatter {
    struct Bounds: Sendable {
        let minimum: Int64
        let maximum: Int64

        func sample<R: RandomNumberGenerator>(using generator: inout R) -> Int64 {
            Int64.random(in: minimum...maximum, using: &generator)
        }
    }

    static func bounds(for config: AmountConfiguration) throws -> Bounds {
        guard (0...4).contains(config.decimals), config.symbol.count <= 12,
              config.currency != .custom || !config.symbol.trimmingCharacters(in: .whitespaces).isEmpty else {
            throw DemoError.invalid("Indica un símbolo para la moneda personalizada y usa de 0 a 4 decimales.")
        }
        let minimum = try units(config.mode == .fixed ? config.fixed : config.minimum, digits: config.decimals)
        let maximum = config.mode == .fixed ? minimum : try units(config.maximum, digits: config.decimals)
        guard minimum <= maximum else {
            throw DemoError.invalid("El importe mínimo debe ser menor o igual al máximo.")
        }
        return Bounds(minimum: minimum, maximum: maximum)
    }

    private static func units(_ text: String, digits: Int) throws -> Int64 {
        let value = text.trimmingCharacters(in: .whitespaces).replacingOccurrences(of: ",", with: ".")
        let pieces = value.split(separator: ".", omittingEmptySubsequences: false)
        guard (1...2).contains(pieces.count), pieces.allSatisfy({ part in
            !part.isEmpty && part.utf8.allSatisfy { (48...57).contains($0) }
        }), let whole = Int64(pieces[0]), whole <= 999_999_999,
              pieces.count == 1 || pieces[1].count <= 4 else {
            throw DemoError.invalid("Escribe un importe entre 0 y 999 999 999 con hasta 4 decimales y sin separador de miles.")
        }

        let fractional = pieces.count == 2 ? String(pieces[1]) : ""
        let padded = fractional.padding(toLength: max(fractional.count, digits + 1), withPad: "0", startingAt: 0)
        let fraction = Int64(padded.prefix(digits)) ?? 0
        let halfUp = padded.dropFirst(digits).first.map { $0 >= "5" } ?? false
        let scale = [1, 10, 100, 1_000, 10_000][digits]
        return whole * Int64(scale) + fraction + (halfUp ? 1 : 0)
    }

    static func display(_ units: Int64, for config: AmountConfiguration) -> String {
        let digits = min(4, max(0, config.decimals))
        let scale: Int64 = [1, 10, 100, 1_000, 10_000][digits]
        let suffix = String(units % scale)
        let padded = String(repeating: "0", count: max(0, digits - suffix.count)) + suffix
        let integer = String(units / scale)
        let number = digits == 0 ? integer : integer + config.decimalMark.rawValue + padded
        let override = config.symbol.trimmingCharacters(in: .whitespaces)
        let symbol = override.isEmpty ? config.currency.defaultSymbol : override
        guard !symbol.isEmpty else { return number }
        let gap = "\u{00a0}"
        return config.position == .before ? symbol + gap + number : number + gap + symbol
    }
}
