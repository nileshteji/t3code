import { expect } from "e2e";
import * as Effect from "effect/Effect";

import { T3_HOME } from "../e2e.config.ts";
import { environmentId, rpcClient, runPromise, test, WEB } from "./t3.ts";

test(
  "Local simulators can be disabled independently of an SSH device host",
  WEB,
  async ({ t3, app, screen, browser }) => {
    const origin = app.baseUrl ?? "";
    const environment = await runPromise(environmentId(origin));
    await t3.project("demo");
    await runPromise(
      Effect.gen(function* () {
        const client = yield* rpcClient(T3_HOME, origin);
        yield* client["server.updateSettings"]({
          patch: {
            enableDeviceSupport: true,
            deviceHosts: [{ kind: "ssh", id: "remote", label: "Build Mac", target: "192.0.2.1" }],
          },
        });
      }).pipe(Effect.scoped),
    );

    const url = `/settings/devices?machine=${encodeURIComponent(environment)}#device-sources`;
    await t3.open(url);
    const local = screen.getByRole("switch", "Local simulators");
    await local.tap();
    await browser
      .locator('[role="switch"][aria-label="Local simulators"][aria-checked="false"]')
      .waitFor();
    await t3.open(url);
    await browser
      .locator('[role="switch"][aria-label="Local simulators"][aria-checked="false"]')
      .waitFor();
    await expect(screen.getByText("Build Mac", { exact: true })).toBeVisible();
    await app.screenshot("ssh-device-source");
    await local.tap();
    await browser
      .locator('[role="switch"][aria-label="Local simulators"][aria-checked="true"]')
      .waitFor();
  },
);
