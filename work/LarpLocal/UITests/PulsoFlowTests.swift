import XCTest

final class PulsoFlowTests: XCTestCase {
    @MainActor
    func testRealTimePreviewAndNavigation() {
        let app = XCUIApplication()
        app.launchArguments = ["--uitesting"]
        app.launch()
        let previewTitle = app.staticTexts["previewTitle"]
        XCTAssertTrue(previewTitle.waitForExistence(timeout: 10))
        app.buttons["Shopify"].tap()
        let order = XCTNSPredicateExpectation(
            predicate: NSPredicate(format: "label == %@", "Nuevo pedido #1042"), object: previewTitle
        )
        XCTAssertEqual(XCTWaiter.wait(for: [order], timeout: 8), .completed, "Vista previa de Shopify")
        app.buttons["Stripe"].tap()
        let payment = XCTNSPredicateExpectation(
            predicate: NSPredicate(format: "label == %@", "Pago recibido"), object: previewTitle
        )
        XCTAssertEqual(XCTWaiter.wait(for: [payment], timeout: 8), .completed, "Vista previa de Stripe")
        app.buttons["Revolut"].tap()
        let money = XCTNSPredicateExpectation(
            predicate: NSPredicate(format: "label == %@", "Dinero recibido"), object: previewTitle
        )
        XCTAssertEqual(XCTWaiter.wait(for: [money], timeout: 8), .completed, "Vista previa de Revolut")
        XCTAssertTrue(app.staticTexts["Transferencia recibida"].firstMatch.exists)
        XCTAssertEqual(app.staticTexts["previewPlatform"].label, "Revolut")
        app.buttons["Santander"].tap()
        let santander = XCTNSPredicateExpectation(
            predicate: NSPredicate(format: "label == %@", "Santander"), object: app.staticTexts["previewPlatform"]
        )
        XCTAssertEqual(XCTWaiter.wait(for: [santander], timeout: 8), .completed, "Vista previa de Santander")
        XCTAssertEqual(previewTitle.label, "Dinero recibido")
        XCTAssertTrue(app.staticTexts["Transferencia recibida"].firstMatch.exists)
        XCTAssertEqual(app.staticTexts["previewPlatform"].label, "Santander")
        app.buttons["Expandida"].tap()
        XCTAssertTrue(app.staticTexts["previewAmount"].exists)
        app.tabBars.buttons["Historial"].tap()
        XCTAssertTrue(app.staticTexts["Sin actividad"].waitForExistence(timeout: 5))
    }

    @MainActor
    func testEditorSavesIntoHomePreview() {
        let app = XCUIApplication()
        app.launchArguments = ["--uitesting"]
        app.launch()
        let editor = app.buttons["openEditor"]
        if !editor.isHittable { app.swipeUp() }
        XCTAssertTrue(editor.waitForExistence(timeout: 5))
        editor.tap()
        let title = app.textFields["editorTitle"]
        if !title.isHittable { app.swipeUp() }
        XCTAssertTrue(title.waitForExistence(timeout: 5))
        title.tap()
        title.typeText(" UI")
        app.buttons["saveTemplate"].tap()
        if !app.staticTexts["previewTitle"].isHittable { app.swipeDown() }
        XCTAssertTrue(app.staticTexts["previewTitle"].waitForExistence(timeout: 5))
        XCTAssertTrue(app.staticTexts["previewTitle"].label.contains("UI"))
    }
}
