import type { SpecifyWorld } from "@specify-bdd/specify";

import type { SessionManager } from "@/lib/SessionManager";

export interface BrowserPluginData {
    manager: SessionManager;
}

export interface SpecifyWorldWithBrowserPlugin extends SpecifyWorld {
    plugins: {
        browser: BrowserPluginData;
        [index: number]: unknown;
    };
}
