import { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Loader2,
  RefreshCw,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import {
  ApiImageAssetDto,
  CloudinaryFolder,
  deleteAdminImage,
  fetchAdminImages,
  uploadImageToCloudinary,
} from '../../lib/api/images';
import { SafeImage } from '../common/SafeImage';

interface ImageManagerProps {
  folder: CloudinaryFolder;
  label?: string;
  helperText?: string;
  multiple?: boolean;
  images: string[];
  onChange: (nextImages: string[]) => void;
  thumbnailUrl?: string;
  onThumbnailChange?: (nextThumbnail: string) => void;
}

export function ImageManager({
  folder,
  label = 'Image Asset',
  helperText = 'JPG, PNG, or WEBP up to 5 MB.',
  multiple = false,
  images,
  onChange,
  thumbnailUrl,
  onThumbnailChange,
}: ImageManagerProps) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceTargetIndexRef = useRef<number | null>(null);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryAssets, setLibraryAssets] = useState<ApiImageAssetDto[]>([]);
  const [deletingAssetId, setDeletingAssetId] = useState<string | null>(null);

  const handleOpenUpload = (replaceIndex: number | null = null) => {
    replaceTargetIndexRef.current = replaceIndex;
    fileInputRef.current?.click();
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setErrorMsg('');
    setUploading(true);
    setProgress(5);

    try {
      const replaceIdx = replaceTargetIndexRef.current;
      if (replaceIdx !== null) {
        const asset = await uploadImageToCloudinary(files[0], folder, setProgress);
        const next = [...images];
        const previousUrl = next[replaceIdx];
        next[replaceIdx] = asset.secureUrl;
        onChange(next);
        if (onThumbnailChange && (thumbnailUrl === previousUrl || !thumbnailUrl)) {
          onThumbnailChange(asset.secureUrl);
        }
        showToast('Image replaced via Cloudinary.');
      } else if (multiple) {
        const uploadedUrls: string[] = [];
        for (let i = 0; i < files.length; i += 1) {
          const asset = await uploadImageToCloudinary(files[i], folder, (pct) => {
            const overall = Math.round(((i + pct / 100) / files.length) * 100);
            setProgress(overall);
          });
          uploadedUrls.push(asset.secureUrl);
        }
        const merged = Array.from(new Set([...images, ...uploadedUrls])).slice(0, 8);
        onChange(merged);
        if (onThumbnailChange && !thumbnailUrl && merged[0]) {
          onThumbnailChange(merged[0]);
        }
        showToast(`${uploadedUrls.length} image(s) uploaded.`);
      } else {
        const asset = await uploadImageToCloudinary(files[0], folder, setProgress);
        onChange([asset.secureUrl]);
        if (onThumbnailChange) {
          onThumbnailChange(asset.secureUrl);
        }
        showToast('Image uploaded to Cloudinary.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      replaceTargetIndexRef.current = null;
      setUploading(false);
      setProgress(0);
    }
  };

  const handleRemoveImage = (idx: number) => {
    const removedUrl = images[idx];
    const next = images.filter((_, i) => i !== idx);
    onChange(next);
    if (onThumbnailChange && thumbnailUrl === removedUrl) {
      onThumbnailChange(next[0] ?? '');
    }
  };

  const handleMove = (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= images.length) return;
    const next = [...images];
    const [item] = next.splice(idx, 1);
    next.splice(targetIdx, 0, item);
    onChange(next);
  };

  const handleOpenLibrary = async () => {
    setLibraryOpen(true);
    setLibraryLoading(true);
    setErrorMsg('');
    try {
      const assets = await fetchAdminImages(folder);
      setLibraryAssets(assets);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not load uploaded assets.');
    } finally {
      setLibraryLoading(false);
    }
  };

  const handleSelectFromLibrary = (asset: ApiImageAssetDto) => {
    if (multiple) {
      const next = Array.from(new Set([...images, asset.secureUrl])).slice(0, 8);
      onChange(next);
      if (onThumbnailChange && !thumbnailUrl) {
        onThumbnailChange(asset.secureUrl);
      }
    } else {
      onChange([asset.secureUrl]);
      if (onThumbnailChange) {
        onThumbnailChange(asset.secureUrl);
      }
    }
    setLibraryOpen(false);
  };

  const handleDeleteAsset = async (asset: ApiImageAssetDto) => {
    setDeletingAssetId(asset.id);
    setErrorMsg('');
    try {
      await deleteAdminImage({ assetId: asset.id });
      setLibraryAssets((prev) => prev.filter((a) => a.id !== asset.id));
      showToast('Unused image removed from Cloudinary.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete image asset.');
    } finally {
      setDeletingAssetId(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="block text-sm font-medium text-[#633D3D]">{label}</span>
          <span className="block text-xs text-[#8A7770]">{helperText}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={uploading}
            onClick={() => handleOpenUpload(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#633D3D] text-[#FFF9F3] text-xs font-medium rounded-md hover:bg-[#292321] transition-colors disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            <span>{multiple ? 'Upload Images' : 'Upload Image'}</span>
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={handleOpenLibrary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#EDE3DC] bg-[#FFF9F3] text-[#633D3D] text-xs font-medium rounded-md hover:bg-[#F7EFE8] transition-colors"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span>Library</span>
          </button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        multiple={multiple && replaceTargetIndexRef.current === null}
        onChange={handleFilesSelected}
        className="hidden"
      />

      {uploading && (
        <div className="space-y-1">
          <div className="h-1.5 w-full bg-[#F7EFE8] rounded overflow-hidden">
            <div
              className="h-full bg-[#633D3D] transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-[11px] text-[#8A7770] tabular-nums">
            Uploading to secure storage... {progress}%
          </p>
        </div>
      )}

      {errorMsg && (
        <div className="p-2.5 bg-[#F7EFE8] border border-[#C98F94] rounded text-xs text-[#633D3D]">
          {errorMsg}
        </div>
      )}

      {images.length === 0 ? (
        <button
          type="button"
          onClick={() => handleOpenUpload(null)}
          className="w-full py-6 border border-dashed border-[#C98F94] rounded-md bg-[#FFF9F3] text-center text-xs text-[#8A7770] hover:bg-[#F7EFE8]/60 transition-colors"
        >
          Click to upload {multiple ? 'one or more images' : 'an image'}
        </button>
      ) : (
        <div
          className={
            multiple
              ? 'grid grid-cols-2 sm:grid-cols-3 gap-3'
              : 'flex items-center gap-4 p-3 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md'
          }
        >
          {images.map((url, idx) => {
            const isThumb = onThumbnailChange ? thumbnailUrl === url : idx === 0;
            return (
              <div
                key={`${url}-${idx}`}
                className={
                  multiple
                    ? 'border border-[#EDE3DC] bg-white rounded-md overflow-hidden flex flex-col'
                    : 'flex items-center gap-3 w-full'
                }
              >
                <div
                  className={
                    multiple
                      ? 'relative aspect-[4/3] bg-[#F7EFE8]'
                      : 'relative w-20 h-16 rounded bg-[#F7EFE8] overflow-hidden shrink-0'
                  }
                >
                  <SafeImage
                    src={url}
                    alt={`${label} ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {onThumbnailChange && isThumb && (
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 text-[10px] font-medium bg-[#633D3D] text-[#FFF9F3] rounded-sm">
                      Thumbnail
                    </span>
                  )}
                </div>

                <div
                  className={
                    multiple
                      ? 'p-2 flex items-center justify-between gap-1 border-t border-[#EDE3DC]'
                      : 'flex flex-1 flex-wrap items-center justify-between gap-2'
                  }
                >
                  <div className="flex items-center gap-1">
                    {onThumbnailChange && !isThumb && (
                      <button
                        type="button"
                        onClick={() => onThumbnailChange(url)}
                        title="Set as primary thumbnail"
                        className="p-1 text-[#633D3D] hover:bg-[#F7EFE8] rounded"
                      >
                        <Star className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {multiple && idx > 0 && (
                      <button
                        type="button"
                        onClick={() => handleMove(idx, -1)}
                        title="Move earlier"
                        className="p-1 text-[#8A7770] hover:text-[#633D3D] hover:bg-[#F7EFE8] rounded"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {multiple && idx < images.length - 1 && (
                      <button
                        type="button"
                        onClick={() => handleMove(idx, 1)}
                        title="Move later"
                        className="p-1 text-[#8A7770] hover:text-[#633D3D] hover:bg-[#F7EFE8] rounded"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenUpload(idx)}
                      title="Replace image"
                      className="p-1 text-[#633D3D] hover:bg-[#F7EFE8] rounded"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(idx)}
                      title="Remove image"
                      className="p-1 text-[#8A7770] hover:text-[#633D3D] hover:bg-[#F7EFE8] rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {libraryOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] bg-[#292321]/50 flex items-center justify-center p-4"
          onClick={() => setLibraryOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-white border border-[#EDE3DC] rounded-lg p-5 space-y-4 max-h-[80vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EDE3DC] pb-3">
              <div>
                <h3 className="font-serif text-lg font-medium text-[#633D3D]">
                  Uploaded Assets ({folder})
                </h3>
                <p className="text-xs text-[#8A7770]">
                  Select an existing image or remove unreferenced uploads.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLibraryOpen(false)}
                className="p-1 text-[#8A7770] hover:text-[#292321]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {libraryLoading ? (
                <p className="text-sm text-[#8A7770] py-8 text-center">Loading assets...</p>
              ) : libraryAssets.length === 0 ? (
                <p className="text-sm text-[#8A7770] py-8 text-center">
                  No uploaded images recorded in this folder yet.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {libraryAssets.map((asset) => (
                    <div
                      key={asset.id}
                      className="border border-[#EDE3DC] rounded-md overflow-hidden bg-[#FFF9F3] flex flex-col"
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectFromLibrary(asset)}
                        className="aspect-[4/3] bg-[#F7EFE8] overflow-hidden block w-full text-left"
                      >
                        <SafeImage
                          src={asset.secureUrl}
                          alt={asset.publicId}
                          className="w-full h-full object-cover hover:scale-105 transition-transform"
                        />
                      </button>
                      <div className="p-2 flex items-center justify-between gap-2 text-[11px] text-[#8A7770]">
                        <button
                          type="button"
                          onClick={() => handleSelectFromLibrary(asset)}
                          className="font-medium text-[#633D3D] hover:underline truncate"
                        >
                          Use Image
                        </button>
                        <button
                          type="button"
                          disabled={deletingAssetId === asset.id}
                          onClick={() => handleDeleteAsset(asset)}
                          className="text-[#8A7770] hover:text-[#633D3D] disabled:opacity-50"
                          title="Delete unused asset from Cloudinary"
                        >
                          {deletingAssetId === asset.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
