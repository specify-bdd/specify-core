/**
 * Shell Sessions Step Definitions Module
 *
 * Cucumber step definitions covering the lifecycle of OS shell sessions:
 * starting, switching, killing, and counting them, plus changing the working
 * directory of the active session.
 */

import { defineStep             } from "@specify-bdd/specify";
import assert, { AssertionError } from "node:assert/strict";

import { SessionManager } from "@/lib/SessionManager";
import { ShellSession   } from "@/lib/ShellSession";

import type { SpawnOptions } from "node:child_process";

import type { SpecifyWorldWithCLIPlugin } from "@/interfaces/cli";

export function register(): void {
    defineStep("When [I kill/the user kills] CLI shell {int|intstr}", killCLIShellByIndex);
    defineStep("When [I kill/the user kills] the CLI shell", killCLIShell);
    defineStep("When [I kill/the user kills] the CLI shell named {string}", killCLIShellByName);
    defineStep("When [I switch/the user switches] CLI shells", switchToNextShell);
    defineStep("When [I switch/the user switches] to CLI shell {int|intstr}", switchShellByIndex);
    defineStep(
        "When [I switch/the user switches] to the CLI shell named {string}",
        switchShellByName,
    );
    defineStep("Then there should be {int|intstr} active CLI shell(s)", verifyShellCount);

    defineStep(
        ["Given a/another CLI shell", "When [I start/the user starts] a/another CLI shell"],
        startDefaultShell,
    );

    defineStep(
        [
            "Given a/another CLI shell named {string}",
            "When [I start/the user starts] a/another CLI shell named {string}",
        ],
        startDefaultNamedShell,
    );

    defineStep(
        ["Given a/an {string} CLI shell", "When [I start/the user starts] a/an {string} CLI shell"],
        startAltShell,
    );

    defineStep(
        [
            "Given a/an {string} CLI shell named {string}",
            "When [I start/the user starts] a/an {string} CLI shell named {string}",
        ],
        startAltNamedShell,
    );

    defineStep(
        [
            "Given (that )the working directory is {filePath}",
            "When [I change/the user changes] the working directory to {filePath}",
        ],
        changeDirectory,
    );
}

/**
 * Change working directory
 *
 * Runs `cd` in the active shell session and updates the world's tracked
 * working directory to match.
 *
 * @param dirPath - The new working directory
 *
 * @throws AssertionError
 * If there is no SessionManager initialized.
 *
 * @throws AssertionError
 * If the `cd` command returns a non-zero exit code.
 */
export async function changeDirectory(
    this: SpecifyWorldWithCLIPlugin,
    dirPath: string,
): Promise<void> {
    assert.ok(
        this.plugins.cli.manager,
        new AssertionError({ "message": "No shell session initialized." }),
    );

    this.plugins.cli.manager.run(`cd ${dirPath}`);

    await this.plugins.cli.manager.waitForReturn();

    assert.equal(this.plugins.cli.manager.exitCode, 0, `Could not change directory to ${dirPath}.`);

    if (this.fs && this.plugins.cli.manager.cwd) {
        this.fs.cwd = this.plugins.cli.manager.cwd;
    }
}

/**
 * Kill active CLI shell
 *
 * Kills the currently active shell session.
 */
export async function killCLIShell(this: SpecifyWorldWithCLIPlugin): Promise<void> {
    await killCLIShellBySelector.call(this);
}

/**
 * Kill shell by index
 *
 * Kills the shell session identified by the given index.
 *
 * @param index - The index of the CLI shell to kill
 */
export async function killCLIShellByIndex(
    this: SpecifyWorldWithCLIPlugin,
    index: number,
): Promise<void> {
    await killCLIShellBySelector.call(this, index);
}

/**
 * Kill shell by name
 *
 * Kills the shell session with the given name.
 *
 * @param name - The name of the CLI shell to kill
 */
export async function killCLIShellByName(
    this: SpecifyWorldWithCLIPlugin,
    name: string,
): Promise<void> {
    await killCLIShellBySelector.call(this, name);
}

/**
 * Kill shell by selector
 *
 * Kills the shell session identified by the given index or name, or the
 * currently active session if no selector is provided.
 *
 * @param selector - The selector of the CLI shell to kill
 */
export async function killCLIShellBySelector(
    this: SpecifyWorldWithCLIPlugin,
    selector?: number | string,
): Promise<void> {
    assert.ok(
        this.plugins.cli.manager,
        new AssertionError({ "message": "No shell session initialized." }),
    );

    if (selector === undefined) {
        await this.plugins.cli.manager.killSession();
    } else {
        await this.plugins.cli.manager.killSession({
            "sessionMeta": this.plugins.cli.manager.findSession(selector),
        });
    }
}

/**
 * Start alternate shell
 *
 * Starts a new unnamed shell of the specified type.
 *
 * @param shellType - The type of shell to spawn (`sh`, `bash`, etc.)
 */
