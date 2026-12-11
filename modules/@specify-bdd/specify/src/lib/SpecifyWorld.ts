import { World    } from "@cucumber/cucumber";
import { QuickRef } from "@specify-bdd/quick-ref";

import waitFor from "@/lib/waitFor";

import type { ITestCaseHookParameter, IWorldOptions } from "@cucumber/cucumber";
import type { JsonObject } from "type-fest";

import type { WaitForOptions } from "@/lib/waitFor";
import type { CoreConfig     } from "@/types";

export interface FSData {
    cwd: string;
}

export interface PluginData {
    [index: string]: unknown;
}

export interface TestCaseData {
    attempts: Record<string, ITestCaseHookParameter["result"] | {}>;
    pickle: ITestCaseHookParameter["pickle"];
}

/**
 * Specify's custom Cucumber World class
 */
export class SpecifyWorld extends World {
    #quickRef: QuickRef;

    config?: CoreConfig;
    fs?: FSData;
    plugins: PluginData;
    testCase?: TestCaseData;

    /**
     * Constructor override which adds a QuickRef handle to the world instance.
     *
     * @param opts - Options to pass through to the base World class constructor
     */
    constructor(opts: IWorldOptions) {
        super(opts);

        this.#quickRef = new QuickRef();
        this.plugins   = {};
    }

    /**
     * Read-only property storing the QuickRef instance
     */
    get quickRef(): QuickRef {
        return this.#quickRef;
    }

    /**
     * Wrapper for waitFor() with project-specific defaults.
     * See {@link waitFor} for details
     */
    async waitFor(
        predicate: () => boolean | Promise<boolean>,
        options?: WaitForOptions,
    ): Promise<void> {
        return waitFor(predicate, {
            "timeout": this.config?.time.implicitWait || 5000,
            ...options,
        });
    }
}

export default SpecifyWorld;
