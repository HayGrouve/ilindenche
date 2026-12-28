// @vitest-environment node
import http from "node:http";
import type { AddressInfo } from "node:net";
import type { NextApiRequest, NextApiResponse } from "next";
import { createMediaHandler } from "next-tinacms-s3/dist/handlers";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { withUploadSizeLimit } from "@/lib/media-upload";
import { MAX_DOCUMENT_MB, MAX_PHOTO_MB } from "@/lib/upload-limits";

const MB = 1024 * 1024;

/** Storage in which no file exists yet, so the library gives out an address. */
let storage: http.Server;
let endpoint: string;
let authorized = true;

beforeAll(async () => {
  storage = http.createServer((_req, res) => {
    res.statusCode = 404;
    res.end();
  });
  await new Promise<void>((resolve) => storage.listen(0, "127.0.0.1", resolve));
  endpoint = `http://127.0.0.1:${(storage.address() as AddressInfo).port}`;
});

afterAll(() => new Promise((resolve) => storage.close(resolve)));

async function request(
  query: Record<string, string | string[]>,
  method = "GET"
): Promise<{ status: number; body: Record<string, string> }> {
  const config = {
    credentials: { accessKeyId: "test", secretAccessKey: "test" },
    region: "auto",
    endpoint,
    forcePathStyle: true,
  };
  const handler = withUploadSizeLimit(
    createMediaHandler({
      config,
      bucket: "media",
      authorized: async () => authorized,
    }),
    { config, bucket: "media" }
  );
  const result = { status: 200, body: {} as Record<string, string> };
  const res = {
    status(code: number) {
      result.status = code;
      return res;
    },
    json(body: Record<string, string>) {
      result.body = body;
    },
    end: vi.fn(),
  };
  await handler(
    { method, query } as unknown as NextApiRequest,
    res as unknown as NextApiResponse
  );
  return result;
}

const PDF = { key: "documents/otchet.pdf", contentType: "application/pdf" };
const PHOTO = { key: "events/snimka.webp", contentType: "image/webp" };

describe("upload addresses from /api/s3", () => {
  it("are signed for exactly the announced size and type", async () => {
    const { status, body } = await request({ ...PDF, size: String(MAX_DOCUMENT_MB * MB) });
    expect(status).toBe(200);
    const url = new URL(body.signedUrl);
    expect(url.pathname).toBe("/media/documents/otchet.pdf");
    expect(url.searchParams.get("X-Amz-SignedHeaders")).toBe(
      "content-length;content-type;host"
    );
    expect(url.searchParams.has("x-amz-checksum-crc32")).toBe(false);
    expect(body.headers).toEqual({ "Content-Type": "application/pdf" });
    expect(body.src).toMatch(/documents\/otchet\.pdf$/);
  });

  it("differ for another size", async () => {
    const signature = async (size: string) =>
      new URL((await request({ ...PDF, size })).body.signedUrl).searchParams.get(
        "X-Amz-Signature"
      );
    vi.useFakeTimers({ now: new Date("2026-01-01T00:00:00Z"), toFake: ["Date"] });
    try {
      expect(await signature("100")).toBe(await signature("100"));
      expect(await signature("100")).not.toBe(await signature("101"));
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([
    ["a document", PDF, MAX_DOCUMENT_MB],
    ["a photo", PHOTO, MAX_PHOTO_MB],
    // The library reads the type in lower case, so the limit must too.
    ["a photo with an odd type", { ...PHOTO, contentType: " IMAGE/webp " }, MAX_PHOTO_MB],
  ])("are refused for %s over the limit", async (_name, file, limit) => {
    expect((await request({ ...file, size: String(limit * MB) })).status).toBe(200);
    const { status, body } = await request({ ...file, size: String(limit * MB + 1) });
    expect(status).toBe(413);
    expect(body.signedUrl).toBeUndefined();
    expect(body.message).toContain(`до ${limit} MB`);
    expect(body.message).toMatch(/твърде голям/);
  });

  it.each([undefined, "", "0", "-1", "1e3", "12.5", "abc", ["1", "99999999999"]])(
    "are refused when the size is %j",
    async (size) => {
      const { status, body } = await request(
        size === undefined ? { ...PDF } : { ...PDF, size }
      );
      expect(status).toBe(400);
      expect(body.signedUrl).toBeUndefined();
      expect(body.message).toMatch(/Презаредете редактора/);
    }
  );

  it.each(["documents/../otchet.pdf", "./otchet.pdf", "documents//otchet.pdf"])(
    "are refused for the path %j",
    async (key) => {
      const { status, body } = await request({ ...PDF, key, size: "10" });
      expect(status).toBe(400);
      expect(body.signedUrl).toBeUndefined();
    }
  );

  it("are refused without a login, before the size is looked at", async () => {
    authorized = false;
    try {
      const { status, body } = await request({ ...PDF, size: String(99 * MB) });
      expect(status).toBe(401);
      expect(body.signedUrl).toBeUndefined();
    } finally {
      authorized = true;
    }
  });

  it("keep the library's own refusals", async () => {
    const { status, body } = await request({
      key: "documents/a.html",
      contentType: "text/html",
      size: "10",
    });
    expect(status).toBe(415);
    expect(body.signedUrl).toBeUndefined();
  });
});
