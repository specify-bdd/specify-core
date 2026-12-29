import { vi } from "vitest";

import { WDIOBrowserSession } from "@/lib/WDIOBrowserSession";

vi.mock("webdriverio");

const mockDriver = {
    "back":            vi.fn(),
    "closeWindow":     vi.fn(),
    "deleteSession":   vi.fn(),
    "forward":         vi.fn(),
    "getWindowHandle": vi.fn(),
    "getWindowSize":   vi.fn(),
    "newWindow":       vi.fn(),
    "refresh":         vi.fn(),
    "setWindowSize":   vi.fn(),
    "switchToWindow":  vi.fn(),
    "url":             vi.fn(),
};

beforeEach(() => {
    vi.resetAllMocks();
    vi.unstubAllEnvs();

    // default stub so start() can always resolve a handle without per-test setup
    mockDriver.getWindowHandle.mockResolvedValue("handle-0");
});

/**
 * Create and start a WDIOBrowserSession backed by mockDriver.
 * Use this in tests that need a live session but don't require custom
 * pre-start mock configuration.
 */
async function startSession(): Promise<WDIOBrowserSession> {
    const { remote } = await import("webdriverio");

    vi.mocked(remote).mockResolvedValue(mockDriver as never);

    const session = new WDIOBrowserSession();

    await session.start({ "browser": "chrome" });

    return session;
}

