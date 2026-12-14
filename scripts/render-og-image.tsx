/**
 * Renders the site-wide share image (Viber, Facebook, Messenger) to
 * `public/images/og-ilindenche.jpg`: the courtyard of Сграда 2 above the
 * kindergarten name. A static JPEG keeps the image small (a generated PNG of
 * the photo weighed ~900 KB) and gives it one stable URL on every page.
 *
 * Run after changing the photo, `shortName` or the district in
 * `content/settings/site.json`:
 *
 *   pnpm og:image
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
// Classic JSX transform under tsx: `React` must be in scope.
import * as React from "react";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { getSiteSettings } from "../src/lib/content";
import { DEFAULT_OG_IMAGE } from "../src/lib/seo";

const ROOT = process.cwd();
const FONT_DIR = path.join(ROOT, "src/components/seo/fonts");
const PHOTO = path.join(ROOT, "public/images/sgrada-2.jpg");
const OUTPUT = path.join(ROOT, "public", DEFAULT_OG_IMAGE.url);
const PHOTO_HEIGHT = 372;

async function main() {
  const settings = getSiteSettings();
  const { width, height } = DEFAULT_OG_IMAGE;
  const font = (file: string) => readFile(path.join(FONT_DIR, file));
  const [photo, cyr400, lat400, cyr800, lat800] = await Promise.all([
    readFile(PHOTO),
    font("sofia-sans-cyrillic-400-normal.woff"),
    font("sofia-sans-latin-400-normal.woff"),
    font("sofia-sans-cyrillic-800-normal.woff"),
    font("sofia-sans-latin-800-normal.woff"),
  ]);
  const photoSrc = `data:image/jpeg;base64,${photo.toString("base64")}`;

  const png = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          backgroundColor: "#1A6340",
          fontFamily: "Sofia Sans Cyrillic, Sofia Sans Latin",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- satori markup, not a page */}
        <img
          src={photoSrc}
          alt=""
          width={width}
          height={PHOTO_HEIGHT}
          style={{ objectFit: "cover", objectPosition: "50% 60%" }}
        />
        <div style={{ display: "flex", height: 8, backgroundColor: "#F3B53F" }} />
        <div
          style={{
            display: "flex",
            flex: 1,
            flexDirection: "column",
            justifyContent: "center",
            padding: "0 72px",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 84,
              fontWeight: 800,
              color: "#FFFFFF",
              lineHeight: 1,
              letterSpacing: "-0.01em",
            }}
          >
            {settings.shortName}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 18,
              fontSize: 34,
              fontWeight: 400,
              color: "#DFEBD3",
            }}
          >
            {`Общинска детска градина · ${settings.building1.district}, София`}
          </div>
        </div>
      </div>
    ),
    {
      width,
      height,
      fonts: [
        // Fontsource splits Sofia Sans by script: Cyrillic letters come from
        // the first family, digits and „“ punctuation from the second.
        { name: "Sofia Sans Cyrillic", data: cyr400, weight: 400, style: "normal" },
        { name: "Sofia Sans Cyrillic", data: cyr800, weight: 800, style: "normal" },
        { name: "Sofia Sans Latin", data: lat400, weight: 400, style: "normal" },
        { name: "Sofia Sans Latin", data: lat800, weight: 800, style: "normal" },
      ],
    }
  );

  const jpeg = await sharp(Buffer.from(await png.arrayBuffer()))
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer();
  await writeFile(OUTPUT, jpeg);
  console.log(
    `${path.relative(ROOT, OUTPUT)}: ${width}×${height}, ${Math.round(jpeg.length / 1024)} KB`
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
