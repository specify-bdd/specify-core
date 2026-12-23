import type { SpecifyWorld } from "@specify-bdd/specify";

import type { SessionManager } from "@/lib/SessionManager";

export interface CLIPluginData {
    files: {
        created: string[];
    };
    manager?: SessionManager;
}

export interface SpecifyWorldWithCLIPlugin extends SpecifyWorld {
    plugins: {
        cli: CLIPluginData;
        [index: number]: unknown;
    };
}