describe("WDIOBrowserSession", () => {
    describe("driver", () => {
        it("is null before start() is called", () => {
            const session = new WDIOBrowserSession();

            expect(session.driver).toBeNull();
        });

        it("is set after start() is called", async () => {
            const session = await startSession();

            expect(session.driver).toBe(mockDriver);
        });

        it("is null after end() is called", async () => {
            const session = await startSession();

            await session.end();

            expect(session.driver).toBeNull();
        });
    });

    describe("start()", () => {
        it("calls remote() with headless Chrome args by default", async () => {
            const { remote } = await import("webdriverio");

            vi.mocked(remote).mockResolvedValue(mockDriver as never);

            const session = new WDIOBrowserSession();

            await session.start({ "browser": "chrome" });

            expect(remote).toHaveBeenCalledWith(
                expect.objectContaining({
                    "capabilities": expect.objectContaining({
                        "browserName": "chrome",
                        // eslint-disable-next-line @typescript-eslint/naming-convention
                        "goog:chromeOptions": expect.objectContaining({
                            "args": expect.arrayContaining(["--headless", "--no-sandbox"]),
                        }),
                    }),
                }),
            );
        });

        it("forwards the browser name to the browserName capability", async () => {
            const { remote } = await import("webdriverio");

            vi.mocked(remote).mockResolvedValue(mockDriver as never);

            const session = new WDIOBrowserSession();

            await session.start({ "browser": "chrome" });

            expect(remote).toHaveBeenCalledWith(
                expect.objectContaining({
                    "capabilities": expect.objectContaining({
                        "browserName": "chrome",
                    }),
                }),
            );
        });

        it("calls remote() with headless Chrome args when mode is 'headless'", async () => {
            const { remote } = await import("webdriverio");

            vi.mocked(remote).mockResolvedValue(mockDriver as never);

            const session = new WDIOBrowserSession();

            await session.start({ "browser": "chrome", "mode": "headless" });

            expect(remote).toHaveBeenCalledWith(
                expect.objectContaining({
                    "capabilities": expect.objectContaining({
                        // eslint-disable-next-line @typescript-eslint/naming-convention
                        "goog:chromeOptions": expect.objectContaining({
                            "args": expect.arrayContaining(["--headless", "--no-sandbox"]),
                        }),
                    }),
                }),
            );
        });

        it("throws for unsupported browsers", async () => {
            const session = new WDIOBrowserSession();

            for (const browser of ["firefox", "edge", "safari"]) {
                await expect(
                    session.start({ "browser": browser, "mode": "headless" }),
                ).rejects.toThrow(`Browser "${browser}" is not yet supported.`);
            }
        });

        it("calls remote() without goog:chromeOptions when mode is 'visual'", async () => {
            const { remote } = await import("webdriverio");

            vi.mocked(remote).mockResolvedValue(mockDriver as never);
            vi.stubEnv("CHROME_PATH", "");

            const session = new WDIOBrowserSession();

            await session.start({ "browser": "chrome", "mode": "visual" });

            const call = vi.mocked(remote).mock.calls[0][0] as {
                capabilities: Record<string, unknown>;
            };

            expect(call.capabilities["goog:chromeOptions"]).toBeUndefined();
        });

        it("sets wdio:chromedriverOptions.binary to CHROMEDRIVER_PATH when that env var is set", async () => {
            const { remote } = await import("webdriverio");

            vi.mocked(remote).mockResolvedValue(mockDriver as never);
            vi.stubEnv("CHROMEDRIVER_PATH", "/usr/bin/chromedriver");

            const session = new WDIOBrowserSession();

            await session.start({ "browser": "chrome" });

            expect(remote).toHaveBeenCalledWith(
                expect.objectContaining({
                    "capabilities": expect.objectContaining({
                        // eslint-disable-next-line @typescript-eslint/naming-convention
                        "wdio:chromedriverOptions": expect.objectContaining({
                            "binary": "/usr/bin/chromedriver",
                        }),
                    }),
                }),
            );
        });

        it("does not set wdio:chromedriverOptions when CHROMEDRIVER_PATH is not set", async () => {
            const { remote } = await import("webdriverio");

            vi.mocked(remote).mockResolvedValue(mockDriver as never);
            vi.stubEnv("CHROMEDRIVER_PATH", "");

            const session = new WDIOBrowserSession();

            await session.start({ "browser": "chrome" });

            const call = vi.mocked(remote).mock.calls[0][0] as {
                capabilities: Record<string, unknown>;
            };

            expect(call.capabilities["wdio:chromedriverOptions"]).toBeUndefined();
        });

        it("sets goog:chromeOptions.binary to CHROME_PATH when that env var is set", async () => {
            const { remote } = await import("webdriverio");

            vi.mocked(remote).mockResolvedValue(mockDriver as never);
            vi.stubEnv("CHROME_PATH", "/usr/bin/google-chrome-stable");

            const session = new WDIOBrowserSession();

            await session.start({ "browser": "chrome" });

            expect(remote).toHaveBeenCalledWith(
                expect.objectContaining({
                    "capabilities": expect.objectContaining({
                        // eslint-disable-next-line @typescript-eslint/naming-convention
                        "goog:chromeOptions": expect.objectContaining({
                            "binary": "/usr/bin/google-chrome-stable",
                        }),
                    }),
                }),
            );
        });

        it("does not set goog:chromeOptions.binary when CHROME_PATH is not set", async () => {
            const { remote } = await import("webdriverio");

            vi.mocked(remote).mockResolvedValue(mockDriver as never);
            vi.stubEnv("CHROME_PATH", "");

            const session = new WDIOBrowserSession();

            await session.start({ "browser": "chrome", "mode": "visual" });

            const call = vi.mocked(remote).mock.calls[0][0] as {
                capabilities: Record<string, unknown>;
            };

            // visual mode + no CHROME_PATH → no goog:chromeOptions at all
            expect(call.capabilities["goog:chromeOptions"]).toBeUndefined();
        });

        it("throws when mode is 'grid' but gridUrl is not provided", async () => {
            const session = new WDIOBrowserSession();

            await expect(session.start({ "browser": "chrome", "mode": "grid" })).rejects.toThrow(
                'gridUrl is required when mode is "grid".',
            );
        });

        it("calls remote() with hostname, port, and path when mode is 'grid'", async () => {
            const { remote } = await import("webdriverio");

            vi.mocked(remote).mockResolvedValue(mockDriver as never);

            const session = new WDIOBrowserSession();

            await session.start({
                "browser": "chrome",
                "mode":    "grid",
                "gridUrl": "http://grid.example.com:4444/wd/hub",
            });

            expect(remote).toHaveBeenCalledWith(
                expect.objectContaining({
                    "hostname": "grid.example.com",
                    "port":     4444,
                    "path":     "/wd/hub",
                }),
            );
        });
    });

    describe("end()", () => {
        it("calls deleteSession() on the driver", async () => {
            const session = await startSession();

            await session.end();

            expect(mockDriver.deleteSession).toHaveBeenCalledOnce();
        });

        it("nulls driver even when deleteSession() rejects", async () => {
            const session = await startSession();

            mockDriver.deleteSession.mockRejectedValue(new Error("Session closed unexpectedly"));

            await expect(session.end()).rejects.toThrow("Session closed unexpectedly");
            expect(session.driver).toBeNull();
        });

        it("does not throw if called before start()", async () => {
            const session = new WDIOBrowserSession();

            await expect(session.end()).resolves.not.toThrow();
        });

        it("clears tabs after end()", async () => {
            const session = await startSession();

            await session.end();

            expect(session.tabs).toHaveLength(0);
        });

        it("sets activeTab to null after end()", async () => {
            const session = await startSession();

            await session.end();

            expect(session.activeTab).toBeNull();
        });
    });

    describe("tabs and activeTab", () => {
        it("has one tab and a non-null activeTab after start()", async () => {
            const session = await startSession();

            expect(session.tabs).toHaveLength(1);
            expect(session.activeTab).not.toBeNull();
        });

        it("activeTab has the handle returned by getWindowHandle() after start()", async () => {
            const { remote } = await import("webdriverio");

            vi.mocked(remote).mockResolvedValue(mockDriver as never);
            mockDriver.getWindowHandle.mockResolvedValue("initial-handle");

            const session = new WDIOBrowserSession();

            await session.start({ "browser": "chrome" });

            expect(session.activeTab?.handle).toBe("initial-handle");
        });
    });

    describe("openTab()", () => {
        let session: WDIOBrowserSession;

        beforeEach(async () => {
            const { remote } = await import("webdriverio");

            vi.mocked(remote).mockResolvedValue(mockDriver as never);
            mockDriver.newWindow.mockResolvedValue({ "contextId": "handle-1" });

            session = new WDIOBrowserSession();
            await session.start({ "browser": "chrome" });
        });

        it("increases tabs.length by one", async () => {
            await session.openTab();

            expect(session.tabs).toHaveLength(2);
        });

        it("makes the new tab active", async () => {
            await session.openTab();

            expect(session.activeTab?.handle).toBe("handle-1");
        });

        it("switches the driver to the new tab", async () => {
            await session.openTab();

            expect(mockDriver.switchToWindow).toHaveBeenCalledWith("handle-1");
        });

        it("supports the handle returned by WebDriver Classic sessions", async () => {
            mockDriver.newWindow.mockResolvedValue({ "handle": "classic-1", "type": "tab" });

            await session.openTab();

            expect(session.activeTab?.handle).toBe("classic-1");
            expect(mockDriver.switchToWindow).toHaveBeenCalledWith("classic-1");
        });

        it("stores the name when one is provided", async () => {
            await session.openTab("my-tab");

            expect(session.activeTab?.name).toBe("my-tab");
        });

        it("stores no name property when none is provided", async () => {
            await session.openTab();

            expect(session.activeTab).not.toHaveProperty("name");
        });
    });

    /** Helper: start a session and open n-1 additional tabs for a total of n tabs. */
    async function startWithTabs(n: number): Promise<WDIOBrowserSession> {
        const { remote } = await import("webdriverio");

        vi.mocked(remote).mockResolvedValue(mockDriver as never);

        for (let i = 1; i < n; i++) {
            mockDriver.newWindow.mockResolvedValueOnce({ "contextId": `handle-${i}` });
        }

        const session = new WDIOBrowserSession();

        await session.start({ "browser": "chrome" });

        for (let i = 1; i < n; i++) {
            await session.openTab();
        }

        return session;
    }

    describe("closeTab()", () => {
        it("closing the active (only) tab sets driver to null and activeTab to null", async () => {
            const session = await startWithTabs(1);

            await session.closeTab();

            expect(session.driver).toBeNull();
            expect(session.activeTab).toBeNull();
        });

        it("closing the last tab succeeds even when closeWindow() throws", async () => {
            const session = await startWithTabs(1);

            mockDriver.closeWindow.mockRejectedValue(
                new Error(
                    "All window handles were removed, causing WebdriverIO to close the session.",
                ),
            );

            await expect(session.closeTab()).resolves.not.toThrow();
            expect(session.driver).toBeNull();
            expect(session.activeTab).toBeNull();
            expect(session.tabs).toHaveLength(0);
        });

        it("closing the active tab makes the previous tab active", async () => {
            const session = await startWithTabs(3); // tabs: h0, h1, h2 — active: h2

            await session.closeTab(); // close h2

            expect(session.tabs).toHaveLength(2);
            expect(session.activeTab?.handle).toBe("handle-1");
        });

        it("wraps activeTab to the last position when the active first tab is closed", async () => {
            const session = await startWithTabs(3); // tabs: h0, h1, h2 — active: h2

            await session.switchToTab(0); // make h0 (index 0) active
            await session.closeTab(); // close h0 (active, index 0) → should wrap to h2 (last)

            expect(session.tabs).toHaveLength(2);
            expect(session.activeTab?.handle).toBe("handle-2");
        });

        it("closing a non-active tab by index does not change activeTab", async () => {
            const session = await startWithTabs(3); // active: h2

            await session.closeTab(0); // close tab at index 0 (h0)

            expect(session.activeTab?.handle).toBe("handle-2");
            expect(session.tabs).toHaveLength(2);
        });

        it("closing a non-active tab by index calls switchToWindow for target then back to active", async () => {
            const session = await startWithTabs(3); // active: h2

            await session.closeTab(0); // close h0

            expect(mockDriver.switchToWindow).toHaveBeenCalledWith("handle-0");
            expect(mockDriver.switchToWindow).toHaveBeenCalledWith("handle-2");
        });

        it("closing a non-active tab by name does not change activeTab", async () => {
            const { remote } = await import("webdriverio");

            vi.mocked(remote).mockResolvedValue(mockDriver as never);
            mockDriver.newWindow
                .mockResolvedValueOnce({ "contextId": "handle-1" }) // named-tab
                .mockResolvedValueOnce({ "contextId": "handle-2" }); // becomes active after openTab

            const session = new WDIOBrowserSession();

            await session.start({ "browser": "chrome" });
            await session.openTab("named-tab"); // active = handle-1
            await session.openTab(); // active = handle-2

            await session.closeTab("named-tab"); // close non-active handle-1

            expect(session.activeTab?.handle).toBe("handle-2"); // unchanged
            expect(session.tabs).toHaveLength(2);
        });

        it("throws when the selector does not match any tab", async () => {
            const session = await startWithTabs(2);

            await expect(session.closeTab("nonexistent")).rejects.toThrow(
                `No tab named "nonexistent".`,
            );

            await expect(session.closeTab(99)).rejects.toThrow("No tab at index 99.");
        });
    });

    describe("switchToNextTab()", () => {
        it("advances activeTab to the next tab", async () => {
            const session = await startWithTabs(3); // active: h2

            await session.switchToTab(0); // move to h0 so next is h1 (no wrap)
            await session.switchToNextTab(); // h0 → h1

            expect(session.activeTab?.handle).toBe("handle-1");
        });

        it("wraps from the last tab to the first", async () => {
            const session = await startWithTabs(2); // active: h1

            await session.switchToNextTab(); // wraps to h0

            expect(session.activeTab?.handle).toBe("handle-0");
        });

        it("calls switchToWindow with the correct handle", async () => {
            const session = await startWithTabs(3); // active: h2

            await session.switchToNextTab(); // wraps to h0

            expect(mockDriver.switchToWindow).toHaveBeenCalledWith("handle-0");
        });
    });

    describe("switchToPreviousTab()", () => {
        it("moves activeTab to the previous tab", async () => {
            const session = await startWithTabs(3); // active: h2

            await session.switchToPreviousTab(); // h2 → h1

            expect(session.activeTab?.handle).toBe("handle-1");
        });

        it("wraps from the first tab to the last", async () => {
            const session = await startWithTabs(1); // active: h0

            await session.switchToPreviousTab(); // wraps: h0 is first → last = h0 (only one tab)

            // With a single tab the wrap resolves to itself
            expect(session.activeTab?.handle).toBe("handle-0");
        });

        it("wraps from the first of multiple tabs to the last", async () => {
            const session = await startWithTabs(3); // active: h2

            // Switch back to first tab first
            await session.switchToTab(0); // h0
            mockDriver.switchToWindow.mockClear();

            await session.switchToPreviousTab(); // h0 → h2 (last)

            expect(session.activeTab?.handle).toBe("handle-2");
        });

        it("calls switchToWindow with the correct handle", async () => {
            const session = await startWithTabs(3); // active: h2

            await session.switchToPreviousTab(); // h2 → h1

            expect(mockDriver.switchToWindow).toHaveBeenCalledWith("handle-1");
        });
    });

    describe("switchToTab()", () => {
        it("switches activeTab by numeric index", async () => {
            const session = await startWithTabs(3); // active: h2

            await session.switchToTab(0);

            expect(session.activeTab?.handle).toBe("handle-0");
        });

        it("switches activeTab by name", async () => {
            const { remote } = await import("webdriverio");

            vi.mocked(remote).mockResolvedValue(mockDriver as never);
            mockDriver.newWindow
                .mockResolvedValueOnce({ "contextId": "handle-1" })
                .mockResolvedValueOnce({ "contextId": "handle-2" });

            const session = new WDIOBrowserSession();

            await session.start({ "browser": "chrome" });
            await session.openTab("named-tab"); // handle-1
            await session.openTab(); // handle-2, active

            await session.switchToTab("named-tab");

            expect(session.activeTab?.handle).toBe("handle-1");
        });

        it("calls switchToWindow with the correct handle", async () => {
            const session = await startWithTabs(3); // active: h2

            await session.switchToTab(1); // h1

            expect(mockDriver.switchToWindow).toHaveBeenCalledWith("handle-1");
        });

        it("throws when the numeric selector does not match any tab", async () => {
            const session = await startWithTabs(2);

            await expect(session.switchToTab(99)).rejects.toThrow("No tab at index 99.");
        });

        it("throws when the name selector does not match any tab", async () => {
            const session = await startWithTabs(2);

            await expect(session.switchToTab("ghost")).rejects.toThrow(`No tab named "ghost".`);
        });
    });

    describe("setWindowSize()", () => {
        it("calls driver.setWindowSize() with the given width and height", async () => {
            const session = await startSession();

            await session.setWindowSize(1280, 720);

            expect(mockDriver.setWindowSize).toHaveBeenCalledWith(1280, 720);
        });

        it("throws when width is zero", async () => {
            const session = await startSession();

            await expect(session.setWindowSize(0, 720)).rejects.toThrow(
                "Width must be a positive number.",
            );
        });

        it("throws when width is negative", async () => {
            const session = await startSession();

            await expect(session.setWindowSize(-1, 720)).rejects.toThrow(
                "Width must be a positive number.",
            );
        });

        it("throws when height is zero", async () => {
            const session = await startSession();

            await expect(session.setWindowSize(1280, 0)).rejects.toThrow(
                "Height must be a positive number.",
            );
        });

        it("throws when height is negative", async () => {
            const session = await startSession();

            await expect(session.setWindowSize(1280, -1)).rejects.toThrow(
                "Height must be a positive number.",
            );
        });
    });

    describe("getWindowSize()", () => {
        it("returns the value from driver.getWindowSize()", async () => {
            const { remote } = await import("webdriverio");

            vi.mocked(remote).mockResolvedValue(mockDriver as never);
            mockDriver.getWindowSize.mockResolvedValue({ "width": 1280, "height": 720 });

            const session = new WDIOBrowserSession();

            await session.start({ "browser": "chrome" });

            const size = await session.getWindowSize();

            expect(size).toEqual({ "width": 1280, "height": 720 });
        });
    });

    describe("navigateTo()", () => {
        it("calls driver.url() with the href of the provided URL object", async () => {
            const { remote } = await import("webdriverio");

            vi.mocked(remote).mockResolvedValue(mockDriver as never);

            const session = new WDIOBrowserSession();

            await session.start({ "browser": "chrome" });
            await session.navigateTo(new URL("https://example.com/path?q=1"));

            expect(mockDriver.url).toHaveBeenCalledWith("https://example.com/path?q=1");
        });
    });

    describe("refresh()", () => {
        it("calls driver.refresh()", async () => {
            const { remote } = await import("webdriverio");

            vi.mocked(remote).mockResolvedValue(mockDriver as never);

            const session = new WDIOBrowserSession();

            await session.start({ "browser": "chrome" });
            await session.refresh();

            expect(mockDriver.refresh).toHaveBeenCalledOnce();
        });
    });

    describe("back()", () => {
        it("calls driver.back()", async () => {
            const { remote } = await import("webdriverio");

            vi.mocked(remote).mockResolvedValue(mockDriver as never);

            const session = new WDIOBrowserSession();

            await session.start({ "browser": "chrome" });
            await session.back();

            expect(mockDriver.back).toHaveBeenCalledOnce();
        });
    });

    describe("forward()", () => {
        it("calls driver.forward()", async () => {
            const { remote } = await import("webdriverio");

            vi.mocked(remote).mockResolvedValue(mockDriver as never);

            const session = new WDIOBrowserSession();

            await session.start({ "browser": "chrome" });
            await session.forward();

            expect(mockDriver.forward).toHaveBeenCalledOnce();
        });
    });
});
