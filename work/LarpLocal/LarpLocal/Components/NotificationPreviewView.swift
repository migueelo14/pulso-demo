import SwiftUI

enum PreviewStyle: String, CaseIterable, Identifiable {
    case banner = "Banner", lockScreen = "Bloqueo", expanded = "Expandida"
    var id: Self { self }
}

struct NotificationPreviewView: View {
    @Environment(AppModel.self) private var model
    @AppStorage(SettingsManager.previewDark) private var dark = true
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var style = PreviewStyle.banner
    let template: NotificationTemplate

    private var preview: NotificationPreview {
        let bounds = try? CurrencyFormatter.bounds(for: template.amount)
        let sample = bounds.map { $0.minimum + ($0.maximum - $0.minimum) / 2 }
        return NotificationPreview(template: template, units: sample)
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text("Vista previa").font(.headline)
                Spacer()
                Button {
                    if reduceMotion { dark.toggle() }
                    else { withAnimation(.easeInOut(duration: 0.2)) { dark.toggle() } }
                } label: {
                    Image(systemName: dark ? "sun.max" : "moon")
                        .frame(minWidth: 44, minHeight: 44)
                }
                .buttonStyle(.borderless)
                .accessibilityLabel(dark ? "Usar fondo claro" : "Usar fondo oscuro")
            }
            Picker("Formato de vista previa", selection: $style) {
                ForEach(PreviewStyle.allCases) { mode in Text(mode.rawValue).tag(mode) }
            }
            .pickerStyle(.segmented)
            .accessibilityIdentifier("previewStyle")

            VStack(spacing: 16) {
                if style == .lockScreen {
                    TimelineView(.everyMinute) { context in
                        VStack(spacing: 2) {
                            Text(context.date, format: .dateTime.weekday(.wide).day().month(.wide))
                                .font(.subheadline.weight(.medium))
                            Text(context.date, style: .time)
                                .font(.system(.largeTitle, design: .rounded).weight(.semibold))
                                .monospacedDigit()
                                .accessibilityHidden(true)
                        }
                    }
                }
                notification
            }
            .padding(14)
            .frame(maxWidth: .infinity)
            .background {
                RoundedRectangle(cornerRadius: 16)
                    .fill(dark ? ThemeManager.ink : ThemeManager.paper)
                    .overlay(alignment: .topTrailing) {
                        RibbonLines(dark: dark).clipShape(RoundedRectangle(cornerRadius: 16))
                    }
            }
            .foregroundStyle(dark ? .white : ThemeManager.ink)
            .environment(\.colorScheme, dark ? .dark : .light)
            Text("Simulación dentro de Pulso Demo")
                .font(.caption)
                .foregroundStyle(.secondary)
        }
        .accessibilityElement(children: .contain)
    }

    private var notification: some View {
        let image = model.previewImage(template)
        return VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .center, spacing: 8) {
                if let image {
                    Image(uiImage: image)
                        .resizable().scaledToFill()
                        .frame(width: 20, height: 20)
                        .clipShape(RoundedRectangle(cornerRadius: 5))
                        .accessibilityHidden(true)
                } else {
                    Image("PulsoMark")
                        .resizable().scaledToFit()
                        .frame(width: 20, height: 20)
                        .clipShape(RoundedRectangle(cornerRadius: 5))
                        .accessibilityHidden(true)
                }
                // El emisor de la tarjeta es la plataforma; el adjunto por
                // defecto viene de artwork (RevolutLogo o SantanderLogo).
                Text(template.platform.rawValue)
                    .font(.caption.weight(.semibold))
                    .accessibilityIdentifier("previewPlatform")
                Spacer(minLength: 4)
                TimelineView(.everyMinute) { context in
                    Text(context.date, style: .time).font(.caption).monospacedDigit()
                }
            }
            HStack(alignment: .top, spacing: 10) {
                VStack(alignment: .leading, spacing: 3) {
                    Text(preview.notificationTitle)
                        .font(.subheadline.weight(.bold))
                        .accessibilityIdentifier("previewTitle")
                    if !preview.notificationSubtitle.isEmpty {
                        Text(preview.notificationSubtitle).font(.caption.weight(.medium))
                    }
                    Text(preview.amount)
                        .font(.callout.weight(.semibold))
                        .monospacedDigit()
                        .accessibilityIdentifier("previewAmount")
                    if !preview.details.isEmpty {
                        Text(preview.details).font(.caption).lineLimit(style == .expanded ? nil : 2)
                    }
                    if !preview.body.isEmpty {
                        Text(preview.body).font(.caption).lineLimit(style == .expanded ? nil : 2)
                    }
                }
                Spacer(minLength: 0)
                if style != .expanded, let image {
                    Image(uiImage: image).resizable().scaledToFill()
                        .frame(width: 42, height: 42).clipShape(RoundedRectangle(cornerRadius: 8))
                        .accessibilityLabel("Imagen adjunta")
                }
            }
            if style == .expanded, let image {
                Image(uiImage: image).resizable().scaledToFit()
                    .frame(maxWidth: .infinity, maxHeight: 220)
                    .clipShape(RoundedRectangle(cornerRadius: 8))
                    .accessibilityLabel("Imagen adjunta")
            }
        }
        .padding(13)
        .foregroundStyle(dark ? Color.white : ThemeManager.ink)
        .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 14))
    }
}

private struct RibbonLines: View {
    let dark: Bool

    var body: some View {
        Canvas { context, size in
            for index in 0..<4 {
                let offset = CGFloat(index) * 13
                var line = Path()
                line.move(to: CGPoint(x: size.width * 0.44 + offset, y: -8))
                line.addQuadCurve(to: CGPoint(x: size.width + 12, y: size.height * 0.80 + offset),
                                  control: CGPoint(x: size.width * 0.64 + offset, y: size.height * 0.75))
                context.stroke(line, with: .color(
                    dark ? ThemeManager.lavender.opacity(0.25) : ThemeManager.ink.opacity(0.16)
                ), lineWidth: 1)
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}
