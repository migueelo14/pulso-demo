import Foundation

enum SessionManager {
    static func reconcile(_ state: inout LocalState, pending: Set<String>,
                          observed: Set<String>, now: Date) {
        for index in state.history.indices {
            let item = state.history[index]
            if observed.contains(item.id) {
                state.history[index].status = .observed
            } else if item.status == .scheduled && !pending.contains(item.id) {
                state.history[index].status = item.date <= now ? .elapsed : .unavailable
            }
        }

        if let session = state.session, session.phase == .scheduled, session.end <= now,
           pending.isDisjoint(with: session.requestIDs) {
            state.session = nil
        }
    }

    static func append(_ items: [NotificationHistoryEntry], to state: inout LocalState) {
        let ids = Set(items.map(\.id))
        state.history.removeAll { ids.contains($0.id) }
        state.history.append(contentsOf: items)
        state.history.sort { $0.date > $1.date }
        state.history = Array(state.history.prefix(600))
    }
}
