/**
 * Hooks Module
 *
 * Custom Cucumber hooks enabling browser testing.
 */

import { addAfterScenarioHook, addBeforeScenarioHook } from "@specify-bdd/specify";

import { SessionManager } from "@/lib/SessionManager";

import type { SpecifyWorldWithBrowserPlugin } from "@/interfaces/browser";

export function register(): void {
    addBeforeScenarioHook(
        async function (this: SpecifyWorldWithBrowserPlugin): Promise<void> {
            // initialize the Browser namespace
            this.plugins.browser = {
                "manager": new SessionManager(),
            };
        },
        { "name": "Browser plugin before scenario hook" },
    );

    addAfterScenarioHook(
        async function (this: SpecifyWorldWithBrowserPlugin): Promise<void> {
            await this.plugins.browser.manager?.killAllSessions();
        },
        { "name": "Browser plugin after scenario hook" },
    );
}
