"use client";

import React, { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Trash2,
  Video,
} from "lucide-react";
import {
  deleteRefundEvidence,
  isVideoEvidence,
  MAX_EVIDENCE_IMAGE_SIZE,
  MAX_EVIDENCE_VIDEO_SIZE,
  MAX_RETURN_IMAGES,
  MAX_RETURN_VIDEOS,
  MIN_RETURN_IMAGES,
  MIN_RETURN_VIDEOS,
  uploadRefundEvidence,
  type RefundEvidence,
} from "@/lib/refundApi";
import { Button } from "@/components/ui/button";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];

const inferIsVideoFile = (file: File): boolean => {
  const ct = (file.type || "").toLowerCase();
  if (ALLOWED_VIDEO_TYPES.includes(ct)) return true;
  if (ALLOWED_IMAGE_TYPES.includes(ct)) return false;
  const name = file.name.toLowerCase();
  return name.endsWith(".mp4") || name.endsWith(".mov") || name.endsWith(".webm");
};

const inferIsImageFile = (file: File): boolean => {
  const ct = (file.type || "").toLowerCase();
  if (ALLOWED_IMAGE_TYPES.includes(ct)) return true;
  const name = file.name.toLowerCase();
  return (
    name.endsWith(".jpg") ||
    name.endsWith(".jpeg") ||
    name.endsWith(".png") ||
    name.endsWith(".webp")
  );
};

