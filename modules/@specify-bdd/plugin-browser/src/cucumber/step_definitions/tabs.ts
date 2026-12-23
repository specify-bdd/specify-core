/**
 * Browser Tab Step Definitions Module
 *
 * Cucumber step definitions for managing browser tabs within the active session.
 */

import assert, { AssertionError } from "node:assert/strict";
import { defineStep             } from "@specify-bdd/specify";

import type { SpecifyWorldWithBrowserPlugin } from "@/interfaces/browser";

export function register(): void {
    defineStep("When [I open/the user opens] a/another new browser tab", openUnnamedTab);

    defineStep(
        "When [I open/the user opens] a/another new browser tab named {string}",
        openNamedTab,
    );

    defineStep("Then the active session should have {int} browser tab(s)", verifyTabCount);

    defineStep("When [I close/the user closes] the (active )browser tab", closeActiveTab);

    defineStep("When [I close/the user closes] the {ordinal} browser tab", closeTabByOrdinal);

    defineStep("When [I close/the user closes] the last browser tab", closeLastTab);

    defineStep("When [I close/the user closes] the browser tab named {string}", closeTabByName);

    defineStep(
        [
            "When [I switch/the user switches] browser tabs",
            "When [I switch/the user switches] to the next browser tab",
        ],
        switchToNextTab,
    );

    defineStep(
        "When [I switch/the user switches] to the previous browser tab",
        switchToPreviousTab,
    );

    defineStep(
        "When [I switch/the user switches] to the {ordinal} browser tab",
        switchToTabByOrdinal,
    );

    defineStep("When [I switch/the user switches] to the last browser tab", switchToLastTab);

    defineStep(
        "When [I switch/the user switches] to the browser tab named {string}",
        switchToTabByName,
    );

    defineStep("Then the {ordinal} browser tab should be active", verifyActiveTabByOrdinal);

    defineStep("Then the browser tab named {string} should be active", verifyActiveTabByName);
}

// ---------------------------------------------------------------------------
// Step handlers
// ---------------------------------------------------------------------------

/**
 * Open a new unnamed tab in the active browser session.
 *
 * @throws AssertionError If there is no active browser session.
 */
export async function openUnnamedTab(this: SpecifyWorldWithBrowserPlugin): Promise<void> {
    await openTab.call(this);
}

/**
 * Open a new named tab in the active browser session.
 *
 * @param name - The name to assign to the new tab
 *
 * @throws AssertionError If there is no active browser session.
 */
export async function openNamedTab(
    this: SpecifyWorldWithBrowserPlugin,
    name: string,
): Promise<void> {
    await openTab.call(this, name);
}

/**
 * Close the active tab in the active browser session.
 *
 * @throws AssertionError If there is no active browser session.
 */
export async function closeActiveTab(this: SpecifyWorldWithBrowserPlugin): Promise<void> {
    await closeTab.call(this);
}

/**
 * Close the browser tab at the given 1-based ordinal position.
 *
 * @param index - The 1-based position of the tab to close
 *
 * @throws AssertionError If there is no active browser session.
 */
export async function closeTabByOrdinal(
    this: SpecifyWorldWithBrowserPlugin,
    index: number,
): Promise<void> {
    await closeTab.call(this, index - 1);
}

/**
 * Close the last browser tab in the active session.
 *
 * @throws AssertionError If there is no active browser session.
 */
export async function closeLastTab(this: SpecifyWorldWithBrowserPlugin): Promise<void> {
    const session = this.plugins.browser.manager.activeSession;

    await closeTab.call(this, session ? session.tabs.length - 1 : undefined);
}

/**
 * Close the browser tab with the given name.
 *
 * @param name - The name of the tab to close
 *
 * @throws AssertionError If there is no active browser session.
 */
export async function closeTabByName(
    this: SpecifyWorldWithBrowserPlugin,
    name: string,
): Promise<void> {
    await closeTab.call(this, name);
}

/**
 * Switch to the browser tab at the given 1-based ordinal position.
 *
 * @param index - The 1-based position of the tab to switch to
 *
 * @throws AssertionError If there is no active browser session.
 */
export async function switchToTabByOrdinal(
    this: SpecifyWorldWithBrowserPlugin,
    index: number,
): Promise<void> {
    await switchToTab.call(this, index - 1);
}

/**
 * Switch to the last browser tab in the active session.
 *
 * @throws AssertionError If there is no active browser session.
 */
export async function switchToLastTab(this: SpecifyWorldWithBrowserPlugin): Promise<void> {
    assert.ok(
        this.plugins.browser.manager.activeSession,
        new AssertionError({ "message": "No active browser session." }),
    );

    await switchToTab.call(this, this.plugins.browser.manager.activeSession.tabs.length - 1);
}

/**
 * Switch to the browser tab with the given name.
 *
 * @param name - The name of the tab to switch to
 *
 * @throws AssertionError If there is no active browser session.
 */
