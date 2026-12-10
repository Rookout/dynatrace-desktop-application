import {dialog} from "electron";
import path from "path";

const PROTOCOLS = ["dynatrace"];

export const initDeeplinks = (app: Electron.App) => {
    PROTOCOLS.forEach(protocol => {
        if (!process.defaultApp) {
            app.setAsDefaultProtocolClient(protocol);
            return;
        }
        if (process.argv.length >= 2) {
            app.setAsDefaultProtocolClient(protocol, process.execPath, [path.resolve(process.argv[1])]);
        }
    });

    app.on("open-url", deeplinkHandler);
};

// Shows the "now running" notice only when the user started the app manually; stays silent when
// the OS started it on login/startup. Call it only after the local server is listening.
export const showRunningNoticeIfManualStart = (app: Electron.App) => {
    if (!wasStartedByOs(app)) {
        deeplinkHandler();
    }
};

const wasStartedByOs = (app: Electron.App): boolean => {
    // Linux and Windows autostart entries pass --hidden; macOS login items don't, but report
    // wasOpenedAtLogin (not supported on Linux).
    return process.argv.includes("--hidden") || app.getLoginItemSettings().wasOpenedAtLogin;
};

// Informational notice only: it must never block, delay, or depend on the local server (port 44512).
// Keep it asynchronous (not showMessageBoxSync, which blocks the main process) and show it only
// after the server is up: on macOS even the async dialog blocks startup until dismissed. Before,
// an autostarted app (e.g. Ubuntu 24) waited on it with nobody to click OK, so the port never opened.
export const deeplinkHandler = () => {
    dialog
        .showMessageBox({title: "Dynatrace Desktop App", message: "Dynatrace Desktop App is now running"})
        .catch(err => console.error("failed to show the 'now running' dialog", err));
};