export async function startAltShell(
    this: SpecifyWorldWithCLIPlugin,
    shellType: string,
): Promise<void> {
    return startShell.call(this, shellType);
}

/**
 * Start named alternate shell
 *
 * Starts a new named shell of the specified type.
 *
 * @param shellType - The type of shell to spawn (`sh`, `bash`, etc.)
 * @param name      - The name of the shell
 */
export async function startAltNamedShell(
    this: SpecifyWorldWithCLIPlugin,
    shellType: string,
    name: string,
): Promise<void> {
    return startShell.call(this, shellType, name);
}

/**
 * Start default shell
 *
 * Starts a new unnamed shell using the default shell type (`sh`).
 */
export async function startDefaultShell(this: SpecifyWorldWithCLIPlugin): Promise<void> {
    return startShell.call(this);
}

/**
 * Start named default shell
 *
 * Starts a new named shell using the default shell type (`sh`).
 *
 * @param name - The name of the shell
 */
export async function startDefaultNamedShell(
    this: SpecifyWorldWithCLIPlugin,
    name: string,
): Promise<void> {
    return startShell.call(this, "sh", name);
}

/**
 * Start a shell session
 *
 * Spawns a new shell process of the given type, registers it with the session
 * manager, and validates that it started successfully. Strips Cucumber
 * environment variables from the child process to avoid interference.
 *
 * @param shellType - The type of shell to spawn (`sh`, `bash`, etc.)
 * @param name      - The name of the shell
 */
export async function startShell(
    this: SpecifyWorldWithCLIPlugin,
    shellType: string = "sh",
    name?: string,
): Promise<void> {
    const options: SpawnOptions = { "cwd": this.fs?.cwd || ".", "env": { ...process.env } };

    // strip Cucumber env vars from the options object that will be passed to the child process
    // helps to ensure a Specify process run by Specify doesn't get confused by its parent's operating parameters
    for (const key in options.env) {
        if (key.slice(0, 9) === "CUCUMBER_") {
            delete options.env[key];
        }
    }

    // preserve the user-defined PATH world param within the child process
    if (this.parameters.userPath) {
        options.env!.PATH = this.parameters.userPath;
    }

    const shell = new ShellSession(shellType, options);

    this.plugins.cli.manager ??= new SessionManager();
    this.plugins.cli.manager.addSession(shell, name, this.fs?.cwd || ".");

    assert.ok(
        await this.plugins.cli.manager.validateShell(shellType),
        new AssertionError({ "message": `Failed to start ${shellType} CLI shell.` }),
    );
}

/**
 * Switch to next shell
 *
 * Switches to the next shell in the session manager's list.
 *
 * @throws AssertionError
 * If there is no SessionManager initialized.
 */
export function switchToNextShell(this: SpecifyWorldWithCLIPlugin): void {
    switchShell.call(this);
}

/**
 * Switch shell by index
 *
 * Switches to the shell session at the given index.
 *
 * @param index - The index of the shell to switch to
 *
 * @throws AssertionError
 * If there is no SessionManager initialized.
 */
export function switchShellByIndex(this: SpecifyWorldWithCLIPlugin, index: number): void {
    switchShell.call(this, index);
}

/**
 * Switch shell by name
 *
 * Switches to the shell session with the given name.
 *
 * @param name - The name of the shell to switch to
 *
 * @throws AssertionError
 * If there is no SessionManager initialized.
 */
export function switchShellByName(this: SpecifyWorldWithCLIPlugin, name: string): void {
    switchShell.call(this, name);
}

/**
 * Switch shell by selector
 *
 * Switches to the shell session identified by the given index or name, or to
 * the next session in the list if no selector is provided.
 *
 * @param selector - The index or name of the shell to switch to
 *
 * @throws AssertionError
 * If there is no SessionManager initialized.
 */
export function switchShell(this: SpecifyWorldWithCLIPlugin, selector?: number | string): void {
    assert.ok(
        this.plugins.cli.manager,
        new AssertionError({ "message": "No shell session initialized." }),
    );

    if (selector === undefined) {
        this.plugins.cli.manager.switchToNextSession();
    } else {
        const session = this.plugins.cli.manager.findSession(selector);
        this.plugins.cli.manager.switchToSession({ "sessionMeta": session });
    }

    if (this.fs && this.plugins.cli.manager.cwd) {
        this.fs.cwd = this.plugins.cli.manager.cwd;
    }
}

/**
 * Assert shell session count
 *
 * Verifies that the session manager has exactly the expected number of active
 * shell sessions.
 *
 * @param count - The expected number of shell sessions
 *
 * @throws AssertionError
 * If there is no SessionManager initialized.
 *
 * @throws AssertionError
 * If the actual number of shell sessions is not equal to the expected count
 */
export function verifyShellCount(this: SpecifyWorldWithCLIPlugin, count: number): void {
    assert.ok(
        this.plugins.cli.manager,
        new AssertionError({ "message": "No shell session initialized." }),
    );
    assert.equal(this.plugins.cli.manager.sessions.length, count);
}
