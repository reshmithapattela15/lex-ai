"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload as UploadIcon,
  FileText,
  File,
  X,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Trash2,
  Eye,
  Sparkles,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useAppStore } from "@/lib/store";
import { toast } from "sonner";

interface UploadItem {
  id: string;
  file: File;
  progress: number;
  status: "uploading" | "processing" | "done" | "error";
  documentId?: string;
  error?: string;
}

interface StoredDoc {
  id: string;
  title: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  status: string;
  docType: string | null;
  riskScore: string | null;
  createdAt: string;
}

export function UploadView() {
  const [dragActive, setDragActive] = useState(false);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [documents, setDocuments] = useState<StoredDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { setDashboardView, setSelectedDocumentId } = useAppStore();

  const loadDocuments = useCallback(async () => {
    try {
      const res = await fetch("/api/documents/list");
      const data = await res.json();
      setDocuments(data.documents || []);
    } catch {
      toast.error("Failed to load documents");
    } finally {
      setLoading(false);
    }
  }, []);

  // Load on mount
  useEffect(() => {
    loadDocuments();
  }, []);

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return;

      const newUploads: UploadItem[] = Array.from(files).map((file) => ({
        id: Math.random().toString(36).slice(2),
        file,
        progress: 0,
        status: "uploading" as const,
      }));

      setUploads((prev) => [...prev, ...newUploads]);

      // Upload each file
      for (const item of newUploads) {
        // Simulate progress
        const progressInterval = setInterval(() => {
          setUploads((prev) =>
            prev.map((u) =>
              u.id === item.id && u.progress < 90
                ? { ...u, progress: u.progress + 10 }
                : u
            )
          );
        }, 200);

        try {
          const formData = new FormData();
          formData.append("file", item.file);

          const res = await fetch("/api/documents/upload", {
            method: "POST",
            body: formData,
          });

          const data = await res.json();

          clearInterval(progressInterval);

          if (!res.ok) {
            throw new Error(data.error || "Upload failed");
          }

          setUploads((prev) =>
            prev.map((u) =>
              u.id === item.id
                ? {
                    ...u,
                    progress: 100,
                    status: "done",
                    documentId: data.document?.id,
                  }
                : u
            )
          );

          toast.success(`${item.file.name} uploaded and analyzed!`);
        } catch (error) {
          clearInterval(progressInterval);
          setUploads((prev) =>
            prev.map((u) =>
              u.id === item.id
                ? {
                    ...u,
                    status: "error",
                    error:
                      error instanceof Error
                        ? error.message
                        : "Upload failed",
                  }
                : u
            )
          );
          toast.error(`Failed to upload ${item.file.name}`);
        }
      }

      // Reload documents
      loadDocuments();
    },
    [loadDocuments]
  );

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);
      handleFiles(e.dataTransfer.files);
    },
    [handleFiles]
  );

  const removeUpload = (id: string) => {
    setUploads((prev) => prev.filter((u) => u.id !== id));
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const openDocument = (doc: StoredDoc) => {
    setSelectedDocumentId(doc.id);
    setDashboardView("review");
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight">
          Upload Documents
        </h1>
        <p className="text-muted-foreground mt-1">
          Upload contracts and legal documents for AI analysis. Supports PDF,
          DOCX, and TXT.
        </p>
      </div>

      {/* Upload Zone */}
      <Card
        className={`relative overflow-hidden border-2 border-dashed transition-all ${
          dragActive
            ? "border-primary bg-primary/5 scale-[1.01]"
            : "border-border hover:border-primary/50"
        }`}
      >
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          className="p-8 lg:p-12 text-center cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.docx,.txt"
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
          <motion.div
            animate={dragActive ? { scale: 1.1 } : { scale: 1 }}
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl gradient-bg shadow-lg mb-4"
          >
            <UploadIcon className="h-8 w-8 text-white" />
          </motion.div>
          <h3 className="text-lg font-semibold mb-1">
            {dragActive ? "Drop files here" : "Drag & drop your documents"}
          </h3>
          <p className="text-sm text-muted-foreground mb-4">
            or click to browse from your computer
          </p>
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <Badge variant="secondary" className="gap-1">
              <FileText className="h-3 w-3" /> PDF
            </Badge>
            <Badge variant="secondary" className="gap-1">
              <FileText className="h-3 w-3" /> DOCX
            </Badge>
            <Badge variant="secondary" className="gap-1">
              <FileText className="h-3 w-3" /> TXT
            </Badge>
          </div>
        </div>
      </Card>

      {/* Upload Progress */}
      <AnimatePresence>
        {uploads.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Upload Progress</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {uploads.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 p-3 rounded-xl border border-border/60"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary shrink-0">
                      {item.status === "done" ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                      ) : item.status === "error" ? (
                        <AlertCircle className="h-5 w-5 text-red-500" />
                      ) : (
                        <Loader2 className="h-5 w-5 text-primary animate-spin" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-sm font-medium truncate">
                          {item.file.name}
                        </span>
                        <span className="text-xs text-muted-foreground shrink-0">
                          {formatSize(item.file.size)}
                        </span>
                      </div>
                      {item.status === "uploading" && (
                        <Progress value={item.progress} className="h-1.5" />
                      )}
                      {item.status === "done" && (
                        <p className="text-xs text-emerald-600 flex items-center gap-1">
                          <Sparkles className="h-3 w-3" />
                          Analyzed successfully
                        </p>
                      )}
                      {item.status === "error" && (
                        <p className="text-xs text-red-500">{item.error}</p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeUpload(item.id)}
                      className="h-8 w-8 shrink-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Documents List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Your Documents</CardTitle>
              <CardDescription>
                All uploaded legal documents
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={loadDocuments}>
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 p-3 rounded-xl animate-pulse"
                >
                  <div className="h-10 w-10 rounded-lg bg-muted" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-1/3 bg-muted rounded" />
                    <div className="h-3 w-1/4 bg-muted rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : documents.length === 0 ? (
            <div className="text-center py-12">
              <File className="h-12 w-12 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">
                No documents yet. Upload your first contract to get started.
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto scrollbar-thin">
              {documents.map((doc) => (
                <motion.div
                  key={doc.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-3 p-3 rounded-xl border border-border/60 hover:shadow-md hover:bg-accent/30 transition-all group"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary shrink-0">
                    <FileText className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium truncate">
                        {doc.title}
                      </span>
                      {doc.docType && (
                        <Badge variant="secondary" className="text-xs shrink-0">
                          {doc.docType}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{formatSize(doc.fileSize)}</span>
                      <span>·</span>
                      <span>{new Date(doc.createdAt).toLocaleDateString()}</span>
                      {doc.riskScore && (
                        <>
                          <span>·</span>
                          <span
                            className={
                              doc.riskScore === "high" || doc.riskScore === "critical"
                                ? "text-red-500 font-medium"
                                : doc.riskScore === "medium"
                                ? "text-amber-500 font-medium"
                                : "text-emerald-500 font-medium"
                            }
                          >
                            Risk: {doc.riskScore}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openDocument(doc)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-red-500 hover:text-red-600"
                      onClick={async () => {
                        try {
                          await fetch(`/api/documents/list?id=${doc.id}`, {
                            method: "DELETE",
                          });
                          toast.success("Document deleted");
                          loadDocuments();
                        } catch {
                          toast.error("Failed to delete");
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
