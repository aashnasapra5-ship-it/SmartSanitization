// ImageUploader Component (with Drag & Drop + Client-Side Compression)

import { useState, useEffect } from 'react';

const MAX_FILE_SIZE_MB = 2.5;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
const MAX_DIMENSION = 1280;

function compressImageDataUrl(dataUrl, mimeType) {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined' || typeof document === 'undefined') {
      resolve(dataUrl);
      return;
    }

    const probeCanvas = document.createElement('canvas');
    if (typeof probeCanvas.getContext !== 'function' || !probeCanvas.getContext('2d')) {
      resolve(dataUrl);
      return;
    }

    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    const timer = setTimeout(() => finish(dataUrl), 500);
    const img = new Image();
    img.onload = () => {
      clearTimeout(timer);
      try {
        let { width, height } = img;
        if (width <= 0 || height <= 0) {
          finish(dataUrl);
          return;
        }

        if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
          const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finish(dataUrl);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const outputType = mimeType === 'image/png' ? 'image/jpeg' : mimeType || 'image/jpeg';
        const compressed = canvas.toDataURL(outputType, 0.8);
        finish(compressed && compressed.length < dataUrl.length ? compressed : dataUrl);
      } catch {
        finish(dataUrl);
      }
    };
    img.onerror = () => {
      clearTimeout(timer);
      finish(dataUrl);
    };
    img.src = dataUrl;
  });
}

function ImageUploader({
  image,
  onImageChange,
  error,
  label = 'Upload Garbage Photo',
  inputId = 'garbage-image',
  required = true,
}) {
  const [fileName, setFileName] = useState('');
  const [localError, setLocalError] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!image) {
      setFileName('');
    }
  }, [image]);

  function processFile(file) {
    if (!file) return;
    setLocalError('');

    if (!ALLOWED_TYPES.includes(file.type)) {
      setLocalError('Unsupported file type. Please upload a JPG, PNG, or WEBP image.');
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setLocalError(`File size exceeds ${MAX_FILE_SIZE_MB}MB. Please choose a smaller photo.`);
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      const rawDataUrl = e.target?.result;
      if (typeof rawDataUrl !== 'string') {
        setLocalError('Failed to read image file. Please try again.');
        return;
      }
      const optimized = await compressImageDataUrl(rawDataUrl, file.type);
      setFileName(file.name);
      onImageChange(optimized, file.name);
    };
    reader.onerror = () => {
      setLocalError('Failed to read image file. Please try again.');
    };
    reader.readAsDataURL(file);
  }

  function handleFileSelect(event) {
    const file = event.target.files && event.target.files[0];
    processFile(file);
  }

  function handleDragOver(event) {
    event.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(event) {
    event.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer?.files?.[0];
    processFile(file);
  }

  function handleRemove() {
    onImageChange(null, '');
    setFileName('');
    setLocalError('');
  }

  const displayedError = error || localError;

  return (
    <div className="form-group">
      <label className="form-label" htmlFor={inputId}>
        {label} {required && <span style={{ color: 'var(--danger)' }}>*</span>}
      </label>

      {!image && (
        <label
          className={`image-uploader ${displayedError ? 'error-border' : ''} ${
            isDragging ? 'dragging' : ''
          }`}
          htmlFor={inputId}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          style={{
            cursor: 'pointer',
            border: displayedError ? '2px dashed var(--danger)' : '2px dashed #94a3b8',
            padding: '28px 20px',
            borderRadius: 'var(--radius)',
            textAlign: 'center',
            display: 'block',
            backgroundColor: '#f8fafc',
            transition: 'all 0.2s ease',
            boxShadow: 'inset 0 1px 2px rgba(0, 0, 0, 0.03)',
          }}
        >
          <div className="upload-icon" style={{ fontSize: '2.5rem', marginBottom: '8px' }} aria-hidden="true">
            📷
          </div>
          <div className="upload-text" style={{ fontWeight: 700, color: 'var(--dark)', fontSize: '1rem' }}>
            Drag and drop or click to upload photo
          </div>
          <div className="upload-hint" style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            JPG, PNG, or WEBP (Max {MAX_FILE_SIZE_MB}MB)
          </div>

          <div style={{ marginTop: '14px' }}>
            <span
              className="btn btn-sm"
              style={{
                backgroundColor: 'var(--surface)',
                border: '1px solid #cbd5e1',
                color: 'var(--text-main)',
                fontWeight: 600,
                boxShadow: '0 1px 2px rgba(0, 0, 0, 0.06)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 16px',
                borderRadius: 'var(--radius-sm)',
              }}
            >
              Choose Photo File
            </span>
          </div>

          <input
            type="file"
            id={inputId}
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileSelect}
            style={{ display: 'none' }}
          />
        </label>
      )}

      {image && (
        <div
          className="image-uploader has-image"
          style={{
            position: 'relative',
            borderRadius: 'var(--radius)',
            overflow: 'hidden',
            border: '1px solid var(--border)',
            backgroundColor: 'var(--surface)',
            padding: '12px',
          }}
        >
          <div className="image-preview" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <img
              src={image}
              alt="Selected uploaded preview"
              style={{
                maxHeight: '220px',
                width: 'auto',
                maxWidth: '100%',
                borderRadius: 'var(--radius-sm)',
                objectFit: 'cover',
              }}
            />
            <div
              className="image-preview-info"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                width: '100%',
                marginTop: '12px',
                fontSize: '0.875rem',
                color: 'var(--text-muted)',
                alignItems: 'center',
              }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '70%' }}>
                {fileName || 'uploaded-photo.jpg'}
              </span>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={handleRemove}
                style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}
              >
                ✕ Remove Photo
              </button>
            </div>
          </div>
        </div>
      )}

      {displayedError && (
        <p className="form-error" role="alert" style={{ marginTop: '8px' }}>
          {displayedError}
        </p>
      )}
    </div>
  );
}

export default ImageUploader;
