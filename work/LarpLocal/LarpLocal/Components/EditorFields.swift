import SwiftUI

struct MoneyFields: View {
    @Binding var amount: AmountConfiguration

    var body: some View {
        Picker("Tipo de importe", selection: $amount.mode) {
            ForEach(AmountMode.allCases) { Text($0.rawValue).tag($0) }
        }
        if amount.mode == .fixed {
            TextField("Importe fijo", text: $amount.fixed)
                .keyboardType(.decimalPad)
                .accessibilityIdentifier("amountFixed")
        } else {
            TextField("Importe mínimo", text: $amount.minimum).keyboardType(.decimalPad)
            TextField("Importe máximo", text: $amount.maximum).keyboardType(.decimalPad)
        }
        Picker("Moneda", selection: $amount.currency) {
            ForEach(CurrencyCode.allCases) { Text($0.rawValue).tag($0) }
        }
        TextField(amount.currency == .custom ? "Símbolo personalizado" : "Símbolo opcional",
                  text: $amount.symbol)
            .textInputAutocapitalization(.never)
            .autocorrectionDisabled()
        Picker("Posición del símbolo", selection: $amount.position) {
            ForEach(SymbolPosition.allCases) { Text($0.rawValue).tag($0) }
        }
        Stepper("Decimales  \(amount.decimals)", value: $amount.decimals, in: 0...4)
        Picker("Separador decimal", selection: $amount.decimalMark) {
            ForEach(DecimalMark.allCases) { Text($0.label).tag($0) }
        }
    }
}

struct IntegerField: View {
    let label: String
    @Binding var value: Int
    @State private var text = ""

    var body: some View {
        LabeledContent(label) {
            TextField(label, text: $text)
                .keyboardType(.numberPad)
                .multilineTextAlignment(.trailing)
                .accessibilityLabel(label)
                .onChange(of: text) {
                    if text != String(value) { value = Int(text) ?? 0 }
                }
        }
        .onAppear { text = String(value) }
        .onChange(of: value) { _, changed in
            if (Int(text) ?? 0) != changed { text = String(changed) }
        }
    }
}

struct SoundFields: View {
    @Environment(AppModel.self) private var model
    @Binding var sound: SoundChoice
    let onImport: () -> Void

    var body: some View {
        Picker("Sonido", selection: Binding(
            get: { sound.kind },
            set: { kind in
                sound = SoundChoice(kind: kind, asset: kind == .imported ? model.availableSounds.first : nil)
            }
        )) {
            ForEach(SoundKind.allCases.filter { $0 != .imported || !model.availableSounds.isEmpty }) {
                Text($0.rawValue).tag($0)
            }
        }
        if sound.kind == .imported {
            Picker("Archivo", selection: $sound.asset) {
                ForEach(model.availableSounds) { asset in
                    Text(asset.name).tag(Optional(asset))
                }
            }
        }
        Button {
            Task { await model.play(sound) }
        } label: {
            Label(sound.kind == .system ? "Probar con un aviso de iOS" : "Escuchar muestra", systemImage: "speaker.wave.2")
        }
        .disabled(sound.kind == .silent || model.busy)
        Button(action: onImport) { Label("Importar sonido", systemImage: "waveform.badge.plus") }
            .disabled(model.busy)
    }
}