export async function switchToTabByName(
    this: SpecifyWorldWithBrowserPlugin,
    name: string,
): Promise<void> {
    await switchToTab.call(this, name);
}

/**
 * Assert that the browser tab at the given 1-based ordinal position is active.
 *
 * @param index - The 1-based position of the expected active tab
 *
 * @throws AssertionError If there is no active browser session.
 * @throws AssertionError If the active tab does not match the expected position.
 */
export function verifyActiveTabByOrdinal(this: SpecifyWorldWithBrowserPlugin, index: number): void {
    verifyActiveTab.call(this, index - 1);
}

/**
 * Assert that the browser tab with the given name is active.
 *
 * @param name - The name of the expected active tab
 *
 * @throws AssertionError If there is no active browser session.
 * @throws AssertionError If the active tab does not have the expected name.
 */
export function verifyActiveTabByName(this: SpecifyWorldWithBrowserPlugin, name: string): void {
    verifyActiveTab.call(this, name);
}

/**
 * Assert the number of tabs open in the active session.
 *
 * @param count - The expected tab count
 *
 * @throws AssertionError If there is no active browser session.
 */
export function verifyTabCount(this: SpecifyWorldWithBrowserPlugin, count: number): void {
    assert.ok(
        this.plugins.browser.manager.activeSession,
        new AssertionError({ "message": "No active browser session." }),
    );

    assert.equal(this.plugins.browser.manager.activeSession.tabs.length, count);
}

/**
 * Assert that a specific tab is currently active in the active session.
 *
 * @param selector - A 0-based tab index or tab name
 *
 * @throws AssertionError If there is no active browser session.
 * @throws AssertionError If the active tab does not match the selector.
 */
export function verifyActiveTab(
    this: SpecifyWorldWithBrowserPlugin,
    selector: number | string,
): void {
    assert.ok(
        this.plugins.browser.manager.activeSession,
        new AssertionError({ "message": "No active browser session." }),
    );

    const { activeTab, tabs } = this.plugins.browser.manager.activeSession;

    assert.ok(activeTab, new AssertionError({ "message": "No active tab." }));

    if (typeof selector === "number") {
        const expected = tabs[selector];

        assert.ok(expected, new AssertionError({ "message": `No tab at index ${selector}.` }));
        assert.strictEqual(activeTab, expected);
    } else {
        assert.strictEqual(activeTab.name, selector);
    }
}

/**
 * Close a browser tab.
 *
 * When `selector` is omitted, the active tab is closed. Accepts a 0-based
 * index or a tab name.
 *
 * @param selector - A 0-based tab index or tab name; omit to close the active tab
 *
 * @throws AssertionError If there is no active browser session.
 */
export async function closeTab(
    this: SpecifyWorldWithBrowserPlugin,
    selector?: number | string,
): Promise<void> {
    assert.ok(
        this.plugins.browser.manager.activeSession,
        new AssertionError({ "message": "No active browser session." }),
    );

    const session = this.plugins.browser.manager.activeSession;

    await session.closeTab(selector);
    this.plugins.browser.manager.removeSessionIfEmpty(session);
}

/**
 * Open a new browser tab in the active session.
 *
 * @param name - Optional name to assign to the new tab
 *
 * @throws AssertionError If there is no active browser session.
 */
export async function openTab(this: SpecifyWorldWithBrowserPlugin, name?: string): Promise<void> {
    assert.ok(
        this.plugins.browser.manager.activeSession,
        new AssertionError({ "message": "No active browser session." }),
    );

    await this.plugins.browser.manager.activeSession.openTab(name);
}

/**
 * Switch to the next browser tab, wrapping around to the first if on the last.
 *
 * @throws AssertionError If there is no active browser session.
 */
export async function switchToNextTab(this: SpecifyWorldWithBrowserPlugin): Promise<void> {
    assert.ok(
        this.plugins.browser.manager.activeSession,
        new AssertionError({ "message": "No active browser session." }),
    );

    await this.plugins.browser.manager.activeSession.switchToNextTab();
}

/**
 * Switch to the previous browser tab, wrapping around to the last if on the first.
 *
 * @throws AssertionError If there is no active browser session.
 */
export async function switchToPreviousTab(this: SpecifyWorldWithBrowserPlugin): Promise<void> {
    assert.ok(
        this.plugins.browser.manager.activeSession,
        new AssertionError({ "message": "No active browser session." }),
    );

    await this.plugins.browser.manager.activeSession.switchToPreviousTab();
}

/**
 * Switch to a browser tab by 0-based index or by name.
 *
 * @param selector - A 0-based tab index or tab name
 *
 * @throws AssertionError If there is no active browser session.
 */
export async function switchToTab(
    this: SpecifyWorldWithBrowserPlugin,
    selector: number | string,
): Promise<void> {
    assert.ok(
        this.plugins.browser.manager.activeSession,
        new AssertionError({ "message": "No active browser session." }),
    );

    await this.plugins.browser.manager.activeSession.switchToTab(selector);
}
