import * as React from "react";
import { toTelHref } from "./format-bg";
import { splitPhoneNumbers } from "./phone-text";

/** Text with every phone number in it turned into a `tel:` link. */
export function PhoneLinkedText({ text }: { text: string }) {
  return (
    <>
      {splitPhoneNumbers(text).map((part, index) =>
        part.kind === "phone" ? (
          <a
            key={index}
            href={toTelHref(part.value)}
            className="link-inline whitespace-nowrap tabular-nums"
          >
            {part.value}
          </a>
        ) : (
          <React.Fragment key={index}>{part.value}</React.Fragment>
        )
      )}
    </>
  );
}
