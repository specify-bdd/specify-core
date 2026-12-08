/**
 * Command class module
 *
 * The abstract base class for all Specify Commands.
 */

import merge              from "deepmerge";
import { serializeError } from "serialize-error";

import type { JsonObject, JsonValue } from "type-fest";

export const COMMAND_DEFAULT_OPTS: CommandOptions = {
    "debug":   false,
    "logPath": `./specify-log-${Date.now()}.json`,
};

export interface CommandOptions {
    debug?: boolean;
    logPath?: string;
}

export interface CommandResult {
    ok: boolean;
    status: CommandResultStatus;
    error?: JsonObject;
    result?: JsonValue;
    debug?: CommandResultDebugInfo;
}

export interface CommandResultDebugInfo {
    args?: object;
}

export enum CommandResultStatus {
    success,
    failure,
    error,
}

export abstract class Command {
    /**
     * Output debug info for this command.
     */
    debug: boolean;

    /**
     * The file system path to write log output to.
     */
    logPath: string;

    /**
     * Store user args and options data.
     *
     * @param userOpts - User-supplied options
     */
    constructor(userOpts: CommandOptions) {
        const mergedOpts = merge.all([{}, COMMAND_DEFAULT_OPTS, userOpts]) as CommandOptions;

        // the following values are type-coerced because TS doesn't understand the merge operation above, which sets
        // defaults to guarantee these properties are not undefined.
        this.debug = mergedOpts.debug as boolean;
        this.logPath = mergedOpts.logPath as string;
    }

    /**
     * Execute the Command.  This method should be overridden by child
     * classes, or it will just return an error result.
     *
     * @param userArgs - User-supplied arguments
     *
     * @returns The Command result
     */
    // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
    async execute(userArgs: {}): Promise<CommandResult> {
        const res: CommandResult = {
            "ok":     false,
            "status": CommandResultStatus.error,
            "error":  serializeError(new Error("Base class Command should not be executed.")),
        };

        if (this.debug) {
            res.debug = { "args": userArgs };
        }

        return res;
    }
}