const formatFileSize = (bytes?: number | null): string => {
  if (!bytes || bytes <= 0) return "";
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.round(bytes / 1024)} KB`;
};

interface UploadFeedback {
  name: string;
  status: "uploading" | "success" | "error";
  message?: string;
}

interface RefundEvidenceUploaderProps {
  /** Existing uploaded evidences (draft or already attached) */
  evidences: RefundEvidence[];
  /** Called whenever the evidence list changes */
  onChange: (next: RefundEvidence[]) => void;
  /** Optional refundId: when provided, uploads directly as supplement to that refund */
  refundId?: number;
  /** Optional callback after supplement upload succeeds */
  onSupplemented?: () => void;
  /** Show strict minimum requirement checklist (3 images + 1 video) for new return requests */
  requireReturnMinimum?: boolean;
  disabled?: boolean;
}

export default function RefundEvidenceUploader({
  evidences,
  onChange,
  refundId,
  onSupplemented,
  requireReturnMinimum = false,
  disabled = false,
}: RefundEvidenceUploaderProps) {
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const [feedbacks, setFeedbacks] = useState<UploadFeedback[]>([]);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);

  const imageEvidences = evidences.filter((ev) => !isVideoEvidence(ev));
  const videoEvidences = evidences.filter((ev) => isVideoEvidence(ev));
  const remainingImageSlots = Math.max(0, MAX_RETURN_IMAGES - imageEvidences.length);
  const remainingVideoSlots = Math.max(0, MAX_RETURN_VIDEOS - videoEvidences.length);

  const imagesOk = imageEvidences.length >= MIN_RETURN_IMAGES;
  const videosOk = videoEvidences.length >= MIN_RETURN_VIDEOS;

  const handleSelectFiles = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: "image" | "video"
  ) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;

    const currentImagesCount = imageEvidences.length;
    const currentVideosCount = videoEvidences.length;
    const nextFeedbacks: UploadFeedback[] = [];
    const filesToUpload: File[] = [];

    let queuedImages = 0;
    let queuedVideos = 0;

    for (const file of files) {
      if (kind === "image") {
        if (!inferIsImageFile(file)) {
          nextFeedbacks.push({
            name: file.name,
            status: "error",
            message: "Định dạng ảnh không hỗ trợ (chỉ nhận JPG, PNG, WEBP)",
          });
          continue;
        }
        if (file.size > MAX_EVIDENCE_IMAGE_SIZE) {
          nextFeedbacks.push({
            name: file.name,
            status: "error",
            message: "Dung lượng ảnh vượt quá giới hạn 5MB",
          });
          continue;
        }
        if (currentImagesCount + queuedImages >= MAX_RETURN_IMAGES) {
          nextFeedbacks.push({
            name: file.name,
            status: "error",
            message: `Tối đa ${MAX_RETURN_IMAGES} ảnh minh chứng`,
          });
          continue;
        }
        queuedImages++;
      } else {
        if (!inferIsVideoFile(file)) {
          nextFeedbacks.push({
            name: file.name,
            status: "error",
            message: "Định dạng video không hỗ trợ (chỉ nhận MP4, MOV, WEBM)",
          });
          continue;
        }
        if (file.size > MAX_EVIDENCE_VIDEO_SIZE) {
          nextFeedbacks.push({
            name: file.name,
            status: "error",
            message: "Dung lượng video vượt quá giới hạn 50MB",
          });
          continue;
        }
        if (currentVideosCount + queuedVideos >= MAX_RETURN_VIDEOS) {
          nextFeedbacks.push({
            name: file.name,
            status: "error",
            message: `Tối đa ${MAX_RETURN_VIDEOS} video minh chứng`,
          });
          continue;
        }
        queuedVideos++;
      }

      filesToUpload.push(file);
      nextFeedbacks.push({
        name: file.name,
        status: "uploading",
        message: kind === "video" ? "Đang tải video lên..." : "Đang tải ảnh lên...",
      });
    }

    setFeedbacks(nextFeedbacks);
    if (filesToUpload.length === 0) return;

    setUploading(true);
    let updatedList = [...evidences];
    let anySuccess = false;

    for (const file of filesToUpload) {
      const res = await uploadRefundEvidence(file, refundId);
      if (res.success && res.evidence) {
        updatedList = [...updatedList, res.evidence];
        anySuccess = true;
        setFeedbacks((prev) =>
          prev.map((item) =>
            item.name === file.name
              ? { ...item, status: "success", message: "Đã tải lên" }
              : item
          )
        );
      } else {
        setFeedbacks((prev) =>
          prev.map((item) =>
            item.name === file.name
              ? { ...item, status: "error", message: res.message || "Tải lên thất bại" }
              : item
          )
        );
      }
    }

    setUploading(false);
    onChange(updatedList);
    if (anySuccess && onSupplemented) {
      onSupplemented();
    }
  };

  const handleRemove = async (evidence: RefundEvidence) => {
    setDeletingId(evidence.id);
    const res = await deleteRefundEvidence(evidence.id);
    setDeletingId(null);
    if (res.success) {
      onChange(evidences.filter((item) => item.id !== evidence.id));
    } else {
      setFeedbacks((prev) => [
        ...prev,
        {
          name: evidence.fileName || `#${evidence.id}`,
          status: "error",
          message: res.message || "Không thể xóa minh chứng",
        },
      ]);
    }
  };

  return (
    <div className="space-y-3.5 font-vietnam">
      {/* Header & Checklist */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-slate-800">
            Minh chứng sản phẩm{" "}
            {requireReturnMinimum && (
              <span className="text-red-500 font-normal text-xs">(Bắt buộc)</span>
            )}
          </p>
          <span className="text-[11px] text-slate-400">
            Tối đa {MAX_RETURN_IMAGES} ảnh & {MAX_RETURN_VIDEOS} video
          </span>
        </div>

        {requireReturnMinimum && (
          <div className="flex flex-wrap gap-2">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${
                imagesOk
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-amber-50 text-amber-700 border-amber-200"
              }`}
            >
              {imagesOk ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              )}
              Ảnh sản phẩm: {imageEvidences.length}/{MIN_RETURN_IMAGES} (bắt buộc)
            </span>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${
                videosOk
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-amber-50 text-amber-700 border-amber-200"
              }`}
            >
              {videosOk ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              )}
              Video sản phẩm: {videoEvidences.length}/{MIN_RETURN_VIDEOS} (bắt buộc)
            </span>
          </div>
        )}
      </div>

      {/* Image Upload Section */}
      <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-slate-700">
              Hình ảnh ({imageEvidences.length}/{MAX_RETURN_IMAGES})
            </p>
            <p className="text-[11px] text-slate-400">
              JPG, PNG, WEBP · Tối đa 5MB/ảnh
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled || uploading || remainingImageSlots === 0}
            onClick={() => imageInputRef.current?.click()}
            className="shrink-0 text-xs h-8 bg-white"
          >
            {uploading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Đang tải...
              </>
            ) : (
              <>
                <ImagePlus className="w-3.5 h-3.5 mr-1.5" />
                Thêm ảnh
              </>
            )}
          </Button>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(e) => void handleSelectFiles(e, "image")}
            className="hidden"
          />
        </div>

        {imageEvidences.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {imageEvidences.map((ev) => (
              <div
                key={ev.id}
                className="group relative aspect-square rounded-lg overflow-hidden border border-slate-200 bg-white"
              >
                <a
                  href={ev.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full h-full"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={ev.url}
                    alt={ev.fileName || "Ảnh minh chứng"}
                    className="w-full h-full object-cover"
                  />
                </a>
                {!disabled && (
                  <button
                    type="button"
                    disabled={deletingId === ev.id}
                    onClick={() => void handleRemove(ev)}
                    title="Xóa ảnh"
                    className="absolute top-1 right-1 p-1 rounded-full bg-black/65 text-white hover:bg-red-600 transition-colors"
                  >
                    {deletingId === ev.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Trash2 className="w-3 h-3" />
                    )}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Video Upload Section */}
      <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-slate-700">
              Video sản phẩm / mở hộp ({videoEvidences.length}/{MAX_RETURN_VIDEOS})
            </p>
            <p className="text-[11px] text-slate-400">
              MP4, MOV, WEBM · Tối đa 50MB/video
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled || uploading || remainingVideoSlots === 0}
            onClick={() => videoInputRef.current?.click()}
            className="shrink-0 text-xs h-8 bg-white"
          >
            {uploading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Đang tải...
              </>
            ) : (
              <>
                <Video className="w-3.5 h-3.5 mr-1.5" />
                Thêm video
              </>
            )}
          </Button>
          <input
            ref={videoInputRef}
            type="file"
            accept="video/mp4,video/quicktime,video/webm"
            onChange={(e) => void handleSelectFiles(e, "video")}
            className="hidden"
          />
        </div>

        {videoEvidences.length > 0 && (
          <div className="space-y-2">
            {videoEvidences.map((ev) => (
              <div
                key={ev.id}
                className="relative rounded-lg overflow-hidden border border-slate-200 bg-black"
              >
                <video
                  src={ev.url}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full max-h-52 object-contain bg-black"
                />
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-white border-t border-slate-200 text-[11px] text-slate-600">
                  <span className="truncate font-medium">
                    {ev.fileName || "Video minh chứng"}
                    {ev.fileSize ? ` · ${formatFileSize(ev.fileSize)}` : ""}
                  </span>
                  {!disabled && (
                    <button
                      type="button"
                      disabled={deletingId === ev.id}
                      onClick={() => void handleRemove(ev)}
                      title="Xóa video"
                      className="inline-flex items-center gap-1 text-red-600 hover:text-red-700 font-medium shrink-0"
                    >
                      {deletingId === ev.id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Trash2 className="w-3 h-3" />
                      )}
                      Xóa
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Per-file feedback list (UC06 alternative flow) */}
      {feedbacks.length > 0 && (
        <div className="space-y-1">
          {feedbacks.map((fb, idx) => (
            <div
              key={`${fb.name}-${idx}`}
              className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md ${
                fb.status === "error"
                  ? "bg-red-50 text-red-700"
                  : fb.status === "success"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-slate-50 text-slate-600"
              }`}
            >
              {fb.status === "uploading" && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
              {fb.status === "success" && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
              {fb.status === "error" && <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
              <span className="truncate font-medium">{fb.name}</span>
              {fb.message && <span className="shrink-0">— {fb.message}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
