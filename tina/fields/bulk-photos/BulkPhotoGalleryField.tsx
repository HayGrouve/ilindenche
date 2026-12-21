import * as React from "react";
import { Button, GroupListField, useCMS } from "tinacms";
import {
  BULK_PHOTO_ACCEPT,
  createBulkUploadRegistry,
  galleryItemLabel,
  MAX_BULK_PHOTO_MB,
  summarizeUpload,
  type PhotoUploader,
  WAIT_FOR_SAVE_MESSAGE,
} from "./bulk-photo-upload";
import { isFileDrag } from "./stray-drop-guard";
import {
  formInstanceKey,
  watchFormSaveAndReset,
  type WatchableForm,
} from "./form-watch";

type GroupListProps = React.ComponentProps<typeof GroupListField>;

/** Marks a gallery list component, so tests can check every gallery has it. */
export const BULK_PHOTO_UPLOAD_FOLDER = Symbol.for("ilindenche.bulkPhotoUploadFolder");

/** One registry for the whole admin: uploads outlive the list component. */
const registry = createBulkUploadRegistry();

/**
 * True while photos are uploading into any gallery of this form. Tina saves
 * the values as they were when Save was pressed and then resets the form to
 * them, so photos that finish during a save would be dropped: the save is
 * refused until the upload ends (tina/config.ts).
 */
export function isFormUploadingPhotos(form: object): boolean {
  return registry.isUploading(`${formInstanceKey(form)}::`);
}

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
  /** Shown once, right under the button (the GDPR consent reminder). */
  consentNote: string;
}) {
  // Tina passes its list props (`form`, `tinaForm`, …) to a custom list
  // component, but the schema type only promises `field`, `input` and `meta`.
  function BulkPhotoGalleryField(schemaProps: object) {
    const props = schemaProps as GroupListProps;
    const items: unknown[] = Array.isArray(props.input.value)
      ? props.input.value
      : [];
    const field = {
      ...props.field,
      // The consent note is shown at the button instead of under the label.
      description: undefined,
      itemProps: (item: object) => ({
        label: galleryItemLabel(item, items.indexOf(item)),
      }),
    };
    return (
      <BulkPhotoUpload
        tinaForm={props.tinaForm as unknown as WatchableForm}
        uploadFolder={uploadFolder}
        consentNote={consentNote}
        fieldName={props.field.name}
        form={props.form}
      >
        <GroupListField {...props} field={field} />
      </BulkPhotoUpload>
    );
  }
  Object.assign(BulkPhotoGalleryField, {
    [BULK_PHOTO_UPLOAD_FOLDER]: uploadFolder,
  });
  return BulkPhotoGalleryField;
}

interface FinalFormLike {
  mutators: { push: (name: string, value: unknown) => void };
  getState?: () => { submitting?: boolean };
}

