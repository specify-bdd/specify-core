import type { SessionManager } from "@/lib/SessionManager";

export interface CLIData {
    files: {
        created: string[];
    };
    manager?: SessionManager;
}
