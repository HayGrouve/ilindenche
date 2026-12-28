import { expect, findFaults, test } from "./check-page";

/** The checks must fail on a broken page, or a green run means nothing. */
const BROKEN_PAGE = `<!doctype html>
<html>
  <head><title>Broken</title></head>
  <body>
    <main>
      <h1>Broken</h1>
      <img src="/no-such-photo.jpg">
      <p style="color: #ccc; background: #fff">Pale text</p>
      <div style="width: 3000px">Too wide</div>
      <img src="https://example.com/tracker.png" alt="">
      <script>console.error("a console error"); throw new Error("an exception");</script>
    </main>
  </body>
</html>`;

test("a broken page is reported", async ({ page, log }) => {
  await page.route("**/broken-page", (route) =>
    route.fulfill({ contentType: "text/html", body: BROKEN_PAGE })
  );
  await page.goto("/broken-page");
  await page.waitForLoadState("networkidle");

  const report = [...(await findFaults(page)), ...log.problems].join("\n");
  for (const fault of [
    "axe html-has-lang",
    "axe image-alt",
    "axe color-contrast",
    "scrolls sideways: 30",
    "404: ",
    "asks another site: https://example.com/tracker.png",
    "console: a console error",
    "exception: an exception",
  ]) {
    expect(report).toContain(fault);
  }
});