function BulkPhotoUpload({
  children,
  tinaForm,
  uploadFolder,
  consentNote,
  fieldName,
  form,
}: {
  /** Tina's photo list: part of the drop area, so a near miss still lands. */
  children: React.ReactNode;
  tinaForm: WatchableForm;
  uploadFolder: string;
  consentNote: string;
  fieldName: string;
  form: FinalFormLike;
}) {
  const cms = useCMS();
  // Keyed by the form object: every new document is a fresh form, so an
  // abandoned upload in an earlier one never shows up or blocks here.
  const formKey = `${formInstanceKey(tinaForm)}::`;
  const uploadKey = `${formKey}${fieldName}`;
  const inputRef = React.useRef<HTMLInputElement>(null);
  const noteId = React.useId();
  const [isDragOver, setIsDragOver] = React.useState(false);
  const state = React.useSyncExternalStore(
    registry.subscribe,
    () => registry.get(uploadKey),
    () => registry.get(uploadKey)
  );
  const isUploading = state.status === "uploading";

  // A real save or reset makes the summary („Запазете промените…“, failed
  // files) out of date. Watched for the form's life, not this component's.
  React.useEffect(() => {
    watchFormSaveAndReset(tinaForm, () => registry.clearSummaries(formKey));
  }, [tinaForm, formKey]);

  const startUpload = async (fileList: FileList | null): Promise<boolean> => {
    const files = fileList ? Array.from(fileList) : [];
    if (files.length > 0 && form.getState?.().submitting) {
      registry.showNotice(uploadKey, WAIT_FOR_SAVE_MESSAGE);
      return false;
    }
    const store = cms.media.store;
    const uploader: PhotoUploader = {
      // The store itself, not cms.media.persist: that one also opens Tina's
      // English "Failed to upload file(s)" alert for every failed photo,
      // while the list below already explains each failure in Bulgarian.
      persist: async (media) => {
        const uploaded = await store.persist(media);
        cms.events.dispatch({
          type: "media:upload:success",
          uploaded: media,
          media: uploaded,
        });
        return uploaded;
      },
      parse:
        typeof store.parse === "function"
          ? (media) => store.parse?.(media as Parameters<NonNullable<typeof store.parse>>[0])
          : undefined,
    };
    return registry.run(uploadKey, files, {
      directory: uploadFolder,
      uploader,
      onItem: (item) => form.mutators.push(fieldName, item),
    });
  };

  const onInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    void startUpload(event.target.files).finally(() => {
      // Lets the same photos be chosen again after a failure.
      if (inputRef.current) inputRef.current.value = "";
    });
  };

  const onDrop = (event: React.DragEvent<HTMLDivElement>) => {
    if (!isFileDrag(event.nativeEvent)) return;
    event.preventDefault();
    setIsDragOver(false);
    void startUpload(event.dataTransfer.files);
  };

  const onDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget.contains(next)) return;
    setIsDragOver(false);
  };

  const onDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    if (!isFileDrag(event.nativeEvent)) return;
    event.preventDefault();
    // Always "copy": a drop during an upload must arrive to explain the wait.
    event.dataTransfer.dropEffect = "copy";
    if (!isUploading) setIsDragOver(true);
  };

  const onButtonClick = () => {
    if (registry.remindToWait(uploadKey)) return;
    inputRef.current?.click();
  };

  return (
    <div
      data-bulk-photo-field={fieldName}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      style={{
        width: "100%",
        minWidth: 0,
        borderRadius: "8px",
        outline: isDragOver ? "2px dashed #C2410C" : "none",
        outlineOffset: "2px",
        backgroundColor: isDragOver ? "#FFF7ED" : undefined,
      }}
    >
      {children}
      <div
        data-bulk-photo-upload={fieldName}
        style={{
          boxSizing: "border-box",
          // Lines up with Tina's field padding (px-2) under the list.
          margin: "-8px 8px 20px",
          width: "calc(100% - 16px)",
          padding: "12px",
          borderRadius: "6px",
          border: `1.5px dashed ${isDragOver ? "#C2410C" : "#E5E7EB"}`,
          backgroundColor: isDragOver ? "#FFF7ED" : "#FFFFFF",
          display: "flex",
          flexDirection: "column",
          gap: "8px",
          color: "#374151",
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
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "8px 12px",
          }}
        >
          {/* Tina's own primary (Save) button style. Not `disabled` while
              uploading, so a click can still explain why nothing happens. */}
          <Button
            type="button"
            variant="primary"
            size="small"
            onClick={onButtonClick}
            aria-disabled={isUploading || undefined}
            aria-describedby={noteId}
            className={isUploading ? "opacity-70 cursor-wait" : ""}
          >
            Добавете няколко снимки
          </Button>
          <span style={{ ...TEXT_STYLE, color: "#6B7280" }}>
            …или плъзнете снимките тук (JPEG, PNG или WebP, до {MAX_BULK_PHOTO_MB}{" "}
            MB)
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
          {state.status === "uploading"
            ? `Качване ${state.current} от ${state.total}…`
            : state.status === "done"
              ? summarizeUpload(state.result)
              : null}
          {state.notice ? (
            <strong style={{ display: "block", fontWeight: 600 }}>
              {state.notice}
            </strong>
          ) : null}
        </div>
        {state.status === "done" && state.result.problems.length > 0 ? (
          <ul
            role="alert"
            style={{
              ...TEXT_STYLE,
              paddingLeft: "18px",
              listStyle: "disc",
              color: "#B91C1C",
            }}
          >
            {state.result.problems.map((problem, index) => (
              <li key={`${problem.fileName}-${index}`}>{problem.message}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
