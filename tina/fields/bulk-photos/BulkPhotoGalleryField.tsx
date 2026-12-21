import * as React from "react";
import { GroupListField, useCMS } from "tinacms";
import {
  BULK_PHOTO_ACCEPT,
  MAX_BULK_PHOTO_MB,
  summarizeUpload,
  uploadPhotos,
  type BulkUploadResult,
  type PhotoUploader,
} from "./bulk-photo-upload";

type GroupListProps = React.ComponentProps<typeof GroupListField>;

const GREEN = "#1A6340";
const INK = "#132E20";

const TEXT_STYLE: React.CSSProperties = {
  margin: 0,
  fontSize: "12.5px",
  lineHeight: 1.45,
  whiteSpace: "normal",
  overflowWrap: "anywhere",
};

/**
 * A gallery (list of photos) with Tina's usual list plus a
 * „Добавете няколко снимки“ button: choose or drop several photos and each
 * one is uploaded into `uploadFolder` and added as a new photo at the end.
 * Only the list's own value changes, so nothing extra is saved.
 */
export function createBulkPhotoGalleryField({
  uploadFolder,
  consentNote,
}: {
  uploadFolder: string;
  /** Shown right under the button (the GDPR consent reminder). */
  consentNote: string;
}) {
  // Tina passes its list props (`form`, `tinaForm`, …) to a custom list
  // component, but the schema type only promises `field`, `input` and `meta`.
  function BulkPhotoGalleryField(schemaProps: object) {
    const props = schemaProps as GroupListProps;
    return (
      <div style={{ width: "100%", minWidth: 0 }}>
        <GroupListField {...props} />
        <BulkPhotoUpload
          uploadFolder={uploadFolder}
          consentNote={consentNote}
          fieldName={props.field.name}
          form={props.form}
        />
      </div>
    );
  }
  return BulkPhotoGalleryField;
}

function BulkPhotoUpload({
  uploadFolder,
  consentNote,
  fieldName,
  form,
}: {
  uploadFolder: string;
  consentNote: string;
  fieldName: string;
  form: GroupListProps["form"];
}) {
  const cms = useCMS();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const noteId = React.useId();
  const [progress, setProgress] = React.useState<{
    current: number;
    total: number;
  } | null>(null);
  const [result, setResult] = React.useState<BulkUploadResult | null>(null);
  const [isDragOver, setIsDragOver] = React.useState(false);
  const isUploading = progress !== null;
  /** Blocks a second drop that arrives before React re-renders. */
  const busyRef = React.useRef(false);

  const startUpload = async (fileList: FileList | null) => {
    const files = fileList ? Array.from(fileList) : [];
    if (files.length === 0 || busyRef.current) return;
    busyRef.current = true;
    setResult(null);
    setProgress({ current: 0, total: files.length });
    const store = cms.media.store as { parse?: PhotoUploader["parse"] };
    const uploader: PhotoUploader = {
      persist: (media) => cms.media.persist(media),
      parse:
        typeof store?.parse === "function"
          ? (media) => store.parse?.(media)
          : undefined,
    };
    try {
      const outcome = await uploadPhotos({
        files,
        directory: uploadFolder,
        uploader,
        onProgress: (current, total) => setProgress({ current, total }),
        onItem: (item) => form.mutators.push(fieldName, item),
      });
      setResult(outcome);
    } finally {
      busyRef.current = false;
      setProgress(null);
    }
  };

  const onInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { files } = event.target;
    void startUpload(files).finally(() => {
      // Lets the same photos be chosen again after a failure.
      if (inputRef.current) inputRef.current.value = "";
    });
  };

  const onDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragOver(false);
    void startUpload(event.dataTransfer.files);
  };

  const onDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    if (!Array.from(event.dataTransfer.types).includes("Files")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = isUploading ? "none" : "copy";
    if (!isUploading) setIsDragOver(true);
  };

  return (
    <div
      data-bulk-photo-upload={fieldName}
      onDragOver={onDragOver}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={onDrop}
      style={{
        boxSizing: "border-box",
        // Lines up with Tina's field padding (px-2) under the list.
        margin: "-8px 8px 20px",
        width: "calc(100% - 16px)",
        padding: "12px",
        borderRadius: "10px",
        border: `1.5px dashed ${isDragOver ? GREEN : "#C8D9CE"}`,
        backgroundColor: isDragOver ? "#E6F2EA" : "#F6FAF7",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        color: INK,
      }}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={BULK_PHOTO_ACCEPT}
        onChange={onInputChange}
        tabIndex={-1}
        aria-hidden="true"
        style={{ display: "none" }}
      />
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 12px" }}>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isUploading}
          aria-describedby={noteId}
          style={{
            padding: "8px 14px",
            borderRadius: "999px",
            border: "none",
            backgroundColor: isUploading ? "#94A3B8" : GREEN,
            color: "#FFFFFF",
            fontSize: "13px",
            fontWeight: 600,
            cursor: isUploading ? "wait" : "pointer",
          }}
        >
          Добавете няколко снимки
        </button>
        <span style={{ ...TEXT_STYLE, color: "#475569" }}>
          или пуснете снимките тук (JPEG, PNG или WebP, до {MAX_BULK_PHOTO_MB} MB)
        </span>
      </div>
      <p
        id={noteId}
        style={{
          ...TEXT_STYLE,
          padding: "6px 8px",
          borderRadius: "6px",
          border: "1px solid #FCD34D",
          backgroundColor: "#FFFBEB",
          color: "#78350F",
        }}
      >
        {consentNote}
      </p>
      <div role="status" aria-live="polite" style={TEXT_STYLE}>
        {progress
          ? `Качване ${Math.max(progress.current, 1)} от ${progress.total}…`
          : result
            ? summarizeUpload(result)
            : null}
      </div>
      {result && result.problems.length > 0 ? (
        <ul
          role="alert"
          style={{
            ...TEXT_STYLE,
            paddingLeft: "18px",
            listStyle: "disc",
            color: "#B91C1C",
          }}
        >
          {result.problems.map((problem, index) => (
            <li key={`${problem.fileName}-${index}`}>{problem.message}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
