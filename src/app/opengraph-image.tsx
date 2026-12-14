import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { getSiteSettings } from "@/lib/content";
import { DEFAULT_OG_IMAGE } from "@/lib/seo";

/**
 * Site-wide share image (Viber, Facebook, Messenger): the courtyard of
 * Сграда 2 above the kindergarten name. Rendered once at build time.
 * Pages with their own cover photo replace it in their `openGraph.images`.
 */

export const alt = DEFAULT_OG_IMAGE.alt;
export const size = {
  width: DEFAULT_OG_IMAGE.width,
  height: DEFAULT_OG_IMAGE.height,
};
export const contentType = DEFAULT_OG_IMAGE.type;

const FONT_DIR = path.join(process.cwd(), "src/components/seo/fonts");

async function loadFont(file: string): Promise<Buffer> {
  return readFile(path.join(FONT_DIR, file));
}

const PHOTO_HEIGHT = 372;

export default async function OpengraphImage() {
  const settings = getSiteSettings();
  const [photo, cyr400, lat400, cyr800, lat800] = await Promise.all([
    readFile(path.join(process.cwd(), "public/images/sgrada-2.jpg")),
    loadFont("sofia-sans-cyrillic-400-normal.woff"),
    loadFont("sofia-sans-latin-400-normal.woff"),
    loadFont("sofia-sans-cyrillic-800-normal.woff"),
    loadFont("sofia-sans-latin-800-normal.woff"),
  ]);
  const photoSrc = `data:image/jpeg;base64,${photo.toString("base64")}`;

  return new ImageResponse(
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
        <img
          src={photoSrc}
          alt=""
          width={size.width}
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
      ...size,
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
}
