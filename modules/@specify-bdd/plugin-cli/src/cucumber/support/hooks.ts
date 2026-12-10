/**
 * Hooks Module
 *
 * Custom Cucumber hooks enabling CLI testing.
 */

import {
    addAfterAllHook,
    addAfterScenarioHook,
    addBeforeScenarioHook,
    SpecifyWorld,
} from "@specify-bdd/specify";

import * as fs from "node:fs/promises";

import type { CLIData } from "@/types/cli";

const cliFiles: string[] = [];

export function register(): void {
    addBeforeScenarioHook(
        async function (this: SpecifyWorld): Promise<void> {
            // initialize the CLI namespace
            this.plugins ??= {};
            this.plugins.cli = {
                "files": {
                    "created": cliFiles,
                },
            } as CLIData;
        },
        { "name": "CLI plugin before scenario hook" },
    );

    addAfterScenarioHook(
        async function (this: SpecifyWorld): Promise<void> {
            const cli = this.plugins.cli as CLIData;

            // terminate any remaining shell sessions
            await cli.manager?.killAllSessions();
        },
        { "name": "CLI plugin after scenario hook" },
    );

    addAfterAllHook(
        async function (this: any): Promise<void> {
            const promises = [];

            // the type of "this" in BeforeAll/AfterAll hooks (which do not have a world instance) is not given by the
            // Cucumber documentation
            if (this.parameters.cliCleanup) {
                for (const file of cliFiles) {
                    promises.push(fs.unlink(file));
                }
            }

            await Promise.all(promises);
        },
        { "name": "CLI plugin after all hook" },
    );
}
